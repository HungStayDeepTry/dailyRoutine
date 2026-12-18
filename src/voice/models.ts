import type { AudioSample, ModelInput } from './model.worker'

let worker: Worker | undefined
const pending = new Set<() => void>()
let sequence = 0
let voiceWarmup: Promise<void> | undefined

// When a phrase is already being rendered, it doubles as the warmup.
export function prepareVoice() {
  if (!voiceWarmup) void infer({ text: 'Hi.', speed: 1 })
  return voiceWarmup!
}

// Passive suggestions on the dashboard must not start a 95 MB download.
export async function hasVoice() {
  if (voiceWarmup) return true
  try {
    const model = 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/'
    const cache = await caches.open('transformers-cache')
    return (await cache.keys(model + 'onnx/model_quantized.onnx')).length > 0
  } catch {
    return false
  }
}

export function infer(input: { text: string; speed: number }): Promise<AudioSample>
export function infer(input: { sample: Float32Array }): Promise<string>
export function infer(input: ModelInput) {
  const engine = (worker ??= new Worker(new URL('./model.worker.ts', import.meta.url), {
    type: 'module',
  }))
  const id = ++sequence
  const result = new Promise<AudioSample | string>((resolve, reject) => {
    const timeout = window.setTimeout(failed, 120_000)
    function dispose() {
      window.clearTimeout(timeout)
      pending.delete(rejectJob)
      engine.removeEventListener('message', received)
      engine.removeEventListener('error', failed)
    }
    function rejectJob() {
      dispose()
      reject(new Error('Chưa tải được mô hình giọng nói. Kiểm tra mạng và thử lại.'))
    }
    function failed() {
      if (worker !== engine) return
      engine.terminate()
      worker = undefined
      voiceWarmup = undefined
      // Warmup, playback and pronunciation can share this failed worker.
      // Release every waiter now so device speech can take over immediately.
      pending.forEach((cancel) => cancel())
    }
    function received(event: MessageEvent) {
      if (event.data.id !== id) return
      if (event.data.error) return failed()
      dispose()
      resolve(event.data.result)
    }
    pending.add(rejectJob)
    engine.addEventListener('message', received)
    engine.addEventListener('error', failed)
    engine.postMessage({ id, input })
  })
  if ('text' in input && !voiceWarmup) {
    voiceWarmup = result.then(() => {})
    void voiceWarmup.catch(() => {
      if (worker === engine) voiceWarmup = undefined
    })
  }
  return result
}
