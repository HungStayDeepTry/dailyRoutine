import { infer } from './models'

export function isVietnamese(text: string) {
  return /[ăâđêôơưạ-ỹ]/i.test(text)
}

// One queue per conversation. Abort clears both playing and queued phrases.
export class Playback {
  private context?: AudioContext
  private controller = new AbortController()
  private queue: Promise<void> = Promise.resolve()
  private pending = 0
  private neuralUnavailable = false
  private stateChanged: (speaking: boolean) => void
  private notify: (error: string) => void
  private lastText = ''
  private lastEnded = 0

  constructor(stateChanged: (speaking: boolean) => void, notify: (error: string) => void) {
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
      utterance.rate = speed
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
    const { rate, samples } = await infer({ text, speed })
    if (signal.aborted) return
    const context = this.unlock()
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
    })
  }

  speak(message: string, speed: number, neural: boolean) {
    const clean = message.replace(/[*#_§\x60]/g, '').trim()
    if (!clean) return
    const signal = this.controller.signal
    const parts = clean.match(/.{1,190}(?:\s+|$)|.{1,190}/g) ?? [clean]
    this.pending++
    this.stateChanged(true)
    this.queue = this.queue
      .then(async () => {
        for (const text of parts) {
          if (signal.aborted) return
          this.lastText = text
          if (neural && !this.neuralUnavailable && !isVietnamese(text)) {
            try {
              await this.local(text, speed, signal)
              continue
            } catch {
              if (signal.aborted) return
              this.neuralUnavailable = true
              this.notify('Đang dùng giọng đọc của máy vì chưa tải được Kokoro.')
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
        if (!this.speaking) this.stateChanged(false)
      })
  }

  cancel() {
    this.controller.abort()
    this.controller = new AbortController()
    this.queue = Promise.resolve()
    this.pending = 0
    window.speechSynthesis?.cancel()
    this.stateChanged(false)
  }

  dispose() {
    this.cancel()
    void this.context?.close()
    this.context = undefined
  }
}
