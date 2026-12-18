import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronRight,
  Clock3,
  Headphones,
  MessageCircle,
  Mic,
  RefreshCcw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { Modal, Week } from './App'
import { AccountPanel } from './Account'
import {
  cardKey,
  reviewTime,
  dateKey,
  dayDate,
  durationText,
  intensities,
  labels,
  levels,
  list,
  minutes,
  modes,
  prettyDate,
  topicById,
  type Card,
  type Conversation,
  type Entry,
  type Intensity,
  type Phase,
  type Profile,
} from './data'
import { material, topics, type Level, type Topic } from './lessons/curriculum'
import { ListenButton } from './lessons'
import { askAI, checkStatus, onPages, put, releaseEngine, useBook } from './store'
import type { TalkSetup } from './Talk'
import type { useVoice } from './voice'

type Player = ReturnType<typeof useVoice>
type Launch = (setup: TalkSetup) => void
export function Settings({
  profile,
  save,
  warnOnSwitch,
}: {
  profile: Profile
  save: (p: Profile) => void
  warnOnSwitch: boolean
}) {
  const { status, local } = useBook()
  const [draft, set] = useState<Profile | null>(null)
  const p = draft ?? profile
  return (
    <>
      <h2>Cài đặt học tập</h2>
      {onPages && <AccountPanel warnOnSwitch={warnOnSwitch || !!draft} />}
      <form
        className="preferences"
        onSubmit={(e) => {
          e.preventDefault()
          if (p.name.trim()) save({ ...p, name: p.name.trim() })
        }}
      >
        <label>
          Tên hiển thị
          <input
            required
            maxLength={20}
            value={p.name}
            onChange={(e) => set({ ...p, name: e.target.value })}
          />
        </label>
        <fieldset>
          <legend>Trình độ tiếng Anh</legend>
          <div className="choices">
            {levels.map((l) => (
              <button
                type="button"
                key={l}
                aria-pressed={p.level === l}
                onClick={() => set({ ...p, level: l })}
              >
                {l}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Giai đoạn hiện tại</legend>
          <div className="choices">
            {(['work', 'break'] as Phase[]).map((phase) => (
              <button
                type="button"
                key={phase}
                aria-pressed={p.phase === phase}
                onClick={() => set({ ...p, phase })}
              >
                {phase === 'work' ? 'Đang đi làm' : 'Đang nghỉ việc'}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Cường độ mặc định</legend>
          <div className="choices">
            {intensities.map((n, i) => (
              <button
                type="button"
                key={n}
                aria-pressed={p.defaults[p.phase] === i}
                onClick={() => set({ ...p, defaults: { ...p.defaults, [p.phase]: i as Intensity } })}
              >
                {n}
                <small>{minutes[p.phase][i]} phút</small>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Giọng đọc · {p.speed}×</legend>
          <input
            aria-label="Tốc độ đọc"
            type="range"
            min="0.6"
            max="1.4"
            step="0.1"
            value={p.speed}
            onChange={(e) => set({ ...p, speed: Number(e.target.value) })}
          />
          <label>
            Giọng tiếng Anh
            <select
              value={p.voice || 'heart'}
              onChange={(e) => set({ ...p, voice: e.target.value === 'device' ? 'device' : 'heart' })}
            >
              <option value="heart">Heart · Anh Mỹ (Kokoro)</option>
              <option value="device">Giọng có sẵn trên máy</option>
            </select>
            {p.voice !== 'device' && <small>Tải khoảng 95 MB khi dùng giọng Heart lần đầu.</small>}
          </label>
        </fieldset>
        <div className="soft">
          <div className="row">
            <b>{status.ready ? 'Kết nối AI' : 'AI trên thiết bị'}</b>
            {!onPages && (
              <button type="button" className="icon" aria-label="Kiểm tra kết nối" onClick={checkStatus}>
                <RefreshCcw size={16} />
              </button>
            )}
          </div>
          <p>
            {status.ready
              ? 'Cloudflare đã kết nối · ' +
                status.used.toLocaleString('vi-VN') +
                ' / ' +
                status.limit.toLocaleString('vi-VN') +
                ' Neurons ước tính hôm nay.'
              : local.label}
          </p>
          {!status.ready && (
            <>
              {!onPages && <p>Tiến độ và lịch sử trò chuyện được lưu trong trình duyệt này.</p>}
              {local.loading && (
                <button type="button" className="pill" onClick={releaseEngine}>
                  Hủy tải
                </button>
              )}
            </>
          )}
        </div>
        <button className="primary wide" disabled={!p.name.trim()}>
          Lưu cài đặt
        </button>
      </form>
    </>
  )
}

export function WordCard({
  topic,
  level,
  player,
  active,
}: {
  topic: Topic
  level: Level
  player: Player
  active: boolean
}) {
  const { db } = useBook()
  const [i, setIndex] = useState(0)
  const phrases = material(topic.id, level).phrases
  const card = phrases[i % phrases.length]
  const key = cardKey(card.en)
  const saved = !!db[key]?.value
  const { preload } = player
  const next = phrases[(i + 1) % phrases.length]
  useEffect(() => {
    if (active) return preload([card.en, next.en])
  }, [active, card.en, next.en, preload])
  return (
    <section className="box phrase">
      <div className="row">
        <h2>Cụm từ hôm nay</h2>
        <button
          className="icon"
          aria-label={saved ? 'Bỏ lưu' : 'Lưu cụm từ'}
          onClick={() => put({ [key]: saved ? null : { ...card, due: dateKey() } })}
        >
          {saved ? <BookmarkCheck size={20} /> : <Bookmark size={20} />}
        </button>
      </div>
      <div className="row">
        <h3 lang="en">{card.en}</h3>
        <ListenButton
          className="icon"
          label="Nghe phát âm"
          size={19}
          active={active && player.speaking}
          playing={player.playing}
          cancel={player.cancel}
          play={() => {
            player.cancel()
            player.speak(card.en)
          }}
        />
      </div>
      <p>{card.vi}</p>
      <button
        className="text-link"
        onClick={() => {
          player.cancel()
          setIndex(i + 1)
        }}
      >
        Cụm tiếp theo <ArrowRight size={16} />
      </button>
      {player.error && <small>{player.error}</small>}
    </section>
  )
}

function searchText(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').trim().replace(/\s+/g, ' ')
}

const categories = ['Tất cả', ...new Set(topics.map((t) => t.category))]

function useTopicFilter() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState(categories[0])
  const term = searchText(query)
  const shown = topics.filter(
    (t) =>
      (category === categories[0] || t.category === category) &&
      searchText([t.title, t.description, t.category, t.goal, t.id].join(' ')).includes(term),
  )
  const search = (
    <label className="search">
      <Search size={18} />
      <input type="search" aria-label="Tìm chủ đề" placeholder="Tìm chủ đề" maxLength={120} value={query} onChange={(e) => setQuery(e.target.value)} />
    </label>
  )
  const count = shown.length === topics.length
    ? topics.length + ' chủ đề · ' + (categories.length - 1) + ' nhóm'
    : shown.length + ' / ' + topics.length + ' chủ đề'
  return { query, category, setCategory, shown, search, count }
}

type TopicSelection = { chosen: string; select: (id: string) => void }

export function TopicPicker({ chosen, select }: TopicSelection) {
  const { category, setCategory, shown, search, count } = useTopicFilter()
  return (
    <>
      <h2>Đổi chủ đề</h2>
      <div className="topic-filters">
        {search}
        <select aria-label="Nhóm chủ đề" value={category} onChange={(e) => setCategory(e.target.value)}>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <small role="status">{count}</small>
      <div className="menu topic-options">
        {shown.map((t) => (
          <button key={t.id} aria-pressed={t.id === chosen} onClick={() => select(t.id)}>
            <span>
              <span lang="en">{t.title}</span>
              <small>{t.description}</small>
            </span>
            {t.id === chosen ? <Check /> : <ChevronRight />}
          </button>
        ))}
        {!shown.length && <p>Hãy thử từ khóa hoặc nhóm chủ đề khác.</p>}
      </div>
    </>
  )
}

export function Practice({
  chosen,
  select,
  level,
  talk,
}: TopicSelection & { level: Level; talk: Launch }) {
  const [detail, show] = useState<Topic>()
  const { query, category, setCategory, shown, search, count } = useTopicFilter()
  return (
    <>
      <div className="row page-title">
        <div>
          <h1>Thư viện luyện tập</h1>
          <small role="status">{count}</small>
        </div>
        {search}
      </div>
      <div className="filters">
        {categories.map((c) => (
          <button className="pill" key={c} aria-pressed={category === c} onClick={() => setCategory(c)}>
            {c}
          </button>
        ))}
      </div>
      <div className="library">
        {shown.map((t) => (
          <button key={t.id} className="box topic" onClick={() => show(t)}>
            <span className="row">
              <span className="eyebrow">{t.category}</span>
              {chosen === t.id && <Check size={18} />}
            </span>
            <b lang="en">{t.title}</b>
            <span>{t.description}</span>
            <span className="row">
              <small>{level}</small>
              <ArrowRight size={18} />
            </span>
          </button>
        ))}
      </div>
      {!shown.length && <p>Chưa có kết quả. Anh có thể tự chọn chủ đề để trò chuyện.</p>}
      <button className="primary" onClick={() => talk({ mode: modes[0], topic: query.trim() })}>
        <Mic size={18} />
        {query.trim() ? 'Trò chuyện về “' + query.trim() + '”' : 'Trò chuyện tự do'}
      </button>
      {detail && (
        <Modal title={detail.title} close={() => show(undefined)}>
          <h2>{detail.title}</h2>
          <p>{detail.goal}</p>
          <div className="soft">
            <b>Cụm từ sẽ học</b>
            {material(detail.id, level).phrases.map((p) => (
              <p key={p.en}>
                {p.en} · {p.vi}
              </p>
            ))}
          </div>
          <div className="line">
            <button className="primary" onClick={() => select(detail.id)}>
              Chọn cho hôm nay
            </button>
            <button className="pill" onClick={() => talk({ mode: modes[1], topic: detail.title })}>
              <Mic size={16} />
              Nhập vai
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}

function LearningStats({ day, profile }: { day: string; profile: Profile }) {
  const { db, status, local } = useBook()
  const [span, setSpan] = useState(7)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const after = dateKey(dayDate(day), 1 - span)
  const entries = list<Entry>(db, 'done').filter((e) => e.day >= after && e.day <= day)
  const chats = list<Conversation>(db, 'chat').filter((c) => c.date >= after && c.date <= day)
  const user = chats
    .flatMap((c) => c.messages.slice(c.contextCount ?? 0))
    .filter((m) => m.role === 'user' && !m.feedback)
  const audio = user.filter((m) => m.spoken)
  const reactions = audio.filter((m) => m.reaction !== undefined)
  const scored = entries.filter((e) => e.score !== undefined)
  const learned = entries.reduce((total, e) => total + e.duration, 0)
  const full = learned + chats.reduce((n, c) => n + ((db['time/' + c.id]?.value as number) || 0), 0)
  const stats = [
    [durationText(full), 'Phút học · mm:ss', Clock3],
    [
      audio.length ? durationText(audio.reduce((n, m) => n + (m.spoken || 0), 0)) : '—',
      'Thời gian nói · mm:ss',
      Mic,
    ],
    [String(user.length), 'Lượt trả lời', MessageCircle],
    [
      scored.length ? Math.round(scored.reduce((n, e) => n + e.score!, 0) / scored.length) + '%' : '—',
      'Nghe và đọc đúng',
      Headphones,
    ],
  ] as const
  const reportKey = 'report/' + day
  const reportJob = useRef<AbortController | null>(null)
  useEffect(() => () => reportJob.current?.abort(), [span, day])
  async function report() {
    if (reportJob.current) {
      reportJob.current.abort()
      return
    }
    const controller = new AbortController()
    const { signal } = controller
    reportJob.current = controller
    setPending(true)
    setError('')
    try {
      // Keep measured progress separate from generated practice material.
      if (!status.ready) {
        const weakest = scored.reduce<Entry | undefined>(
          (low, entry) => (!low || entry.score! < low.score! ? entry : low),
          undefined,
        )
        const unit = weakest || entries[0]
        const topic = unit
          ? topicById(unit.topicId).title
          : chats.find((c) => c.topic)?.topic || 'Daily life'
        const focus =
          weakest && weakest.score! < 100
            ? 'Ôn lại bài ' +
              labels[weakest.kind].toLowerCase() +
              ' về “' +
              topic +
              '” (' +
              weakest.score +
              '%).'
            : 'Luyện thêm một lượt nói về “' + topic + '”.'
        const reply = await askAI({
          level: profile.level,
          mode: 'report',
          topic,
          memory: '',
          messages: [
            {
              role: 'user',
              content:
                'Ask me one short question in English about ' + topic + '. Return only the question.',
            },
          ],
        }, signal)
        if (signal.aborted) return
        const question = reply.match(/[^.!?\n]{4,175}\?/)?.[0].trim()
        const prompt = question || 'What would you say in this situation?'
        put({
          [reportKey]: [
            '7 ngày qua · ' +
              durationText(full) +
              ' học tập · ' +
              entries.length +
              ' bài · ' +
              user.length +
              ' lượt trả lời.',
            focus + ' Thử trả lời câu sau bằng hai câu tiếng Anh.',
            prompt,
          ].join('\n\n'),
        })
        return
      }
      const prompt = JSON.stringify({
        results: entries.slice(0, 35).map((e) => [labels[e.kind], topicById(e.topicId).title, e.score]),
        sessions: chats.slice(0, 12).map((c) => c.summary || c.topic),
        minutes: Math.floor(full / 60),
        contributions: user.length,
      })
      const response = await askAI({
        level: profile.level,
        mode: 'report',
        topic: 'Weekly review',
        memory: '',
        messages: [{ role: 'user', content: prompt }],
      }, signal)
      if (!signal.aborted) put({ [reportKey]: response })
    } catch (e) {
      if (!signal.aborted) setError((e as Error).message)
    } finally {
      reportJob.current = null
      setPending(false)
    }
  }
  return (
    <>
      <div className="row page-title">
        <h1>Tiến độ của {profile.name}</h1>
        <select
          aria-label="Khoảng thời gian"
          value={span}
          onChange={(e) => setSpan(Number(e.target.value))}
        >
          <option value="1">Hôm nay</option>
          <option value="7">7 ngày qua</option>
          <option value="30">30 ngày qua</option>
        </select>
      </div>
      <div className="stats">
        {stats.map(([num, label, Icon]) => (
          <div key={label} className="box">
            <Icon size={20} />
            <strong>{num}</strong>
            <small>{label}</small>
          </div>
        ))}
      </div>
      {reactions.length > 0 && (
        <p>
          Thời gian phản xạ trung bình{' '}
          {Math.round(reactions.reduce((n, m) => n + m.reaction!, 0) / reactions.length / 100) / 10} giây
        </p>
      )}
      <div className="progress-grid">
        <Week day={day} />
        <section className="box">
          <h2>Tổng kết tuần</h2>
          <p className="pre">
            {String(
              db[reportKey]?.value ||
                'Tổng hợp các bài đã học trong 7 ngày và chọn nội dung cần luyện tiếp.',
            )}
          </p>
          <button
            className="text-link"
            disabled={!pending && (span !== 7 || (!entries.length && !user.length))}
            onClick={report}
          >
            <Sparkles size={16} />
            {pending
              ? (local.loading ? local.label : 'Đang tổng hợp…') + ' · Hủy'
              : 'Tạo nhận xét với AI'}
          </button>
          {(span !== 7 || (!entries.length && !user.length)) && (
            <small>
              {span !== 7 ? 'Chọn 7 ngày qua để tổng kết.' : 'Hoàn thành bài đầu tiên để tổng kết.'}
            </small>
          )}
          {error && <small>{error}</small>}
        </section>
      </div>
    </>
  )
}

export function Progress({
  day,
  profile,
  noteDraft,
  setNotes,
  talk,
  due,
  review,
  player,
  active,
}: {
  day: string
  profile: Profile
  noteDraft: string | null
  setNotes: (draft: string | null) => void
  talk: Launch
  due: Card[]
  review: () => void
  player: Player
  active: boolean
}) {
  const { db } = useBook()
  const [page, setPage] = useState(0)
  const [detail, show] = useState<Conversation>()
  const notes = noteDraft ?? String(db.memory?.value || '')
  const [saved, setSaved] = useState(false)
  const entries = list<Entry>(db, 'done')
  const chats = list<Conversation>(db, 'chat')
  const cards = useMemo(() => list<Card>(db, 'card'), [db])
  const [listening, setListening] = useState('')
  const records = useRef<HTMLElement>(null)
  const { preload } = player
  useEffect(() => {
    if (!active || page !== 2 || !records.current || !cards.length) return
    if (typeof IntersectionObserver === 'undefined') {
      return preload(cards.slice(0, 4).map((card) => card.en))
    }
    // Follow the visible notebook entries instead of synthesizing a large collection.
    const visible = new Set<number>()
    let release: (() => void) | undefined
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const index = Number(entry.target.getAttribute('data-card-index'))
        if (entry.isIntersecting) visible.add(index)
        else visible.delete(index)
      }
      release?.()
      const indices = [...visible].sort((a, b) => a - b).slice(0, 4)
      if (indices.length) release = preload(indices.map((index) => cards[index].en))
    })
    records.current.querySelectorAll('[data-card-index]').forEach((row) => observer.observe(row))
    return () => {
      observer.disconnect()
      observer.takeRecords()
      release?.()
    }
  }, [active, page, cards, preload])
  return (
    <>
      <LearningStats day={day} profile={profile} />
      <section className="box records" ref={records}>
        <div className="filters">
          {['Bài đã học', 'Hội thoại', 'Sổ tay (' + cards.length + ')', 'Trí nhớ AI'].map((t, i) => (
            <button
              key={t}
              aria-pressed={i === page}
              className="pill"
              onClick={() => {
                if (i !== page) player.cancel()
                setPage(i)
              }}
            >
              {t}
            </button>
          ))}
        </div>
        {page === 0 &&
          (entries.length ? (
            entries.map((e) => (
              <div className="record" key={[e.day, e.topicId, e.kind, e.level].join('/')}>
                <small>
                  {prettyDate(e.day)} · {durationText(e.duration)}{' '}
                  {e.level && ' · ' + e.level}
                  {e.score !== undefined ? ' · ' + e.score + '%' : ''}
                </small>
                <b>
                  {labels[e.kind]} · {topicById(e.topicId).title}
                </b>
                <p className="pre">{e.note}</p>
              </div>
            ))
          ) : (
            <p>Bài hoàn thành sẽ được lưu ở đây.</p>
          ))}
        {page === 1 && (
          <div className="menu">
            {chats.length ? (
              chats.map((c) => (
                <button key={c.id} onClick={() => show(c)}>
                  <span>
                    {c.topic || c.mode}
                    <small>
                      {prettyDate(c.date)} · {c.messages.length} tin nhắn {c.demo ? ' · Luyện mẫu' : ''}
                    </small>
                  </span>
                  <ChevronRight />
                </button>
              ))
            ) : (
              <p>Lịch sử sẽ hiện khi anh gửi tin nhắn đầu tiên.</p>
            )}
          </div>
        )}
        {page === 2 && (
          <>
            {cards.length ? (
              <button className="primary" onClick={review}>
                {due.length
                  ? 'Ôn ' + due.length + ' thẻ đến hạn'
                  : 'Luyện thêm · ' + cards.length + ' thẻ'}
              </button>
            ) : (
              <p>Bấm biểu tượng lưu trong bài học để thêm cụm từ.</p>
            )}
            {cards.map((c, index) => (
              <div className="row record" key={c.en} data-card-index={index}>
                <span className="grow pre">
                  <b>{c.en}</b>
                  <p>{c.vi}</p>
                  <small>{due.includes(c) ? 'Đến hạn ôn' : reviewTime(c)}</small>
                </span>
                <ListenButton
                  className="icon"
                  label="Nghe mẫu"
                  active={active && player.speaking && listening === c.en}
                  playing={player.playing}
                  cancel={player.cancel}
                  play={() => {
                    player.cancel()
                    setListening(c.en)
                    player.speak(c.en)
                  }}
                />
                <button
                  className="icon"
                  aria-label="Bỏ lưu"
                  onClick={() => {
                    if (listening === c.en) player.cancel()
                    put({ [cardKey(c.en)]: null })
                  }}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </>
        )}
        {page === 3 && (
          <div className="preferences">
            <label>
              Những điều anh muốn AI ghi nhớ
              <textarea
                rows={3}
                maxLength={900}
                placeholder="Mục tiêu học, sở thích hay cách trò chuyện…"
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value)
                  setSaved(false)
                }}
              />
            </label>
            <button
              className="primary"
              onClick={() => {
                put({ memory: notes.trim() })
                setNotes(null)
                setSaved(true)
              }}
            >
              {saved ? 'Đã lưu' : 'Lưu ghi chú'}
            </button>
            {chats
              .filter((c) => c.summary)
              .map((c) => (
                <div key={c.id} className="record">
                  <b>{c.topic || c.mode}</b>
                  <p>{c.summary}</p>
                  <button
                    className="text-link"
                    onClick={() => put({ ['chat/' + c.id]: { ...c, summary: undefined } })}
                  >
                    Quên bản tóm tắt
                  </button>
                </div>
              ))}
          </div>
        )}
      </section>
      {detail && (
        <Modal title="Hội thoại" close={() => show(undefined)}>
          <h2>{detail.topic || detail.mode}</h2>
          <div className="messages">
            {detail.messages.map((m, i) => (
              <p className={'bubble ' + m.role} key={i}>
                {m.content}
              </p>
            ))}
          </div>
          <div className="line">
            <button
              className="primary"
              onClick={() => talk({ mode: detail.mode, topic: detail.topic, previous: detail })}
            >
              Tiếp tục
            </button>
            <button
              className="pill"
              onClick={() => {
                if (window.confirm('Xóa hội thoại và bản tóm tắt này?')) {
                  put({ ['chat/' + detail.id]: null, ['time/' + detail.id]: null })
                  show(undefined)
                }
              }}
            >
              Xóa hội thoại
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
