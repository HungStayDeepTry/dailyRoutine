import { topics, type Level, type Topic } from './lessons/curriculum'

export type Kind = 'review' | 'listening' | 'speaking' | 'reading' | 'writing'
export type Phase = 'work' | 'break'
export type Intensity = 0 | 1 | 2
export const intensities = ['Nhẹ', 'Vừa', 'Chuyên sâu'] as const
export const minutes = { work: [10, 20, 30], break: [60, 90, 120] }
export const kinds: Kind[] = ['review', 'listening', 'speaking', 'reading', 'writing']
export const labels = {
  review: 'Ôn tập',
  listening: 'Luyện nghe',
  speaking: 'Luyện nói',
  reading: 'Luyện đọc',
  writing: 'Luyện viết',
}
export const levels: Level[] = ['Beginner', 'Intermediate', 'Advanced']
export const modes = [
  'Trò chuyện tự do',
  'Nhập vai',
  'Phản xạ nhanh',
  'Nói theo mẫu',
  'Phát âm',
  'Tranh luận',
  'Phỏng vấn',
]
const distribution: Record<number, number[]> = {
  10: [1, 2, 5, 1, 1],
  20: [2, 4, 10, 2, 2],
  30: [3, 6, 15, 3, 3],
  60: [5, 15, 25, 8, 7],
  90: [10, 20, 40, 10, 10],
  120: [10, 25, 60, 10, 15],
}
export type Profile = {
  name: string
  phase: Phase
  defaults: Record<Phase, Intensity>
  level: Level
  speed: number
  voice?: 'heart' | 'device'
}
export type Plan = { topicId: string; phase: Phase; intensity: Intensity; level: Level }
export type Result = {
  note: string
  score?: number
  review?: { en: string; vi: string; days: number }[]
}
export type Message = {
  role: 'user' | 'assistant'
  content: string
  spoken?: number
  reaction?: number
  file?: string
  feedback?: boolean
}
export type Conversation = {
  id: string
  date: string
  topic: string
  mode: string
  messages: Message[]
  summary?: string
  demo?: boolean
}
// Calendar dates keep older notebooks compatible. Only short retries need a precise timestamp.
export type Card = { en: string; vi: string; due: string; dueAt?: number; interval?: number }
export type Entry = Result & { day: string; kind: Kind; topicId: string; duration: number }
export type RecordValue = Profile | Plan | Entry | Card | Conversation | string | number | null
export type Notebook = Record<string, { value: RecordValue; at: number }>
export const initial: Profile = {
  name: 'Hùng',
  phase: 'work',
  defaults: { work: 1, break: 1 },
  level: 'Intermediate',
  speed: 1,
  voice: 'heart',
}

export function list<T>(db: Notebook, group: string) {
  return Object.entries(db)
    .filter(([key, entry]) => key.startsWith(group + '/') && entry.value !== null)
    .sort((a, b) => b[1].at - a[1].at)
    .map(([, entry]) => entry.value as T)
}

export function dateKey(date = new Date(), offset = 0) {
  const local = new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset)
  return [
    local.getFullYear(),
    String(local.getMonth() + 1).padStart(2, '0'),
    String(local.getDate()).padStart(2, '0'),
  ].join('-')
}
export const dayDate = (day: string) => new Date(day + 'T12:00:00')
export const prettyDate = (day: string) =>
  dayDate(day).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric', year: 'numeric' })
export const durationText = (seconds: number) =>
  [Math.floor(seconds / 60), Math.floor(seconds % 60)].map((n) => String(n).padStart(2, '0')).join(':')
export const topicById = (id: string): Topic => topics.find((t) => t.id === id) ?? topics[0]
export const cardKey = (english: string) => 'card/' + english.trim().toLowerCase()
export const completionKey = (day: string, topicId: string, kind: Kind) =>
  'done/' + day + '/' + topicId + '/' + kind
export const cardsDue = (db: Notebook, day: string, now = Date.now()) =>
  list<Card>(db, 'card')
    .filter((c) => (c.dueAt ? c.dueAt <= now : c.due <= day))
    .sort((a, b) => a.due.localeCompare(b.due) || (a.dueAt ?? 0) - (b.dueAt ?? 0))

export function reviewTime(card: Card) {
  if (!card.dueAt) return 'Ôn ngày ' + prettyDate(card.due)
  const date = new Date(card.dueAt)
  const time = date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  return 'Ôn lúc ' + time + (dateKey(date) === dateKey() ? '' : ' · ' + prettyDate(dateKey(date)))
}

// A topic can span several dates or be paused while another topic is active.
// Count only its current run. Older notebooks may lack an explicit finish record.
function completedKinds(db: Notebook, day: string, plan: Plan) {
  const dates = new Set<string>()
  for (const key of Object.keys(db)) {
    if (!key.startsWith('done/') && !key.startsWith('finished/')) continue
    const [, date, topic] = key.split('/')
    if (topic === plan.topicId && date <= day && db[key].value) dates.add(date)
  }
  const completed = new Set<Kind>()
  for (const date of Array.from(dates).sort()) {
    const prior = db['plan/' + date]?.value as Plan | undefined
    if (prior && prior.level !== plan.level) continue
    if (db['finished/' + date + '/' + plan.topicId]?.value) {
      if (date === day) return new Set(kinds)
      completed.clear()
      continue
    }
    for (const kind of kinds) {
      if (db[completionKey(date, plan.topicId, kind)]?.value) completed.add(kind)
    }
    if (date < day && completed.size === kinds.length) completed.clear()
  }
  return completed
}

export function planFor(db: Notebook, day: string, profile: Profile) {
  const today = db['plan/' + day]?.value as Plan | undefined
  if (today) return today
  const previous = Object.keys(db)
    .filter((k) => k.startsWith('plan/') && k < 'plan/' + day && db[k].value)
    .sort()
    .pop()
  const last = previous && (db[previous]?.value as Plan)
  const dayBefore = previous?.slice(5)
  let topicId = topics[0].id
  if (last && dayBefore) {
    const complete = completedKinds(db, dayBefore, last).size === kinds.length
    const next = topics.findIndex((t) => t.id === last.topicId) + 1
    topicId = complete ? topics[next % topics.length].id : last.topicId
  }
  return {
    topicId,
    phase: profile.phase,
    intensity: profile.defaults[profile.phase],
    level: profile.level,
  }
}

export function routine(db: Notebook, day: string, plan: Plan) {
  const target = minutes[plan.phase][plan.intensity]
  const completed = completedKinds(db, day, plan)
  return kinds.map((kind, i) => ({
    kind,
    minutes: distribution[target][i],
    done: completed.has(kind),
  }))
}
