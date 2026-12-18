import type { ChatRequest } from '../store'
import type { Command, Reply } from './chat.worker'

export type LocalState = { loading: boolean; ready: boolean; label: string; error?: string }
export const idle: LocalState = {
  loading: false,
  ready: false,
  label: 'AI tự khởi động khi cần. Lần đầu tải khoảng 390 MB.',
}

type Engine = {
  worker: Worker
  ready: Promise<void>
  session: AbortSignal
  stop: (error?: Error) => void
}

let engine: Engine | undefined
let sequence = 0
const loadError = 'Chưa khởi động được AI. Kiểm tra mạng và bộ nhớ rồi thử lại.'

export function releaseEngine() {
  engine?.stop()
}

// Pre-fill only an already loaded local model. Never start a download or
// submit a speculative request to the hosted API.
export function prepareTurn(prepare: ChatRequest | null) {
  engine?.worker.postMessage({ prepare } satisfies Command)
}

// Warmup and the first request share the same worker, even across view changes.
export function prepareEngine(change: (state: LocalState) => void): Promise<void> {
  if (engine) return engine.ready
  let worker: Worker
  try {
    worker = new Worker(new URL('./chat.worker.ts', import.meta.url), { type: 'module' })
  } catch {
    change({ ...idle, label: loadError, error: loadError })
    return Promise.reject(new Error(loadError))
  }
  const lifetime = new AbortController()
  const session = lifetime.signal
  let timeout: number
  function stop(error?: Error) {
    if (session.aborted) return
    window.clearTimeout(timeout)
    engine = undefined
    lifetime.abort(error ?? new DOMException('Đã dừng AI.', 'AbortError'))
    worker.terminate()
    change(error ? { ...idle, label: error.message, error: error.message } : idle)
  }
  function failed() {
    stop(new Error(loadError))
  }
  function loading(label: string) {
    window.clearTimeout(timeout)
    timeout = window.setTimeout(failed, 180_000)
    change({ loading: true, ready: false, label })
  }
  const ready = new Promise<void>((resolve, reject) => {
    session.addEventListener('abort', () => reject(session.reason), { once: true })
    worker.onerror = worker.onmessageerror = failed
    worker.onmessage = ({ data }: MessageEvent<Reply>) => {
      if (session.aborted) return
      if (data.type === 'progress') loading(data.label)
      if (data.type === 'loadError') failed()
      if (data.type === 'ready') {
        window.clearTimeout(timeout)
        resolve()
        change({ loading: false, ready: true, label: 'AI sẵn sàng trò chuyện bằng tiếng Anh.' })
      }
    }
  })
  engine = { worker, ready, session, stop }
  loading('Đang chuẩn bị AI · Lần đầu tải khoảng 390 MB')
  return ready
}

export async function askLocal(
  request: ChatRequest,
  signal?: AbortSignal,
  update?: (text: string) => void,
) {
  if (request.image)
    throw Error('AI trên máy chỉ đọc văn bản. Hãy dán chữ hoặc chọn đoạn văn trong PDF.')
  if (!engine) throw Error(loadError)
  const { worker, ready, session } = engine
  const id = ++sequence
  return new Promise<string>((resolve, reject) => {
    let text = ''
    let timer: number | undefined
    function cleanup() {
      window.clearTimeout(timer)
      worker.removeEventListener('message', receive)
      signal?.removeEventListener('abort', abort)
      session.removeEventListener('abort', abort)
    }
    function cancel(reason: Error) {
      cleanup()
      if (timer !== undefined && !session.aborted)
        worker.postMessage({ id, cancel: true } satisfies Command)
      reject(reason)
    }
    function abort() {
      cancel(session.reason ?? new DOMException('Đã dừng phản hồi.', 'AbortError'))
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
    // A cancelled turn must never reach the worker after a slow first download.
    ready
      .then(() => {
        if (signal?.aborted || session.aborted) return
        timer = window.setTimeout(
          () => cancel(new Error('Máy phản hồi chậm. Hãy thử một câu ngắn hơn.')),
          120_000,
        )
        worker.addEventListener('message', receive)
        worker.postMessage({ id, request } satisfies Command)
      })
      .catch(cancel)
  })
}
