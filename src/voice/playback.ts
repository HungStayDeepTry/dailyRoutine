import type { AudioSample } from './model.worker'
import { hasVoice } from './models'
import { SpeechBank } from './synthesis'

export function isVietnamese(text: string) {
  return /[ăâđêôơưạ-ỹ]/i.test(text)
}

// Start long readings at the first sentence or a natural pause. Keep short
// examples intact, including names, decimals and punctuation within a word.
function speechParts(message: string) {
  const text = message
    .replace(/[*#_§\x60]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  const chunks: string[] = []
  const sentences =
    typeof Intl.Segmenter === 'function'
      ? Array.from(new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text), (s) => s.segment)
      : text.split(/(?<=[.!?])\s+(?=[A-Z])/)
  for (const sentence of sentences) {
    let rest = sentence.trim()
    while (rest) {
      let end = rest.length
      if (end > 68) {
        const pause = rest.slice(22, 96).search(/[,;:]\s|\s[—–]\s/)
        if (pause >= 0 && end - (pause + 23) > 10) end = pause + 23
        else if (end > 140) {
          const boundary = rest.lastIndexOf(' ', 140)
          end = boundary > 0 ? boundary : 140
        }
      }
      const part = rest.slice(0, end).trim()
      const last = chunks.at(-1)
      if (last && last.length < 10 && last.length + part.length < 55 && isVietnamese(last) === isVietnamese(part))
        chunks[chunks.length - 1] += ' ' + part
      else chunks.push(part)
      rest = rest.slice(end).trim()
    }
  }
  return chunks
}

export type PlaybackState = 'idle' | 'preparing' | 'playing'

// One queue per conversation. Abort clears both playing and queued phrases.
export class Playback {
  private context?: AudioContext
  private controller = new AbortController()
  private queue: Promise<void> = Promise.resolve()
  private synthesis: Promise<void> = Promise.resolve()
  private pending = 0
  private audible = false
  private retryAt = 0
  private stateChanged: (state: PlaybackState) => void
  private notify: (error: string) => void
  private lastText = ''
  private lastEnded = 0
  private bank: SpeechBank
  private preloadLimit: number

  constructor(stateChanged: (state: PlaybackState) => void, notify: (error: string) => void, privateAudio = false) {
    this.stateChanged = stateChanged
    this.notify = notify
    this.bank = new SpeechBank(privateAudio)
    this.preloadLimit = privateAudio ? 1 : 6
  }

  // Keep listening while the first buffer is being prepared. Once audio starts,
  // protect the microphone from echoes until the whole turn has played.
  get speaking() {
    return this.audible
  }

  private started() {
    this.audible = true
    this.stateChanged('playing')
  }

  // Call while the browser still has user activation, particularly on iOS.
  unlock() {
    if (!this.context || this.context.state === 'closed') this.context = new AudioContext()
    if (this.context.state !== 'running') void this.context.resume().catch(() => {})
    window.speechSynthesis?.getVoices()
    return this.context
  }

  likelyEcho(text: string) {
    const normalized = (s: string) => s.toLowerCase().replace(/[^\p{L}\d]/gu, '')
    const phrase = normalized(text)
    return (
      phrase.length > 6 &&
      (this.speaking || performance.now() - this.lastEnded < 350) &&
      normalized(this.lastText).includes(phrase)
    )
  }

  private browser(text: string, speed: number, signal: AbortSignal) {
    return new Promise<void>((resolve, reject) => {
      if (!window.speechSynthesis) return reject(new Error('Trình duyệt chưa hỗ trợ đọc mẫu.'))
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = isVietnamese(text) ? 'vi-VN' : 'en-US'
      if (utterance.lang === 'en-US') {
        const voices = window.speechSynthesis.getVoices().filter((v) => /^en[-_]US$/i.test(v.lang))
        const preferred =
          voices.find((v) => /natural|premium|enhanced/i.test(v.name)) ||
          voices.find((v) => /google us english|samantha|ava|allison/i.test(v.name))
        if (preferred) utterance.voice = preferred
      }
      utterance.rate = speed
      utterance.onstart = () => {
        if (!signal.aborted) this.started()
      }
      const finish = () => {
        signal.removeEventListener('abort', finish)
        resolve()
      }
      signal.addEventListener('abort', finish, { once: true })
      utterance.onend = finish
      utterance.onerror = () => {
        signal.removeEventListener('abort', finish)
        if (signal.aborted) resolve()
        else reject(new Error('Chưa phát được giọng mẫu. Hãy kiểm tra giọng đọc trên thiết bị.'))
      }
      window.speechSynthesis.speak(utterance)
    })
  }

  preload(texts: readonly string[], speed: number, activePractice: boolean) {
    const phrases = [...new Set(texts.flatMap(speechParts))]
      .filter((s) => !isVietnamese(s))
      .slice(0, this.preloadLimit)
    if (!phrases.length) return () => {}
    let controller: AbortController | undefined
    const warm = async (signal: AbortSignal) => {
      const cachedOnly = !activePractice && !(await hasVoice())
      for (const text of phrases) {
        if (signal.aborted || Date.now() < this.retryAt) break
        await this.bank.load(text, speed, signal, true, cachedOnly)
      }
    }
    const update = () => {
      controller?.abort()
      if (document.hidden) return
      controller = new AbortController()
      // Foreground playback reports errors and falls back to the device voice.
      void warm(controller.signal).catch(() => {})
    }
    update()
    document.addEventListener('visibilitychange', update)
    return () => {
      controller?.abort()
      document.removeEventListener('visibilitychange', update)
    }
  }

  private async playBuffer({ rate, samples }: AudioSample, signal: AbortSignal) {
    const context = this.unlock()
    if (context.state === 'suspended') {
      // A blocked autoplay request can leave resume() pending indefinitely.
      await Promise.race([context.resume(), new Promise((resolve) => setTimeout(resolve, 500))])
    }
    if (signal.aborted) return
    if (context.state !== 'running') throw new Error('Audio unavailable')
    const buffer = context.createBuffer(1, samples.length, rate)
    buffer.getChannelData(0).set(samples)
    const source = context.createBufferSource()
    source.buffer = buffer
    source.connect(context.destination)
    await new Promise<void>((resolve) => {
      const stop = () => source.stop()
      signal.addEventListener('abort', stop, { once: true })
      source.onended = () => {
        signal.removeEventListener('abort', stop)
        source.disconnect()
        resolve()
      }
      source.start()
      this.started()
    })
  }

  speak(message: string, speed: number, neural: boolean) {
    const parts = speechParts(message)
    if (!parts.length) return
    const signal = this.controller.signal
    this.pending++
    if (this.pending === 1) this.stateChanged('preparing')
    // Synthesize one phrase ahead of playback. Serialize inference so a cancellation
    // can discard the waiting phrase before it reaches the shared Heart worker.
    const prepare = (text: string) => {
      if (!neural || isVietnamese(text) || Date.now() < this.retryAt) return Promise.resolve(undefined)
      const result = this.synthesis
        .then(async () => {
          if (signal.aborted || Date.now() < this.retryAt) return
          return this.bank.load(text, speed, signal)
        })
        .catch(() => {
          if (!signal.aborted) this.fallback()
          return undefined
        })
      this.synthesis = result.then(() => {})
      return result
    }
    let prepared = prepare(parts[0])
    this.queue = this.queue
      .then(async () => {
        for (const [i, text] of parts.entries()) {
          if (signal.aborted) return
          this.stateChanged('preparing')
          const buffer = await prepared
          if (signal.aborted) return
          if (i + 1 < parts.length) prepared = prepare(parts[i + 1])
          this.lastText = text
          if (buffer) {
            try {
              await this.playBuffer(buffer, signal)
              continue
            } catch {
              if (signal.aborted) return
              this.fallback()
            }
          }
          await this.browser(text, speed, signal)
        }
      })
      .catch((error) => {
        if (!signal.aborted) this.notify(error.message)
      })
      .finally(() => {
        if (signal.aborted) return
        this.lastEnded = performance.now()
        this.pending--
        if (!this.pending) {
          this.audible = false
          this.stateChanged('idle')
        }
      })
  }

  private fallback() {
    this.retryAt = Date.now() + 30_000
    this.notify('Chưa phát được giọng Heart. Tạm dùng giọng đọc của máy.')
  }

  cancel() {
    this.controller.abort()
    this.controller = new AbortController()
    this.queue = Promise.resolve()
    this.synthesis = Promise.resolve()
    this.pending = 0
    if (this.audible) this.lastEnded = performance.now()
    this.audible = false
    window.speechSynthesis?.cancel()
    this.stateChanged('idle')
  }

  dispose() {
    this.cancel()
    this.bank.clear()
    void this.context?.close()
    this.context = undefined
  }
}
