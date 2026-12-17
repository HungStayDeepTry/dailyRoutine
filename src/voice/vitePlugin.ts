import { createReadStream, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import type { Plugin } from 'vite'

// MicVAD requests its worklet and model by exact file name, including in production.
export function voiceAssets(): Plugin {
  const resolve = createRequire(import.meta.url).resolve
  const vad = dirname(resolve('@ricky0123/vad-web'))
  const ort = dirname(resolve('onnxruntime-web/wasm'))
  const transformers = dirname(resolve('@huggingface/transformers'))
  const files = new Map([
    ['vad.worklet.bundle.min.js', join(vad, 'vad.worklet.bundle.min.js')],
    ['silero_vad_v5.onnx', join(vad, 'silero_vad_v5.onnx')],
    ['ort-wasm-simd-threaded.wasm', join(ort, 'ort-wasm-simd-threaded.wasm')],
    ['ort-wasm-simd-threaded.mjs', join(ort, 'ort-wasm-simd-threaded.mjs')],
    ['ort-wasm-simd-threaded.jsep.wasm', join(transformers, 'ort-wasm-simd-threaded.jsep.wasm')],
    ['ort-wasm-simd-threaded.jsep.mjs', join(transformers, 'ort-wasm-simd-threaded.jsep.mjs')],
  ])

  return {
    name: 'voice-assets',
    configureServer(server) {
      server.middlewares.use('/voice-assets', (req, res, next) => {
        const path = files.get(req.url?.split('?')[0].slice(1) ?? '')
        if (!path) return next()
        const mime = path.endsWith('.wasm')
          ? 'application/wasm'
          : path.endsWith('.onnx')
            ? 'application/octet-stream'
            : 'text/javascript'
        res.setHeader('Content-Type', mime)
        createReadStream(path).on('error', next).pipe(res)
      })
    },
    generateBundle() {
      for (const [name, path] of files) {
        this.emitFile({ type: 'asset', fileName: 'voice-assets/' + name, source: readFileSync(path) })
      }
    },
  }
}
