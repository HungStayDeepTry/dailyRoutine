import {
  env,
  Florence2ForConditionalGeneration,
  Florence2Processor,
  RawImage,
  Tensor,
} from '@huggingface/transformers'

env.allowLocalModels = false
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.wasmPaths = self.location.origin + import.meta.env.BASE_URL + 'voice-assets/'
  env.backends.onnx.wasm.numThreads = 1
}

export type VisionTask = '<OCR>' | '<CAPTION>'
export type VisionRequest = { image: string; task: VisionTask }
export type VisionReply = { progress: string } | { text: string } | { error: string }

const modelId = 'onnx-community/Florence-2-base-ft'
function send(reply: VisionReply) {
  self.postMessage(reply)
}

self.onmessage = async ({ data }: MessageEvent<VisionRequest>) => {
  const { image, task } = data
  try {
    if (!image.startsWith('data:image/jpeg;base64,')) throw new Error('Invalid image')
    const picture = await RawImage.read(image)
    const sizes = new Map<string, number>()
    let reported = 0
    const [model, processor] = await Promise.all([
      Florence2ForConditionalGeneration.from_pretrained(modelId, {
        device: 'wasm',
        dtype: 'q8',
        progress_callback(event) {
          if (event.status !== 'progress' || !event.file.endsWith('.onnx')) return
          sizes.set(event.file, event.loaded)
          const mb = Math.floor([...sizes.values()].reduce((a, b) => a + b, 0) / 1_000_000)
          if (mb > reported) {
            reported = mb
            send({ progress: 'Đang tải mô hình ảnh · ' + mb + ' MB' })
          }
        },
      }),
      Florence2Processor.from_pretrained(modelId),
    ])
    send({ progress: task === '<OCR>' ? 'Đang đọc chữ…' : 'Đang mô tả ảnh…' })
    const inputs = await processor(picture, task)
    const ids = await model.generate({
      ...inputs,
      max_new_tokens: task === '<OCR>' ? 256 : 96,
      num_beams: 1,
      do_sample: false,
    })
    if (!(ids instanceof Tensor)) throw new Error('Unexpected output')
    const text = processor.batch_decode(ids, { skip_special_tokens: true })[0].trim()
    if (text) send({ text })
    else send({ error: 'Chưa nhận ra nội dung. Thử ảnh rõ hơn hoặc nhập chữ bên dưới.' })
  } catch {
    send({ error: 'Chưa phân tích được ảnh. Kiểm tra mạng và bộ nhớ máy, hoặc nhập chữ bên dưới.' })
  }
}
