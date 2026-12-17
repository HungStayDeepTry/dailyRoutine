import type { AudioSample, ModelInput } from './model.worker'

let worker: Worker | undefined
let sequence = 0
let voiceWarmup: Promise<void> | undefined

// The first synthesis also fetches the speaker's voice file and initializes the phonemizer.
// Discard the sample so playback always starts with the actual conversation.
export function prepareVoice() {
  return (voiceWarmup ??= infer({ text: 'Hi.', speed: 1 })
    .then(() => {})
    .catch((error) => {
      voiceWarmup = undefined
      throw error
    }))
}

export function infer(input: { text: string; speed: number }): Promise<AudioSample>
export function infer(input: { sample: Float32Array }): Promise<string>
export function infer(input: ModelInput) {
  const engine = (worker ??= new Worker(new URL('./model.worker.ts', import.meta.url), {
    type: 'module',
  }))
  const id = ++sequence
  return new Promise<AudioSample | string>((resolve, reject) => {
    const timeout = window.setTimeout(failed, 120_000)
    function dispose() {
      window.clearTimeout(timeout)
      engine.removeEventListener('message', received)
      engine.removeEventListener('error', failed)
    }
    function failed() {
      dispose()
      engine.terminate()
      if (worker === engine) {
        worker = undefined
        voiceWarmup = undefined
      }
      reject(new Error('Chưa tải được mô hình giọng nói. Kiểm tra mạng và thử lại.'))
    }
    function received(event: MessageEvent) {
      if (event.data.id !== id) return
      if (event.data.error) return failed()
      dispose()
      resolve(event.data.result)
    }
    engine.addEventListener('message', received)
    engine.addEventListener('error', failed)
    engine.postMessage({ id, input })
  })
}
