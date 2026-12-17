import { env, pipeline } from '@huggingface/transformers'

env.allowLocalModels = false
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.wasmPaths = self.location.origin + import.meta.env.BASE_URL + 'voice-assets/'
  env.backends.onnx.wasm.numThreads = 1
}

export type WhisperReply = { ready: true } | { text: string } | { error: true }

function send(reply: WhisperReply) {
  self.postMessage(reply)
}

async function start() {
  // This checkpoint is English-only. Whisper language tokens are for multilingual models.
  const recognize = await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en', {
    device: 'wasm',
    dtype: 'q8',
  })
  self.onmessage = async ({ data }: MessageEvent<Float32Array>) => {
    try {
      const result = await recognize(data, {
        chunk_length_s: 30,
        stride_length_s: 3,
        do_sample: false,
        max_new_tokens: Math.min(200, 12 + Math.ceil(data.length / 16000) * 7),
      })
      const text = (Array.isArray(result) ? result[0] : result).text.trim()
      send({ text })
    } catch {
      send({ error: true })
    }
  }
  send({ ready: true })
}

void start().catch(() => send({ error: true }))
