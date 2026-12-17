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
      typeof value.due === 'string' &&
      (value.dueAt === undefined || Number.isSafeInteger(value.dueAt)) &&
      (value.interval === undefined ||
        (typeof value.interval === 'number' &&
          Number.isInteger(value.interval) &&
          value.interval >= 0 &&
          value.interval <= 365))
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

function decodeNotebook(raw: unknown, strict = false): Notebook {
  if (!isObject(raw)) throw new Error('Invalid notebook')
  const records = Object.entries(raw).filter(
    ([key, entry]) => !Object.hasOwn(Object.prototype, key) && validEntry(key, entry),
  )
  if (records.length !== Object.keys(raw).length) {
    if (strict) throw new Error('Invalid notebook entries')
    notice = 'Đã bỏ qua một số mục bị hỏng trong lịch sử học.'
  }
  return Object.fromEntries(records) as Notebook
}

export const onPages = import.meta.env.MODE === 'pages'
const guestKey = onPages ? import.meta.env.BASE_URL + 'daily-english.v1' : 'daily-english.v1'
let storageKey = guestKey
let notice = ''
function readCached(key: string): Notebook {
  try {
    return decodeNotebook(JSON.parse(localStorage.getItem(key) || '{}'))
  } catch {
    notice = 'Chưa đọc được dữ liệu trên máy. Kiểm tra quyền lưu trữ của trình duyệt.'
    return {}
  }
}
let notebook: Notebook = onPages ? {} : readCached(storageKey)
type Account = { id: string; name: string; email: string }
type SyncState = 'idle' | 'syncing' | 'synced' | 'error'
let account: Account | null = null
let syncState: SyncState = 'idle'
let guestKeys: string[] | undefined
let signedOut = false
let lastSync = 0
type Status = { ready: boolean; sync: boolean; used: number; limit: number }
let status: Status = { ready: false, sync: false, used: 0, limit: 10000 }
let local = idle
function currentSnapshot() {
  const hasGuestData = guestKeys?.some((key) => !Object.hasOwn(notebook, key)) ?? false
  return { db: notebook, status, notice, local, account, syncState, hasGuestData }
}
let snapshot = currentSnapshot()
const listeners = new Set<() => void>()
let syncing: Promise<boolean> | undefined
let pending = false
let timer: number
function publish(save = false) {
  if (save && !signedOut) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(notebook))
    } catch {
      notice = 'Máy thiếu dung lượng. Hãy xóa bớt lịch sử trò chuyện.'
    }
  }
  snapshot = currentSnapshot()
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
function scheduleSync() {
  window.clearTimeout(timer)
  if (status.sync) timer = window.setTimeout(synchronize, 1000)
}
export function put(changes: Record<string, RecordValue>) {
  if (signedOut) return
  const next = { ...notebook }
  for (const [key, value] of Object.entries(changes))
    next[key] = { value, at: Math.max(Date.now(), (next[key]?.at || 0) + 1) }
  notebook = next
  if (account && !syncing) syncState = 'idle'
  publish(true)
  scheduleSync()
}

function merge(other: Notebook) {
  const merged = { ...notebook }
  let changed = false
  for (const [key, entry] of Object.entries(other)) {
    if (!Object.hasOwn(merged, key) || entry.at > merged[key].at) {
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
  if (signedOut) return
  if (account && e.key === guestKey && guestKeys) {
    guestKeys = Object.keys(guestRecords())
    publish()
    return
  }
  if (e.key !== storageKey || !e.newValue) return
  try {
    const other = decodeNotebook(JSON.parse(e.newValue))
    if (account && hasNewer(other, notebook)) {
      if (!syncing) syncState = 'idle'
      if (document.hasFocus()) scheduleSync()
    }
    merge(other)
  } catch {
    notice = 'Dữ liệu từ thẻ khác bị hỏng. Đã giữ tiến độ hiện tại.'
    publish()
  }
})

// Resolve identity once before React mounts. Changing users reloads the page so
// late callbacks from a lesson or conversation can never write to another user.
export async function initializeAccount() {
  if (!onPages) return
  try {
    const google = await import('./google')
    account = await google.restoreUser()
  } catch {
    notice = 'Chưa kiểm tra được đăng nhập Google. Anh đang học ở chế độ khách.'
  }
  if (account) {
    storageKey = guestKey + ':google:' + account.id
    status = { ...status, sync: true }
  }
  notebook = readCached(storageKey)
  publish()
  if (!account) return
  window.addEventListener('online', synchronize)
  window.addEventListener('focus', () => {
    if (!syncing && Date.now() - lastSync > 30_000) void synchronize()
  })
  void synchronize()
}

function guestRecords(): Notebook {
  return Object.fromEntries(
    Object.entries(readCached(guestKey)).filter(([, entry]) => entry.value !== null),
  )
}

export async function importGuest(): Promise<boolean> {
  if (!account || signedOut) return false
  const guest = guestRecords()
  if (!Object.keys(guest).length) return false
  return queueSync(guest)
}

export async function flushAccount(): Promise<boolean> {
  if (!account) return true
  window.clearTimeout(timer)
  while (syncing) await syncing
  if (syncState !== 'synced') await synchronize()
  return syncState === 'synced'
}

export function clearSyncedCache() {
  if (!account) return
  signedOut = true
  window.clearTimeout(timer)
  if (syncState !== 'synced') return
  try {
    // Another tab may have written an unsynced edit just before sign-out.
    if (localStorage.getItem(storageKey) === JSON.stringify(notebook))
      localStorage.removeItem(storageKey)
  } catch {
    // A browser blocking local storage must not prevent sign-out.
  }
}

async function readRemote(): Promise<{ state: unknown; version: number }> {
  if (onPages) {
    if (!account || signedOut) throw Error()
    return (await import('./google')).readBook(account.id)
  }
  const r = await fetch('/api/state', { cache: 'no-store', signal: AbortSignal.timeout(15000) })
  if (!r.ok) throw Error()
  return r.json()
}

async function writeRemote(state: Notebook, version: number) {
  if (onPages) {
    if (!account || signedOut) throw Error()
    return (await import('./google')).writeBook(account.id, state, version)
  }
  const saved = await fetch('/api/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ state, version }),
    signal: AbortSignal.timeout(15000),
  })
  return saved.status
}

function hasNewer(source: Notebook, target: Notebook) {
  return Object.entries(source).some(
    ([key, entry]) => !Object.hasOwn(target, key) || entry.at > target[key].at,
  )
}

// Changes to separate lessons, cards or conversations merge independently. A deletion is a timestamped tombstone.
async function syncBook(guest?: Notebook): Promise<boolean> {
  if (account) {
    syncState = 'syncing'
    lastSync = Date.now()
    publish()
  }
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      pending = false
      const { state, version } = await readRemote()
      const remote = decodeNotebook(state ?? {}, !!account)
      merge(remote)
      // A retry must reconsider every guest key against the latest remote
      // data, including tombstones. Only persist the import after success.
      const outgoing = guest ? { ...guest, ...notebook } : notebook
      if (hasNewer(outgoing, remote)) {
        const code = await writeRemote(outgoing, version)
        if (code === 409) continue
        if (code === 413) {
          syncState = 'error'
          notice = 'Dữ liệu quá lớn để đồng bộ. Hãy xóa bớt lịch sử trò chuyện rồi thử lại.'
          publish()
          return false
        }
        if (code < 200 || code >= 300) throw Error()
      }
      notice = ''
      if (guest) notebook = { ...guest, ...notebook }
      if (account) {
        guestKeys ??= Object.keys(guestRecords())
        syncState = hasNewer(notebook, outgoing) ? 'idle' : 'synced'
      }
      publish(!!guest)
      return true
    }
    throw Error()
  } catch {
    syncState = 'error'
    notice = guest
      ? 'Chưa nhập được tiến độ. Dữ liệu khách vẫn còn trên máy. Anh có thể thử lại.'
      : 'Đồng bộ tạm dừng. Dữ liệu được giữ trên máy, sẽ thử lại khi có kết nối.'
    publish()
    return false
  }
}

function queueSync(guest?: Notebook): Promise<boolean> {
  if (!status.sync || signedOut) return Promise.resolve(false)
  if (syncing) {
    if (guest) return syncing.then(() => queueSync(guest))
    pending = true
    return syncing
  }
  syncing = syncBook(guest).finally(() => {
    syncing = undefined
    if (pending) void synchronize()
  })
  return syncing
}
export async function synchronize() {
  await queueSync()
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
  if (account || (await refreshStatus())) await synchronize()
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
