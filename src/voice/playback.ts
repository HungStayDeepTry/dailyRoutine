import { infer, prepareVoice } from './models'

export function isVietnamese(text: string) {
  return /[ăâđêôơưạ-ỹ]/i.test(text)
}

// Preserve the rhythm of a short turn. Only split long readings at a sentence or clause boundary.
function speechParts(message: string) {
  const text = message
    .replace(/[*#_§\x60]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  const chunks: string[] = []
  const sentences =
    typeof Intl.Segmenter === 'function'
      ? Array.from(new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text), (s) => s.segment)
      : [text]
  for (const sentence of sentences) {
    let rest = sentence.trim()
    while (rest) {
      let end = rest.length
      if (end > 205) {
        const before = rest.slice(0, 205)
        const pause = Math.max(
          before.lastIndexOf(', '),
          before.lastIndexOf('; '),
          before.lastIndexOf(' — '),
        )
        end = pause > 80 ? pause + 1 : before.lastIndexOf(' ')
        if (end < 1) end = 205
      }
      const part = rest.slice(0, end).trim()
      const last = chunks.at(-1)
      if (last && last.length + part.length < 205 && isVietnamese(last) === isVietnamese(part))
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
  private pending = 0
  private retryAt = 0
  private stateChanged: (state: PlaybackState) => void
  private notify: (error: string) => void
  private lastText = ''
  private lastEnded = 0
  private replay?: { text: string; speed: number; buffer: AudioBuffer }

  constructor(stateChanged: (state: PlaybackState) => void, notify: (error: string) => void) {
    this.stateChanged = stateChanged
    this.notify = notify
  }

  get speaking() {
    return this.pending > 0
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
        if (!signal.aborted) this.stateChanged('playing')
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

  private async local(text: string, speed: number, signal: AbortSignal) {
    // Keep just the latest phrase so replay can start immediately.
    let buffer = this.replay?.text === text && this.replay.speed === speed ? this.replay.buffer : null
    if (!buffer) {
      await prepareVoice()
      if (signal.aborted) return
      const { rate, samples } = await infer({ text, speed })
      if (signal.aborted) return
      buffer = this.unlock().createBuffer(1, samples.length, rate)
      buffer.getChannelData(0).set(samples)
      this.replay = { text, speed, buffer }
    }
    const context = this.unlock()
    if (context.state !== 'running') throw new Error('Audio unavailable')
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
      this.stateChanged('playing')
    })
  }

  speak(message: string, speed: number, neural: boolean) {
    const parts = speechParts(message)
    if (!parts.length) return
    const signal = this.controller.signal
    this.pending++
    if (this.pending === 1) this.stateChanged('preparing')
    this.queue = this.queue
      .then(async () => {
        for (const text of parts) {
          if (signal.aborted) return
          this.lastText = text
          this.stateChanged('preparing')
          if (neural && Date.now() >= this.retryAt && !isVietnamese(text)) {
            try {
              await this.local(text, speed, signal)
              continue
            } catch {
              if (signal.aborted) return
              this.retryAt = Date.now() + 30_000
              this.notify('Chưa phát được giọng Heart. Tạm dùng giọng đọc của máy.')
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
        if (!this.speaking) this.stateChanged('idle')
      })
  }

  cancel() {
    this.controller.abort()
    this.controller = new AbortController()
    this.queue = Promise.resolve()
    this.pending = 0
    window.speechSynthesis?.cancel()
    this.stateChanged('idle')
  }

  dispose() {
    this.cancel()
    this.replay = undefined
    void this.context?.close()
    this.context = undefined
  }
}
