import type { WhisperReply } from './whisper.worker'

// Each microphone session owns one worker. VAD supplies mono 16 kHz PCM.
export function localTranscriber(signal: AbortSignal) {
  signal.throwIfAborted()
  const worker = new Worker(new URL('./whisper.worker.ts', import.meta.url), { type: 'module' })
  let timer: number
  let closed: Error | undefined
  let pending: { resolve: (text: string) => void; reject: (reason: Error) => void } | undefined

  function stop() {
    if (closed) return
    closed = signal.aborted
      ? new DOMException('Đã tắt micro.', 'AbortError')
      : new Error('Chưa nhận diện được giọng nói trên máy. Kiểm tra mạng và bộ nhớ rồi thử lại.')
    window.clearTimeout(timer)
    signal.removeEventListener('abort', stop)
    worker.terminate()
    pending?.reject(closed)
    pending = undefined
  }

  worker.onerror = worker.onmessageerror = stop
  signal.addEventListener('abort', stop, { once: true })
  worker.onmessage = ({ data }: MessageEvent<WhisperReply>) => {
    if ('error' in data) return stop()
    window.clearTimeout(timer)
    pending?.resolve('text' in data ? data.text : '')
    pending = undefined
  }

  function waitForReply(audio?: Float32Array) {
    return new Promise<string>((resolve, reject) => {
      if (closed) return reject(closed)
      pending = { resolve, reject }
      timer = window.setTimeout(stop, audio ? 90_000 : 180_000)
      if (audio) {
        try {
          worker.postMessage(audio)
        } catch {
          stop()
        }
      }
    })
  }
  const ready = waitForReply().then(() => {})
  // Serialize inference even when the next phrase ends before the first one is decoded.
  let queue: Promise<unknown> = ready
  function transcribe(audio: Float32Array) {
    const result = queue.then(() => waitForReply(audio))
    queue = result
    return result
  }
  return { ready, transcribe }
}
