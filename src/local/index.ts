import type { ChatRequest } from '../store'
import type { Command, Reply } from './chat.worker'

export type LocalState = { enabled: boolean; loading: boolean; ready: boolean; label: string }
export const idle: LocalState = {
  enabled: false,
  loading: false,
  ready: false,
  label: 'SmolLM2 · Tiếng Anh · tải khoảng 390 MB',
}

let engine: Worker | undefined
let lifetime = new AbortController()
let sequence = 0
let timeout: number

// Do not create a worker or request model files before an explicit user action.
export function toggleEngine(change: (state: LocalState) => void) {
  function stop(label = idle.label) {
    window.clearTimeout(timeout)
    lifetime.abort()
    engine?.terminate()
    engine = undefined
    change({ ...idle, label })
  }
  if (engine) return stop()
  function failed() {
    stop('Chưa mở được SmolLM2. Kiểm tra mạng và bộ nhớ rồi thử lại (khoảng 390 MB).')
  }
  function loading(label: string) {
    window.clearTimeout(timeout)
    timeout = window.setTimeout(failed, 180_000)
    change({ enabled: true, loading: true, ready: false, label })
  }
  lifetime = new AbortController()
  try {
    const worker = new Worker(new URL('./chat.worker.ts', import.meta.url), { type: 'module' })
    engine = worker
    loading('Đang chuẩn bị SmolLM2…')
    worker.onerror = worker.onmessageerror = () => {
      if (engine === worker) failed()
    }
    worker.onmessage = ({ data }: MessageEvent<Reply>) => {
      if (engine !== worker) return
      if (data.type === 'progress') loading(data.label)
      if (data.type === 'loadError') failed()
      if (data.type === 'ready') {
        window.clearTimeout(timeout)
        change({
          enabled: true,
          loading: false,
          ready: true,
          label: 'SmolLM2 · Sẵn sàng trò chuyện bằng tiếng Anh',
        })
      }
    }
  } catch {
    failed()
  }
}

export async function askLocal(
  request: ChatRequest,
  signal?: AbortSignal,
  update?: (text: string) => void,
) {
  if (request.image)
    throw Error('AI trên máy chỉ đọc văn bản. Hãy dán chữ hoặc chọn đoạn văn trong PDF.')
  if (!engine) throw Error('Bật AI trên máy trong phần Cài đặt để trò chuyện.')
  const worker = engine
  const session = lifetime.signal
  const id = ++sequence
  return new Promise<string>((resolve, reject) => {
    let text = ''
    const timer = window.setTimeout(
      () => cancel(new Error('Máy phản hồi chậm. Hãy thử một câu ngắn hơn.')),
      120_000,
    )
    function cleanup() {
      window.clearTimeout(timer)
      worker.removeEventListener('message', receive)
      signal?.removeEventListener('abort', abort)
      session.removeEventListener('abort', abort)
    }
    function cancel(reason: Error) {
      cleanup()
      worker.postMessage({ id, cancel: true } satisfies Command)
      reject(reason)
    }
    function abort() {
      cancel(new DOMException('Đã dừng phản hồi.', 'AbortError'))
    }
    function receive({ data }: MessageEvent<Reply>) {
      if (!('id' in data) || data.id !== id) return
      if (data.type === 'token') {
        text += data.text
        update?.(text)
        return
      }
      cleanup()
      if (data.type === 'done' && text.trim()) resolve(text.trim())
      else reject(Error('AI trên máy chưa tạo được phản hồi. Thử lại bằng câu tiếng Anh ngắn hơn.'))
    }
    if (signal?.aborted) return abort()
    signal?.addEventListener('abort', abort, { once: true })
    session.addEventListener('abort', abort, { once: true })
    worker.addEventListener('message', receive)
    worker.postMessage({ id, request } satisfies Command)
  })
}
