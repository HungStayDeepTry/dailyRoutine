import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  BookOpenText,
  BriefcaseBusiness,
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Coffee,
  Flame,
  Headphones,
  House,
  Mic,
  MoonStar,
  NotebookPen,
  Play,
  RefreshCcw,
  Settings2,
  Shuffle,
  SlidersHorizontal,
  Sprout,
  Sun,
  X,
} from 'lucide-react'
import { Lesson, topics } from './lessons'
import { Review } from './lessons/Review'
import {
  initial,
  dateKey,
  dayDate,
  planFor,
  routine,
  minutes,
  intensities,
  labels,
  modes,
  topicById,
  completionKey,
  cardKey,
  cardsDue,
  list,
  type Entry,
  type Card,
  type Intensity,
  type Kind,
  type Plan,
  type Profile,
  type Result,
  type Conversation,
  type RecordValue,
} from './data'
import { useBook, askAI, put, getBook, releaseEngine, onPages } from './store'
import { GoogleLogin } from './Account'
import { ThemeToggle } from './ThemeToggle'
import { useVoice } from './voice'
import { Settings, Practice, Progress, WordCard } from './Panels'
import { Talk, type TalkSetup } from './Talk'

const tabs = [
  { label: 'Hôm nay', icon: House },
  { label: 'Trò chuyện', icon: AudioLines },
  { label: 'Luyện tập', icon: BookOpen },
  { label: 'Tiến độ', icon: ChartNoAxesColumn },
]
const icons = {
  review: RefreshCcw,
  listening: Headphones,
  speaking: Mic,
  reading: BookOpenText,
  writing: NotebookPen,
}
const subtitles = {
  review: 'Flashcard theo chủ đề',
  listening: 'Nghe và trả lời câu hỏi',
  speaking: 'Nhập vai cùng AI',
  reading: 'Đọc hiểu tình huống',
  writing: 'Viết câu trả lời',
}

export function Modal({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal-body">
        <button className="modal-x icon" onClick={close} aria-label="Đóng">
          <X size={20} />
        </button>
        {children}
      </div>
    </dialog>
  )
}

export function Orb({ live = false }: { live?: boolean }) {
  return (
    <div aria-hidden="true" className={'orb' + (live ? ' live' : '')}>
      <div />
      <div />
      <div />
      <AudioLines size={40} strokeWidth={2.3} />
    </div>
  )
}

export function Week({ day, open }: { day: string; open?: () => void }) {
  const { db } = useBook()
  const active = new Set(list<Entry>(db, 'done').map((e) => e.day))
  const days = Array.from({ length: 7 }, (_, i) =>
    dateKey(dayDate(day), i - ((dayDate(day).getDay() + 6) % 7)),
  )
  let streak = 0
  const offset = active.has(day) ? 0 : -1
  while (active.has(dateKey(dayDate(day), offset - streak))) streak++
  return (
    <section className="box week">
      <div className="row">
        <h2>Tuần này</h2>
        <span className="streak" title="Chuỗi ngày học liên tiếp">
          <Flame fill="#ffad5b" stroke="#e98436" size={18} />
          {streak} ngày
        </span>
      </div>
      <div className="days">
        {days.map((d, i) => (
          <div className={(d === day ? 'current ' : '') + (active.has(d) ? 'learned' : '')} key={d}>
            <span>{i === 6 ? 'CN' : 'T' + (i + 2)}</span>
            <b>{active.has(d) ? <Check size={17} /> : dayDate(d).getDate()}</b>
          </div>
        ))}
      </div>
      {open && (
        <button className="text-link stretch" onClick={open}>
          Xem tiến độ <ArrowRight size={16} />
        </button>
      )}
    </section>
  )
}

function memoryText(db: ReturnType<typeof getBook>) {
  const notes = list<Conversation>(db, 'chat')
    .filter((c) => c.summary)
    .slice(0, 3)
    .map((c) => c.summary)
  return [db.memory?.value || '', ...notes].join('\n').slice(0, 1800)
}

export function App() {
  const { db, notice, status, local, account } = useBook()
  const [clock, setClock] = useState(Date.now)
  const day = dateKey(new Date(clock))
  const due = cardsDue(db, day, clock)
  const [tab, setTab] = useState(0)
  const [modal, setModal] = useState<'profile' | 'intensity' | 'topics' | null>(null)
  const [activity, setActivity] = useState<Exclude<Kind, 'speaking'> | null>(null)
  const [talk, setTalk] = useState<TalkSetup>({ mode: modes[0], topic: '' })
  const [toast, setToast] = useState('')
  // A draft survives section navigation but is never used as AI context before Save.
  const [noteDraft, setNoteDraft] = useState<string | null>(null)
  const unsavedNotes = noteDraft !== null && noteDraft !== (db.memory?.value || '')
  const [lessonPlan, setLessonPlan] = useState<Plan | null>(null)
  const profile =
    (db.profile?.value as Profile) ||
    (account
      ? {
          ...initial,
          name: (account.name.trim() || account.email.split('@')[0] || 'bạn').slice(0, 20).trim(),
        }
      : initial)
  const today = planFor(db, day, profile)
  // Sync or settings changes must not silently move a running lesson to a different topic.
  const plan = lessonPlan ?? today
  const topic = topicById(plan.topicId)
  const activities = routine(db, day, plan)
  const next = activities.find((a) => !a.done)
  const count = activities.filter((a) => a.done).length
  const target = minutes[plan.phase][plan.intensity]
  const memory = memoryText(db)
  const startTime = useRef(0)
  const duration = useRef(0)
  const player = useVoice({ ...profile, online: status.ready, onText: () => {}, onInterrupt: () => {} })
  const key = 'draft/' + plan.topicId + '/' + plan.level
  const busy = Boolean(activity) || tab === 1

  useEffect(() => {
    if (busy) return
    const update = () => setClock(Date.now())
    const tomorrow = new Date(clock)
    tomorrow.setHours(24, 0, 0, 0)
    const nextChange = list<Card>(db, 'card').reduce(
      (next, { dueAt }) => (dueAt && dueAt > clock ? Math.min(next, dueAt) : next),
      tomorrow.getTime(),
    )
    const timer = window.setTimeout(update, Math.max(0, nextChange - Date.now()))
    document.addEventListener('visibilitychange', update)
    return () => {
      document.removeEventListener('visibilitychange', update)
      window.clearTimeout(timer)
    }
  }, [busy, clock, db])
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 3250)
    return () => window.clearTimeout(timer)
  }, [toast])
  useEffect(() => {
    if (!busy) return
    const pause = () => {
      if (startTime.current) duration.current += Date.now() - startTime.current
      startTime.current = 0
    }
    const onVisibility = () => {
      if (document.hidden) pause()
      else if (!startTime.current) startTime.current = Date.now()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      // The day or a short review deadline may have changed during the lesson.
      setClock(Date.now())
    }
  }, [busy])

  function startClock() {
    duration.current = 0
    startTime.current = Date.now()
  }
  function go(index: number) {
    player.cancel()
    setLessonPlan(null)
    setTab(index)
    setModal(null)
    setActivity(null)
    window.scrollTo(0, 0)
  }
  function openTalk(setup: TalkSetup = { mode: modes[0], topic: '' }) {
    setTalk(setup)
    startClock()
    go(1)
  }
  function start(kind: Kind) {
    if (kind !== 'review' || tab !== 3 || due.length) put({ ['plan/' + day]: plan })
    setModal(null)
    startClock()
    if (kind === 'speaking') openTalk({ topic: topic.title, mode: modes[1], routine: true })
    else {
      player.cancel()
      setActivity(kind)
    }
    setLessonPlan(plan)
  }
  function closeLesson() {
    setActivity(null)
    setLessonPlan(null)
  }
  function finish(kind: Kind, result: Result) {
    const seconds = Math.max(
      1,
      Math.round((duration.current + (startTime.current ? Date.now() - startTime.current : 0)) / 1000),
    )
    const doneKey = completionKey(db, day, plan, kind)
    const old = db[doneKey]?.value as Entry | undefined
    const changes: Record<string, RecordValue> = {
      [doneKey]: {
        day,
        kind,
        level: plan.level,
        topicId: topic.id,
        note: result.note,
        score: result.score,
        duration: seconds + (old?.duration ?? 0),
      },
    }
    for (const card of result.review || []) {
      const key = cardKey(card.en)
      // Bookmarking a phrase in another lesson must preserve its existing review schedule.
      if (!db[key]?.value)
        changes[key] = { en: card.en, vi: card.vi, due: dateKey(dayDate(day), card.days) }
    }
    const complete = activities.every((a) => a.done || a.kind === kind)
    if (kind === 'writing') changes[key] = null
    if (complete) changes[completionKey(db, day, plan)] = 1
    put(changes)
    if (kind === 'review') return
    setToast(complete ? 'Đã hoàn thành bài học hôm nay!' : 'Đã hoàn thành · ' + labels[kind])
    go(0)
  }
  function changeTopic(id: string) {
    put({ ['plan/' + day]: { ...plan, topicId: id } })
    go(0)
  }
  function saveProfile(updated: Profile) {
    const defaultsUpdated =
      updated.phase !== profile.phase ||
      updated.defaults[updated.phase] !== profile.defaults[profile.phase]
    put({
      profile: updated,
      ['plan/' + day]: {
        ...today,
        ...(today.level !== updated.level && { legacyLevel: today.legacyLevel ?? today.level }),
        phase: updated.phase,
        level: updated.level,
        intensity: defaultsUpdated ? updated.defaults[updated.phase] : today.intensity,
      },
    })
    setModal(null)
  }
  const askForExercise = (prompt: string, signal?: AbortSignal) =>
    askAI({
      topic: topic.title,
      level: plan.level,
      messages: [{ role: 'user', content: prompt }],
      memory,
      mode: 'exercise',
    }, signal)
  const now = dayDate(day)
  const hour = new Date().getHours()
  const greeting = hour < 11 ? 'sáng' : hour < 14 ? 'trưa' : hour < 18 ? 'chiều' : 'tối'
  const nowText = now.toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  return (
    <>
      <header>
        <div className="wrap top">
          <button className="brand" onClick={() => go(0)}>
            <span>
              <Sprout size={26} />
            </span>
            Daily English
          </button>
          <nav>
            {tabs.map(({ label, icon: Icon }, i) => (
              <button
                key={label}
                aria-current={tab === i ? 'page' : undefined}
                onClick={() => {
                  if (i !== tab) i === 1 ? openTalk() : go(i)
                }}
              >
                <Icon size={18} />
                {label}
              </button>
            ))}
          </nav>
          <div className={'account' + (onPages && !account ? ' guest' : '')}>
            <ThemeToggle />
            <button
              className="icon"
              aria-label="Cài đặt"
              title="Cài đặt"
              onClick={() => setModal('profile')}
            >
              <Settings2 size={21} />
            </button>
            {onPages && !account ? (
              <GoogleLogin warnOnSwitch={busy || unsavedNotes} />
            ) : (
              <button
                onClick={() => setModal('profile')}
                className="avatar"
                aria-label="Hồ sơ học tập"
                title={account?.email || profile.name}
              >
                {profile.name[0]?.toUpperCase()}
              </button>
            )}
          </div>
        </div>
      </header>
      <main id="stage" className={'wrap page page-' + tab}>
        {notice && <p className="warning">{notice}</p>}
        {tab === 0 && (
          <>
            <div className="greeting row">
              <div>
                <p className="date">
                  <CalendarDays size={15} />
                  {nowText[0].toUpperCase() + nowText.slice(1)}
                </p>
                <h1>
                  Chào buổi {greeting}, {profile.name}! <Sun className="sun" aria-hidden size={30} />
                  <MoonStar className="night-moon" aria-hidden size={29} />
                </h1>
              </div>
              <div className="tools">
                <button className="pill" onClick={() => setModal('profile')}>
                  {plan.phase === 'work' ? <BriefcaseBusiness size={16} /> : <Coffee size={16} />}
                  {plan.level}
                  <ChevronDown size={14} />
                </button>
                <button className="pill" onClick={() => setModal('intensity')}>
                  <SlidersHorizontal size={16} />
                  {intensities[plan.intensity]} · {target} phút
                  <ChevronDown size={14} />
                </button>
              </div>
            </div>
            <div className="grid">
              <section className="hero">
                <div className="hero-content">
                  <div className="eyebrow">
                    <Coffee size={16} />
                    Chủ đề hôm nay
                  </div>
                  <h2 lang="en" className={topic.title.length > 22 ? 'long' : ''}>
                    {topic.title}
                  </h2>
                  <p>{topic.description}</p>
                  <div className="hero-actions">
                    <button
                      className="primary"
                      onClick={() => (next ? start(next.kind) : setModal('topics'))}
                    >
                      {next ? (count ? 'Học tiếp' : 'Bắt đầu học') : 'Học chủ đề khác'}{' '}
                      <ArrowRight size={18} />
                    </button>
                    {next && (
                      <button className="swap" onClick={() => setModal('topics')} title="Đổi chủ đề">
                        <Shuffle size={16} />
                        Đổi chủ đề
                      </button>
                    )}
                  </div>
                </div>
              </section>
              <section className="buddy">
                <Orb />
                <h2>Trò chuyện với AI</h2>
                <p>
                  {status.ready || local.ready
                    ? 'Luyện nói tự do cùng bạn đồng hành'
                    : local.loading
                      ? local.label
                      : profile.voice === 'device'
                        ? 'AI tự tải khi vào học · Lần đầu khoảng 390 MB'
                        : 'AI và giọng Mỹ tự tải · Lần đầu khoảng 485 MB'}
                </p>
                <button onClick={() => openTalk()} className="primary">
                  <Mic size={17} />
                  Bắt đầu trò chuyện
                </button>
              </section>
              <section className="box schedule">
                <div className="row">
                  <h2>Lộ trình hôm nay</h2>
                  <span className="fraction">
                    {count}/{activities.length} hoàn thành
                  </span>
                </div>
                <div className="bar">
                  <div style={{ width: count * 20 + '%' }} />
                </div>
                <div>
                  {activities.map(({ kind, minutes: mins, done }, index) => {
                    const Icon = icons[kind]
                    return (
                      <div key={kind}>
                        {plan.phase === 'break' && (index === 0 || index === 2) && (
                          <div className="period">{index === 0 ? 'Buổi sáng' : 'Buổi chiều'}</div>
                        )}
                        <button className={'task ' + (done ? 'done' : '')} onClick={() => start(kind)}>
                          <span className={'tile ' + kind}>{done ? <Check /> : <Icon size={21} />}</span>
                          <span className="grow">
                            <b>{labels[kind]}</b>
                            <small>
                              {kind === 'review' && due.length
                                ? 'Flashcard · ' + due.length + ' thẻ đến hạn'
                                : done
                                  ? 'Đã hoàn thành'
                                  : subtitles[kind]}
                            </small>
                          </span>
                          <span className="time">
                            <Clock3 size={14} />
                            {mins} phút
                          </span>
                          {next?.kind === kind ? (
                            <span className="play">
                              <Play size={14} fill="currentColor" />
                            </span>
                          ) : (
                            <ChevronRight className="chevron" size={18} />
                          )}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </section>
              <aside>
                <Week day={day} open={() => go(3)} />
                <WordCard topic={topic} level={plan.level} player={player} active={!activity && !modal} />
              </aside>
            </div>
          </>
        )}
        {tab === 1 && (
          <Talk
            settingsOpen={modal === 'profile'}
            profile={profile}
            initial={talk}
            memory={memory}
            day={day}
            onEnd={(completed, note) => {
              if (completed) finish('speaking', { note })
              else go(0)
            }}
            settings={() => setModal('profile')}
            onReset={startClock}
          />
        )}
        {tab === 2 && (
          <Practice chosen={topic.id} select={changeTopic} level={plan.level} talk={openTalk} />
        )}
        {tab === 3 && (
          <Progress
            day={day}
            profile={profile}
            noteDraft={noteDraft}
            setNotes={setNoteDraft}
            talk={openTalk}
            due={due}
            review={() => start('review')}
            player={player}
            active={!activity && !modal}
          />
        )}
      </main>
      {modal === 'profile' && (
        <Modal title="Cài đặt" close={() => setModal(null)}>
          <Settings profile={profile} save={saveProfile} warnOnSwitch={busy || unsavedNotes} />
        </Modal>
      )}
      {modal === 'topics' && (
        <Modal title="Đổi chủ đề" close={() => setModal(null)}>
          <h2>Đổi chủ đề</h2>
          <p className="muted">Chọn tình huống cho bài học hôm nay.</p>
          <div className="menu">
            {topics.map((t) => (
              <button key={t.id} onClick={() => changeTopic(t.id)}>
                <span>
                  {t.title}
                  <small>{t.description}</small>
                </span>
                {t.id === topic.id ? <Check /> : <ChevronRight />}
              </button>
            ))}
          </div>
        </Modal>
      )}
      {modal === 'intensity' && (
        <Modal title="Thời lượng" close={() => setModal(null)}>
          <h2>Hôm nay học bao lâu?</h2>
          <p className="muted">Ngày mai sẽ trở về mức mặc định trong cài đặt.</p>
          <div className="menu">
            {intensities.map((name, i) => (
              <button
                key={name}
                onClick={() => {
                  put({ ['plan/' + day]: { ...plan, intensity: i as Intensity } })
                  setModal(null)
                }}
              >
                <span>
                  {name}
                  <small>{minutes[plan.phase][i]} phút</small>
                </span>
                {i === plan.intensity && <Check />}
              </button>
            ))}
          </div>
          <button className="text-link" onClick={() => setModal('profile')}>
            Đổi giai đoạn và mức mặc định <ChevronRight size={16} />
          </button>
        </Modal>
      )}
      {activity && (
        <Modal title={labels[activity]} close={closeLesson}>
          {local.loading && !status.ready && (
            <div className="model-note">
              <span>{local.label}</span>
              <button onClick={releaseEngine}>Hủy tải</button>
            </div>
          )}
          {activity === 'review' ? (
            <Review
              localOnly={!status.ready}
              db={db}
              due={due}
              topic={topic}
              level={plan.level}
              limit={tab === 3 ? undefined : activities.find((a) => a.kind === 'review')!.minutes * 2}
              audio={player}
              ask={askForExercise}
              save={(card) => put({ [cardKey(card.en)]: card })}
              complete={(note) => finish('review', { note })}
              close={closeLesson}
            />
          ) : (
            <Lesson
              localOnly={!status.ready}
              topic={topic}
              level={plan.level}
              kind={activity}
              minutes={activities.find((a) => a.kind === activity)!.minutes}
              player={player}
              voice={profile.voice}
              speed={profile.speed}
              ask={askForExercise}
              onDone={(r) => finish(activity, r)}
              draft={String(db[key]?.value || '')}
              onDraft={(text) => put({ [key]: text })}
            />
          )}
          {player.error && <p className="warning">{player.error}</p>}
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={18} />
          {toast}
        </div>
      )}
    </>
  )
}
