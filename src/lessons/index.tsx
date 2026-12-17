import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Bookmark,
  Check,
  CircleCheck,
  Clock3,
  Headphones,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react'
import { material, type Level, type Phrase, type Quiz, type Stage, type Topic } from './curriculum'
import './lessons.css'

export { topics, type Level, type Topic } from './curriculum'

type ReviewItem = Phrase & { days: number }
type LessonResult = { note: string; score?: number; review?: ReviewItem[] }

type LessonProps = {
  localOnly?: boolean
  topic: Topic
  level: Level
  kind: 'listening' | 'reading' | 'writing' | 'review'
  minutes: number
  speak: (text: string) => void
  cancel: () => void
  ask: (prompt: string) => Promise<string>
  onDone: (result: LessonResult) => void
  due: Phrase[]
  draft: string
  onDraft: (text: string) => void
}

type ActivityProps = LessonProps & { stage: Stage }
type Speak = LessonProps['speak']

const activityNames = {
  listening: 'Nghe hiểu',
  reading: 'Đọc hiểu',
  writing: 'Luyện viết',
  review: 'Ôn cụm từ',
}

export function Lesson(props: LessonProps) {
  const { topic, kind, level } = props
  return <Session key={[topic.id, kind, level].join('-')} {...props} stage={material(topic.id, level)} />
}

function Session(props: ActivityProps) {
  const { topic, kind, level, minutes, speak, cancel, stage, onDone } = props
  const [saved, setSaved] = useState<ReviewItem[]>([])
  const stopAudio = useRef(cancel)
  stopAudio.current = cancel
  useEffect(() => () => stopAudio.current(), [])

  function togglePhrase(phrase: Phrase) {
    setSaved((current) =>
      current.some((item) => item.en === phrase.en)
        ? current.filter((item) => item.en !== phrase.en)
        : [...current, { ...phrase, days: 1 }],
    )
  }

  const finish = (result: LessonResult) => onDone({ ...result, review: result.review ?? saved })
  const play: Speak = (text) => {
    cancel()
    speak(text)
  }
  const activity = { ...props, speak: play, onDone: finish }
  const hasDue = kind === 'review' && props.due.length > 0

  return (
    <div className="lesson-content">
      <div className="lesson-meta">
        {activityNames[kind]} <span>·</span> {level} <Clock3 size={14} /> {minutes} phút
      </div>
      <h2>{hasDue ? 'Đến lúc ôn lại' : topic.title}</h2>
      {kind === 'review' && <Review {...activity} />}
      {kind === 'writing' && <Writing {...activity} />}
      {(kind === 'reading' || kind === 'listening') && <Comprehension {...activity} />}
      {kind !== 'review' && (
        <details className="lesson-glossary">
          <summary>Cụm từ hữu ích {saved.length > 0 && '· Đã chọn ' + saved.length}</summary>
          {stage.phrases.map((phrase) => (
            <div className="lesson-phrase" key={phrase.en}>
              <button aria-label={'Nghe ' + phrase.en} onClick={() => play(phrase.en)}>
                <Volume2 size={18} />
              </button>
              <div>
                <strong lang="en">{phrase.en}</strong>
                <span>{phrase.vi}</span>
              </div>
              <button
                aria-label={'Thêm vào ôn tập: ' + phrase.en}
                aria-pressed={saved.some((item) => item.en === phrase.en)}
                onClick={() => togglePhrase(phrase)}
              >
                <Bookmark size={18} />
              </button>
            </div>
          ))}
          <small>Hoàn thành bài để đưa các cụm đã đánh dấu vào lượt ôn ngày mai.</small>
        </details>
      )}
    </div>
  )
}

function Coach({ ask, prompt, label }: { ask: LessonProps['ask']; prompt: string; label: string }) {
  const [busy, setBusy] = useState(false)
  const [reply, setReply] = useState('')
  const [error, setError] = useState('')

  async function requestHelp() {
    setBusy(true)
    setError('')
    try {
      const answer = await ask(prompt)
      if (!answer.trim()) throw new Error('AI chưa trả lời. Bạn có thể thử lại sau.')
      setReply(answer)
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : 'Chưa kết nối được AI. Bạn vẫn có thể xem bài mẫu.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="lesson-coach">
      {!reply && (
        <button className="lesson-link" disabled={busy} onClick={requestHelp}>
          <Sparkles size={16} /> {busy ? 'Đang hỏi AI…' : label}
        </button>
      )}
      {reply && (
        <div className="lesson-note" role="status">
          {reply}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}

function Review({ stage, due, minutes, speak, onDone, ask }: ActivityProps) {
  const [cards] = useState(() => (due.length ? due.slice(0, Math.max(1, minutes * 2)) : stage.phrases))
  const [rated, setRated] = useState<ReviewItem[]>([])
  const [revealed, setRevealed] = useState(false)
  const card = cards[rated.length]
  const ratings = [
    { label: 'Chưa nhớ', days: 1 },
    { label: 'Cần nghĩ', days: 3 },
    { label: 'Nhớ ngay', days: 7 },
  ]

  function rate(days: number) {
    const updated = [...rated, { ...card, days }]
    if (updated.length === cards.length) {
      onDone({ note: 'Đã ôn ' + updated.length + ' cụm từ', review: updated })
    } else {
      setRated(updated)
      setRevealed(false)
    }
  }

  return (
    <>
      <p>
        {due.length
          ? 'Nhớ lại cách nói bằng tiếng Anh rồi mở đáp án.'
          : 'Bắt đầu với những cụm từ của chủ đề hôm nay.'}
      </p>
      <div className="lesson-card">
        <small>
          {rated.length + 1} / {cards.length}
        </small>
        <h3>{card.vi}</h3>
        {revealed && (
          <button className="lesson-link" lang="en" onClick={() => speak(card.en)}>
            <Volume2 size={20} /> {card.en}
          </button>
        )}
      </div>
      {revealed ? (
        <>
          <p>Lần tới bạn muốn ôn cụm này sau bao lâu?</p>
          <div className="lesson-ratings">
            {ratings.map(({ label, days }) => (
              <button key={days} onClick={() => rate(days)}>
                {label}
                <small>{days} ngày</small>
              </button>
            ))}
          </div>
          <Coach
            ask={ask}
            label="Nhờ AI đặt câu ví dụ"
            prompt={
              'Give two natural English examples using “' +
              card.en +
              '” and translate them into Vietnamese.'
            }
          />
        </>
      ) : (
        <button className="lesson-primary" onClick={() => setRevealed(true)}>
          Xem đáp án <ArrowRight size={17} />
        </button>
      )}
    </>
  )
}

function Writing({ stage, draft, onDraft, onDone, minutes, level, ask, speak }: ActivityProps) {
  const text = draft.trim()
  const count = text ? text.split(/\s+/).length : 0
  const extension = minutes >= 7 ? ' Thêm một chi tiết từ trải nghiệm của bạn.' : ''
  const prompt = stage.prompt + extension
  return (
    <>
      <p>{prompt}</p>
      <textarea
        className="lesson-draft"
        aria-label="Bài viết tiếng Anh"
        lang="en"
        placeholder="Write your answer here…"
        rows={minutes >= 7 ? 6 : 4}
        value={draft}
        onChange={(event) => onDraft(event.currentTarget.value)}
        maxLength={4000}
      />
      <div className="lesson-row">
        <small>{count} từ</small>
        <small>Gợi ý {Math.max(1, Math.ceil(minutes / 3))} câu</small>
      </div>
      {text && (
        <Coach
          key={text}
          ask={ask}
          label="Nhờ AI góp ý"
          prompt={
            'Review this ' +
            level +
            ' English answer in Vietnamese. Explain at most two important mistakes, distinguish stylistic alternatives, and provide a natural rewrite. Task: ' +
            prompt +
            '\nAnswer: ' +
            text
          }
        />
      )}
      <details className="lesson-sample">
        <summary>Xem câu mẫu</summary>
        <p lang="en">{stage.sample}</p>
        <button className="lesson-link" onClick={() => speak(stage.sample)}>
          <Volume2 size={17} /> Nghe mẫu
        </button>
      </details>
      <button className="lesson-primary" disabled={!text} onClick={() => onDone({ note: text })}>
        <Check size={18} /> Lưu và hoàn thành
      </button>
    </>
  )
}

function shuffled<T>(items: T[]) {
  const copy = items.slice()
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const item = copy[i]
    copy[i] = copy[j]
    copy[j] = item
  }
  return copy
}

function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/[^a-z0-9']+/g, ' ')
    .trim()
}

type Exercise = { text: string; quiz: Quiz }

// Keep the built-in exercise intact if a generated response is incomplete.
function readExercise(reply: string): Exercise | null {
  try {
    const parsed = JSON.parse(reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1))
    const { text, quiz } = parsed
    if (typeof text !== 'string' || !text.trim() || text.length > 1500) return null
    if (!Array.isArray(quiz) || quiz.length !== 4 || new Set(quiz).size !== 4) return null
    if (quiz.some((line) => typeof line !== 'string' || !line.trim() || line.length > 240)) return null
    return { text: text.trim(), quiz: quiz as Quiz }
  } catch {
    return null
  }
}

// The small browser model writes a passage. Derive the key from its actual wording.
async function phraseExercise(props: ActivityProps, previous: string): Promise<Exercise | null> {
  const { topic, kind, stage, ask } = props
  const phrases = shuffled(stage.phrases.map(({ en }) => en))
  const cue = phrases.find((p) => !normalize(previous).includes(normalize(p))) || phrases[0]
  const reply = await ask(
    'Write two short sentences of natural English about ' +
      topic.title +
      '. Include the exact phrase "' +
      cue +
      '". Return only the sentences.',
  )
  const text = reply
    .trim()
    .replace(/^here (?:are|is) [^:]{1,140}:\s*/i, '')
    .replace(/(^|\s)[12][.)]\s+/g, '$1')
    .replace(/^["“]|["”]$/g, '')
    .trim()
  if (text.length < 18 || text.length > 1000 || normalize(previous) === normalize(text)) return null
  const source = ' ' + normalize(text) + ' '
  const occurs = (phrase: string) => source.includes(' ' + normalize(phrase) + ' ')
  const answer =
    phrases.find(occurs) ||
    text.match(/\b[A-Za-z]+(?:['’][A-Za-z]+)?(?: +[A-Za-z]+(?:['’][A-Za-z]+)?){2,4}\b/)?.[0]
  if (!answer || !occurs(answer)) return null
  const levels = ['Beginner', 'Intermediate', 'Advanced'] as const
  const alternatives = [
    ...new Set(levels.flatMap((l) => material(topic.id, l).phrases.map((p) => p.en))),
  ].filter((p) => !occurs(p))
  const [a, b] = shuffled(alternatives)
  if (!a || !b) return null
  const question =
    kind === 'listening' ? 'Which exact phrase did you hear?' : 'Which phrase appears in the passage?'
  return { text, quiz: [question, answer, a, b] }
}

function Comprehension(props: ActivityProps) {
  const { stage, kind, minutes, level, cancel, speak, ask, onDone } = props
  const listening = kind === 'listening'
  const [{ text, quiz }, setExercise] = useState<Exercise>({
    text: listening ? stage.audio : stage.passage,
    quiz: listening ? stage.listening : stage.reading,
  })
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const [started, setStarted] = useState(!listening)
  const [results, setResults] = useState<boolean[]>([])
  const [step, setStep] = useState(0)
  const sentences = text.split(/(?<=[.!?])\s+/).filter((line) => line.split(/\s+/).length > 2)
  const practice = sentences.slice(0, Math.floor(minutes / 4))
  const total = practice.length + 1
  const checked = results.length > step
  const score = results.filter(Boolean).length
  const last = step === total - 1

  async function newExercise() {
    cancel()
    setGenerating(true)
    setError('')
    async function cloudExercise() {
      const length = Math.min(6, 2 + Math.floor(minutes / 5))
      const response = await ask(
        [
          'Create a fresh, realistic ' +
            level +
            ' English ' +
            (listening ? 'voice message' : 'short reading') +
            ' for the same scenario.',
          'Use ' +
            length +
            ' short sentences with distinct information. Spell out numbers. Include one unambiguous comprehension question.',
          'Give the solution now in JSON only, exactly {"text":"English passage","quiz":["question","correct answer","wrong choice","wrong choice"]}.',
          'Change the details from the previous text: ' + text,
        ].join('\n'),
      )
      return readExercise(response)
    }
    try {
      const exercise = props.localOnly ? await phraseExercise(props, text) : await cloudExercise()
      if (!exercise) throw new Error('AI chưa tạo được đề hợp lệ. Bạn có thể tiếp tục bài hiện tại.')
      setExercise(exercise)
      setStarted(!listening)
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : 'Chưa tạo được đề. Bạn vẫn có thể học bài hiện tại.',
      )
    } finally {
      setGenerating(false)
    }
  }

  function grade(correct: boolean) {
    setResults((previous) => [...previous, correct])
  }

  function advance() {
    cancel()
    if (last) {
      onDone({ note: 'Đúng ' + score + '/' + total + ' câu', score: Math.round((score / total) * 100) })
    } else {
      setStep(step + 1)
    }
  }

  return (
    <>
      <div className="lesson-row">
        <small>
          Câu {step + 1} / {total}
        </small>
        {listening && (
          <button className="lesson-link" onClick={cancel}>
            <Square size={13} /> Dừng đọc
          </button>
        )}
      </div>
      {step === 0 && (
        <>
          {listening ? (
            <button
              className="lesson-audio"
              disabled={generating}
              onClick={() => {
                speak(text)
                setStarted(true)
              }}
            >
              <Headphones size={22} /> {started ? 'Nghe lại' : 'Nghe đoạn tiếng Anh'}
            </button>
          ) : (
            <p className="lesson-passage" lang="en">
              {text}
            </p>
          )}
          {listening && (
            <details
              key={text}
              className="lesson-sample"
              onToggle={(event) => {
                if (event.currentTarget.open) setStarted(true)
              }}
            >
              <summary>Xem lời thoại</summary>
              <p lang="en">{text}</p>
            </details>
          )}
          <Options
            key={JSON.stringify(quiz)}
            quiz={quiz}
            grade={grade}
            disabled={generating || !started}
          />
          {!checked && (
            <div className="lesson-coach">
              <button className="lesson-link" disabled={generating} onClick={newExercise}>
                <Sparkles size={16} />
                {generating ? 'Đang tạo đề…' : 'Nhờ AI tạo đề khác'}
              </button>
              {error && <p role="alert">{error}</p>}
            </div>
          )}
        </>
      )}
      {step > 0 && (
        <Rebuild
          key={step}
          sentence={practice[step - 1]}
          listening={listening}
          speak={speak}
          grade={grade}
        />
      )}
      {checked && (
        <>
          <div className="lesson-result" role="status">
            {results[step] ? (
              <>
                <CircleCheck size={18} /> Chính xác!
              </>
            ) : (
              <>
                <Lightbulb size={18} /> Xem lại đáp án phía trên.
              </>
            )}
            {last && (
              <strong>
                Đúng {score}/{total}
              </strong>
            )}
          </div>
          <Coach
            ask={ask}
            label="Nhờ AI giải thích"
            prompt={
              step === 0
                ? 'Explain the correct answer briefly in Vietnamese using evidence from the text. Text: ' +
                  text +
                  '\nQuestion: ' +
                  quiz[0] +
                  '\nAnswer: ' +
                  quiz[1]
                : 'Explain the following English sentence in Vietnamese including one useful expression: ' +
                  practice[step - 1]
            }
          />
          <button className="lesson-primary" onClick={advance}>
            {last ? 'Hoàn thành' : 'Câu tiếp theo'} <ArrowRight size={18} />
          </button>
        </>
      )}
    </>
  )
}

function Options({
  quiz,
  grade,
  disabled,
}: {
  quiz: Quiz
  grade: (correct: boolean) => void
  disabled: boolean
}) {
  const [options] = useState(() => shuffled(quiz.slice(1)))
  const [selected, setSelected] = useState('')
  return (
    <div className="lesson-options" lang="en" aria-disabled={disabled}>
      <h3>{quiz[0]}</h3>
      {options.map((option, index) => (
        <button
          key={option}
          disabled={disabled || !!selected}
          className={
            selected &&
            (option === quiz[1] ? 'lesson-correct' : selected === option ? 'lesson-wrong' : '')
          }
          onClick={() => {
            setSelected(option)
            grade(option === quiz[1])
          }}
        >
          <span>{'ABC'[index]}</span>
          {option}
          {selected && option === quiz[1] && <Check size={18} aria-label="Đáp án đúng" />}
        </button>
      ))}
    </div>
  )
}

function Rebuild({
  sentence,
  listening,
  speak,
  grade,
}: {
  sentence: string
  listening: boolean
  speak: Speak
  grade: (correct: boolean) => void
}) {
  const [answer, setAnswer] = useState('')
  const [tokens] = useState(() => shuffled(sentence.split(/\s+/)))
  const [order, setOrder] = useState<number[]>([])
  const [checked, setChecked] = useState(false)
  const response = listening ? answer : order.map((i) => tokens[i]).join(' ')

  function check() {
    setChecked(true)
    grade(normalize(response) === normalize(sentence))
  }

  return (
    <div className="lesson-rebuild">
      <h3>{listening ? 'Nghe và chép lại câu' : 'Ghép lại câu theo đoạn đã đọc'}</h3>
      {listening ? (
        <>
          <button className="lesson-link" onClick={() => speak(sentence)}>
            <Volume2 size={19} /> Nghe câu
          </button>
          <textarea
            className="lesson-draft"
            lang="en"
            rows={3}
            placeholder="Type what you hear…"
            aria-label="Chép lại câu"
            spellCheck={false}
            disabled={checked}
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
          />
        </>
      ) : (
        <>
          <div className="lesson-passage" lang="en">
            {response || '…'}
          </div>
          <div className="lesson-tokens">
            {tokens.map((word, index) => (
              <button
                key={index}
                lang="en"
                disabled={checked || order.includes(index)}
                onClick={() => setOrder([...order, index])}
              >
                {word}
              </button>
            ))}
          </div>
          {!checked && (
            <button
              className="lesson-link"
              disabled={!order.length}
              onClick={() => setOrder(order.slice(0, -1))}
            >
              <RotateCcw size={15} /> Bỏ từ cuối
            </button>
          )}
        </>
      )}
      {checked ? (
        <p className="lesson-note" lang="en">
          {sentence}
        </p>
      ) : (
        <button
          className="lesson-primary"
          disabled={!response.trim() || (!listening && order.length < tokens.length)}
          onClick={check}
        >
          Kiểm tra
        </button>
      )}
    </div>
  )
}
