import { env, pipeline } from '@huggingface/transformers'
import { KokoroTTS } from 'kokoro-js'

env.allowLocalModels = false
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.wasmPaths = self.location.origin + import.meta.env.BASE_URL + 'voice-assets/'
  env.backends.onnx.wasm.numThreads = 1
}

const loadVoice = () =>
  KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
    device: 'wasm',
    dtype: 'q8',
  })
const loadPhonemes = () =>
  pipeline('automatic-speech-recognition', 'kita0811/eigo-phoneme-lite', {
    device: 'wasm',
    dtype: 'q4',
  })

let voice: ReturnType<typeof loadVoice> | undefined
let phonemes: ReturnType<typeof loadPhonemes> | undefined

export type ModelInput = { text: string; speed: number } | { sample: Float32Array }

export type AudioSample = { samples: Float32Array; rate: number }

async function infer(input: ModelInput): Promise<AudioSample | string> {
  if ('text' in input) {
    const tts = await (voice ??= loadVoice())
    const result = await tts.generate(input.text, { speed: input.speed, voice: 'af_heart' })
    return { samples: result.audio, rate: result.sampling_rate }
  }
  const asr = await (phonemes ??= loadPhonemes())
  const result = await asr(input.sample)
  return (Array.isArray(result) ? result[0] : result).text.trim()
}

// WASM inference can take longer than a frame. Keep it off the UI and mic threads.
self.onmessage = async ({ data }: MessageEvent<{ id: number; input: ModelInput }>) => {
  try {
    const result = await infer(data.input)
    if (typeof result === 'string') self.postMessage({ id: data.id, result })
    else self.postMessage({ id: data.id, result }, { transfer: [result.samples.buffer] })
  } catch {
    voice = undefined
    phonemes = undefined
    self.postMessage({ id: data.id, error: true })
  }
}
