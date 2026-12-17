import { useSyncExternalStore } from 'react'
import { kinds, levels, type Notebook, type RecordValue, type Message } from './data'
import { askLocal, idle, prepareEngine, type LocalState } from './local'
export { releaseEngine } from './local'

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function validEntry(key: string, entry: unknown) {
  if (!isObject(entry) || !Number.isSafeInteger(entry.at) || !Object.hasOwn(entry, 'value')) return false
  const value = entry.value
  if (value === null) return true
  if (key === 'profile' || key.startsWith('plan/')) {
    if (!isObject(value) || !levels.some((level) => level === value.level)) return false
    if (value.phase !== 'work' && value.phase !== 'break') return false
    const validMode = (mode: unknown) => mode === 0 || mode === 1 || mode === 2
    if (key === 'profile') {
      return (
        typeof value.name === 'string' &&
        Number.isFinite(value.speed) &&
        isObject(value.defaults) &&
        validMode(value.defaults.work) &&
        validMode(value.defaults.break)
      )
    }
    return typeof value.topicId === 'string' && validMode(value.intensity)
  }
  if (key.startsWith('chat/')) {
    return (
      isObject(value) &&
      typeof value.id === 'string' &&
      typeof value.date === 'string' &&
      typeof value.topic === 'string' &&
      typeof value.mode === 'string' &&
      Array.isArray(value.messages) &&
      value.messages.every(
        (message) =>
          isObject(message) &&
          typeof message.content === 'string' &&
          (message.role === 'assistant' || message.role === 'user'),
      )
    )
  }
  if (key.startsWith('card/')) {
    return (
      isObject(value) &&
      typeof value.en === 'string' &&
      typeof value.vi === 'string' &&
      typeof value.due === 'string'
    )
  }
  if (key.startsWith('done/')) {
    return (
      isObject(value) &&
      typeof value.day === 'string' &&
      typeof value.topicId === 'string' &&
      kinds.some((kind) => kind === value.kind) &&
      Number.isFinite(value.duration)
    )
  }
  return typeof value === 'string' || typeof value === 'number'
}

function decodeNotebook(raw: unknown): Notebook {
  if (!isObject(raw)) throw new Error('Invalid notebook')
  const records = Object.entries(raw).filter(
    ([key, entry]) => !Object.hasOwn(Object.prototype, key) && validEntry(key, entry),
  )
  if (records.length !== Object.keys(raw).length)
    notice = 'Đã bỏ qua một số mục bị hỏng trong lịch sử học.'
  return Object.fromEntries(records) as Notebook
}

export const onPages = import.meta.env.MODE === 'pages'
const storageKey = onPages ? import.meta.env.BASE_URL + 'daily-english.v1' : 'daily-english.v1'
let notebook: Notebook = {}
let notice = ''
try {
  notebook = decodeNotebook(JSON.parse(localStorage.getItem(storageKey) || '{}'))
} catch {
  notice = 'Chưa đọc được dữ liệu trên máy. Kiểm tra quyền lưu trữ của trình duyệt.'
}
type Status = { ready: boolean; sync: boolean; used: number; limit: number }
let status: Status = { ready: false, sync: false, used: 0, limit: 10000 }
let local = idle
let snapshot = { db: notebook, status, notice, local }
const listeners = new Set<() => void>()
let syncing = false
let pending = false
let timer: number
function publish(save = false) {
  if (save) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(notebook))
    } catch {
      notice = 'Máy thiếu dung lượng. Hãy xóa bớt lịch sử trò chuyện.'
    }
  }
  snapshot = { db: notebook, status, notice, local }
  listeners.forEach((f) => f())
}
function updateLocal(state: LocalState) {
  if (local.label === state.label && local.loading === state.loading && local.ready === state.ready)
    return
  local = state
  publish()
}
function subscribe(f: () => void) {
  listeners.add(f)
  return () => {
    listeners.delete(f)
  }
}
export function useBook() {
  return useSyncExternalStore(subscribe, () => snapshot)
}
export const getBook = () => notebook
export function put(changes: Record<string, RecordValue>) {
  const next = { ...notebook }
  for (const [key, value] of Object.entries(changes))
    next[key] = { value, at: Math.max(Date.now(), (next[key]?.at || 0) + 1) }
  notebook = next
  publish(true)
  window.clearTimeout(timer)
  if (status.sync) timer = window.setTimeout(synchronize, 1000)
}

function merge(other: Notebook) {
  const merged = { ...notebook }
  let changed = false
  for (const [key, entry] of Object.entries(other)) {
    if (entry?.at > (merged[key]?.at ?? 0)) {
      merged[key] = entry
      changed = true
    }
  }
  if (changed) {
    notebook = merged
    publish(true)
  }
}
window.addEventListener('storage', (e) => {
  if (e.key !== storageKey || !e.newValue) return
  try {
    merge(decodeNotebook(JSON.parse(e.newValue)))
  } catch {
    notice = 'Dữ liệu từ thẻ khác bị hỏng. Đã giữ tiến độ hiện tại.'
    publish()
  }
})

// Changes to separate lessons, cards or conversations merge independently. A deletion is a timestamped tombstone.
export async function synchronize() {
  if (!status.sync) return
  if (syncing) {
    pending = true
    return
  }
  syncing = true
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      pending = false
      const r = await fetch('/api/state', { cache: 'no-store', signal: AbortSignal.timeout(15000) })
      if (!r.ok) throw Error()
      const { state, version } = await r.json()
      merge(decodeNotebook(state ?? {}))
      const dirty = Object.entries(notebook).some(([key, entry]) => entry.at > (state?.[key]?.at || 0))
      if (dirty) {
        const saved = await fetch('/api/state', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state: notebook, version }),
          signal: AbortSignal.timeout(15000),
        })
        if (saved.status === 409) continue
        if (saved.status === 413) {
          notice = 'Dữ liệu quá lớn để đồng bộ. Hãy xóa bớt lịch sử trò chuyện rồi thử lại.'
          publish()
          return
        }
        if (!saved.ok) throw Error()
      }
      notice = ''
      publish()
      return
    }
    throw Error()
  } catch {
    notice = 'Đồng bộ tạm dừng. Dữ liệu được giữ trên máy, sẽ thử lại khi có kết nối.'
    publish()
  } finally {
    syncing = false
    if (pending) void synchronize()
  }
}
async function refreshStatus() {
  if (onPages) return false
  try {
    const r = await fetch('/api/status', { cache: 'no-store', signal: AbortSignal.timeout(7000) })
    if (!r.ok || !r.headers.get('content-type')?.includes('application/json')) return
    status = await r.json()
    publish()
    return true
  } catch {
    if (status.sync) {
      notice = 'Đang ngoại tuyến. Tiến độ được lưu trên máy.'
      publish()
    }
  }
}
export async function checkStatus() {
  if (await refreshStatus()) await synchronize()
}
const firstStatus = onPages ? undefined : refreshStatus()
if (firstStatus) {
  window.addEventListener('online', checkStatus)
  window.addEventListener('focus', checkStatus)
  void firstStatus.then((connected) => {
    if (connected) void synchronize()
  })
}

// Keep the home screen light. Only opening a conversation or asking for help loads the model.
export async function prepareAI() {
  if (firstStatus) await firstStatus
  if (!status.ready) await prepareEngine(updateLocal)
}

export type ChatRequest = {
  level: string
  topic: string
  messages: Message[]
  memory: string
  mode: 'talk' | 'feedback' | 'report' | 'summary' | 'exercise'
  image?: string
  context?: string
}
let quotaTimer: number
export async function askAI(req: ChatRequest, signal?: AbortSignal, update?: (txt: string) => void) {
  if (firstStatus) await firstStatus
  signal?.throwIfAborted()
  if (!status.ready) {
    // askLocal waits on this same load, allowing a single turn to be cancelled independently.
    void prepareEngine(updateLocal).catch(() => {})
    return askLocal(req, signal, update)
  }
  try {
    return await streamChat(req, signal, update)
  } finally {
    window.clearTimeout(quotaTimer)
    quotaTimer = window.setTimeout(refreshStatus, 1300)
  }
}

async function streamChat(req: ChatRequest, signal?: AbortSignal, update?: (txt: string) => void) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      ...req,
      messages: req.messages.map(({ role, content }) => ({ role, content })),
    }),
  })
  if (!response.ok || !response.body) {
    const data = await response.json().catch(() => ({}))
    throw Error(data.error || 'Chưa nhận được phản hồi. Hãy thử lại.')
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let text = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    text += value
    update?.(text)
  }
  if (!text.trim()) throw Error('AI chưa trả lời. Thử hỏi lại một câu ngắn hơn.')
  return text.trim()
}
