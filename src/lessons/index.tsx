import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Bookmark,
  Check,
  CircleCheck,
  Clock3,
  Headphones,
  Lightbulb,
  LoaderCircle,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react'
import { material, type Level, type Phrase, type Quiz, type Stage, type Topic } from './curriculum'
import { useLessonAudio, type LessonPlayer } from './useLessonAudio'
import { cardKey } from '../data'
import { useBook } from '../store'
import './lessons.css'

export { topics, type Level, type Topic } from './curriculum'

type ReviewItem = Phrase & { days: number }
type LessonResult = { note: string; score?: number; review?: ReviewItem[] }

type LessonProps = {
  localOnly?: boolean
  topic: Topic
  level: Level
  kind: 'listening' | 'reading' | 'writing'
  minutes: number
  player: LessonPlayer
  voice?: 'heart' | 'device'
  speed: number
  ask: (prompt: string, signal?: AbortSignal) => Promise<string>
  onDone: (result: LessonResult) => void
  draft: string
  onDraft: (text: string) => void
}

type SessionProps = LessonProps & { stage: Stage }
type ActivityProps = SessionProps & { audio: ReturnType<typeof useLessonAudio> }

const activityNames = {
  listening: 'Nghe hiểu',
  reading: 'Đọc hiểu',
  writing: 'Luyện viết',
}

export function Lesson(props: LessonProps) {
  const { topic, kind, level } = props
  return <Session key={[topic.id, kind, level].join('-')} {...props} stage={material(topic.id, level)} />
}

export function ListenButton({
  label,
  active,
  playing,
  play,
  cancel,
  className,
  size = 18,
  showLabel = false,
}: {
  label: string
  active: boolean
  playing: boolean
  play: () => void
  cancel: () => void
  className?: string
  size?: number
  showLabel?: boolean
}) {
  const action = active ? (playing ? 'Dừng phát' : 'Đang chuẩn bị giọng đọc, bấm để hủy') : label
  return (
    <button className={className} aria-label={action} title={action} onClick={active ? cancel : play}>
      {!active ? (
        <Volume2 size={size} />
      ) : playing ? (
        <Square size={size} fill="currentColor" />
      ) : (
        <LoaderCircle className="review-loading" size={size} />
      )}
      {showLabel && action}
    </button>
  )
}

function Session(props: SessionProps) {
  const { topic, kind, level, minutes, stage, onDone } = props
  const { db } = useBook()
  const inNotebook = (phrase: Phrase) => Boolean(db[cardKey(phrase.en)]?.value)
  const [saved, setSaved] = useState<ReviewItem[]>([])
  const pending = saved.filter((phrase) => !inNotebook(phrase))
  const [glossary, setGlossary] = useState<'idle' | 'open' | 'closed'>('idle')
  const audio = useLessonAudio(props.player, props.voice, props.speed)
  const { preload } = props.player

  useEffect(() => {
    if (glossary === 'closed') return
    const phrases = stage.phrases.slice(0, 4).map((phrase) => phrase.en)
    if (kind === 'writing' && glossary === 'idle') phrases.push(stage.sample)
    return preload(phrases, glossary === 'open')
  }, [kind, stage, glossary, preload])

  function togglePhrase(phrase: Phrase) {
    setSaved((current) =>
      current.some((item) => item.en === phrase.en)
        ? current.filter((item) => item.en !== phrase.en)
        : [...current, { ...phrase, days: 1 }],
    )
  }

  const finish = (result: LessonResult) => onDone({ ...result, review: result.review ?? pending })
  // Once the learner requests new material, give that audio priority over hidden phrases.
  function ask(prompt: string, signal?: AbortSignal) {
    if (glossary === 'idle') setGlossary('closed')
    return props.ask(prompt, signal)
  }
  const activity = { ...props, audio, ask, onDone: finish }

  return (
    <div className="lesson-content">
      <div className="lesson-meta">
        {activityNames[kind]} <span>·</span> {level} <Clock3 size={14} /> {minutes} phút
      </div>
      <h2>{topic.title}</h2>
      {kind === 'writing' && <Writing {...activity} />}
      {(kind === 'reading' || kind === 'listening') && <Comprehension {...activity} />}
      <details
        className="lesson-glossary"
        onToggle={(event) => {
          const { open } = event.currentTarget
          setGlossary(open ? 'open' : 'closed')
          if (!open && stage.phrases.some(({ en }) => en === (audio.playing || audio.preparing)))
            audio.cancel()
        }}
      >
        <summary>Cụm từ hữu ích {pending.length > 0 && '· Đã chọn ' + pending.length}</summary>
        {stage.phrases.map((phrase) => (
          <div className="lesson-phrase" key={phrase.en}>
            <ListenButton
              label={'Nghe ' + phrase.en}
              active={audio.preparing === phrase.en || audio.playing === phrase.en}
              playing={audio.playing === phrase.en}
              play={() => audio.speak(phrase.en)}
              cancel={audio.cancel}
            />
            <div>
              <strong lang="en">{phrase.en}</strong>
              <span>{phrase.vi}</span>
            </div>
            <button
              disabled={inNotebook(phrase)}
              aria-label={(inNotebook(phrase) ? 'Đã có trong sổ tay: ' : 'Thêm vào ôn tập: ') + phrase.en}
              aria-pressed={inNotebook(phrase) || saved.some((item) => item.en === phrase.en)}
              onClick={() => togglePhrase(phrase)}
            >
              <Bookmark size={18} />
            </button>
          </div>
        ))}
        <small>
          {stage.phrases.some((phrase) => !inNotebook(phrase)) &&
            'Hoàn thành bài để đưa các cụm mới đã đánh dấu vào lượt ôn ngày mai. '}
          {stage.phrases.some(inNotebook) && 'Các cụm đã có trong sổ tay giữ nguyên lịch ôn.'}
        </small>
      </details>
    </div>
  )
}

// Leave the shared AI worker free for the next task when a learner edits a
// draft, changes cards or closes a lesson. Ignore results from a retired task.
function useLessonRequest() {
  const active = useRef<AbortController | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => () => active.current?.abort(), [])

  function cancel() {
    active.current?.abort()
    active.current = null
    setBusy(false)
  }

  async function request<T>(load: (signal: AbortSignal) => Promise<T>, apply: (value: T) => void) {
    if (active.current) return
    const controller = new AbortController()
    active.current = controller
    setBusy(true)
    setError('')
    try {
      const value = await load(controller.signal)
      if (!controller.signal.aborted) apply(value)
    } catch (reason) {
      if (!controller.signal.aborted) {
        setError(reason instanceof Error ? reason.message : 'Chưa kết nối được AI. Hãy thử lại sau.')
      }
    } finally {
      if (!controller.signal.aborted) {
        active.current = null
        setBusy(false)
      }
    }
  }
  return { busy, error, request, cancel }
}

export function Coach({
  ask,
  prompt,
  label,
  format,
}: {
  ask: LessonProps['ask']
  prompt: string
  label: string
  format?: (answer: string) => string
}) {
  const { busy, error, request, cancel } = useLessonRequest()
  const [reply, setReply] = useState('')

  function requestHelp() {
    void request(
      (signal) => ask(prompt, signal),
      (answer) => {
        if (!answer.trim()) throw new Error('AI chưa trả lời. Bạn có thể thử lại sau.')
        setReply(format ? format(answer) : answer)
      },
    )
  }

  return (
    <div className="lesson-coach">
      {!reply && (
        <button className="lesson-link" onClick={busy ? cancel : requestHelp}>
          {busy ? <Square size={14} /> : <Sparkles size={16} />}
          {busy ? 'Đang hỏi AI… Bấm để hủy' : label}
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

function Writing({ stage, draft, onDraft, onDone, minutes, level, ask, audio, player, localOnly }: ActivityProps) {
  const [sampleOpen, setSampleOpen] = useState(false)
  const { preload } = player
  useEffect(() => {
    if (sampleOpen) return preload([stage.sample], true)
  }, [stage.sample, sampleOpen, preload])
  const sampleActive = audio.preparing === stage.sample || audio.playing === stage.sample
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
          format={(answer) => answer.trim() === text
            ? 'AI chưa đề xuất thay đổi. Anh có thể mở câu mẫu để so sánh cách diễn đạt.'
            : answer}
          prompt={
            localOnly
              ? 'Check the English grammar. Keep the meaning and correct only errors. Return just the revised text.\nText: ' + text
              : 'Review this ' +
            level +
            ' English answer in Vietnamese. Explain at most two important mistakes, distinguish stylistic alternatives, and provide a natural rewrite. Task: ' +
            prompt +
            '\nAnswer: ' +
            text
          }
        />
      )}
      <details
        className="lesson-sample"
        onToggle={(event) => {
          setSampleOpen(event.currentTarget.open)
          if (!event.currentTarget.open && sampleActive) audio.cancel()
        }}
      >
        <summary>Xem câu mẫu</summary>
        <p lang="en">{stage.sample}</p>
        <ListenButton
          className="lesson-link"
          label="Nghe mẫu"
          showLabel
          size={17}
          active={sampleActive}
          playing={audio.playing === stage.sample}
          play={() => audio.speak(stage.sample)}
          cancel={audio.cancel}
        />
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
    .replace(/[‘’]/g, "'")
    .replace(/(?<!\p{L})'|'(?!\p{L})/gu, '')
    .replace(/[^\p{L}0-9']+/gu, ' ')
    .trim()
}

// Accept equivalent spellings in dictation without merging distinct words
// such as “we're” and “were” or changing the grading of the word-order task.
const numberWords = (
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen ' +
  'fifteen sixteen seventeen eighteen nineteen twenty'
).split(' ')

function dictationKey(text: string) {
  const expanded = text.replace(/\$(\d+)\b/g, (_, value) => value + (value === '1' ? ' dollar' : ' dollars'))
  return normalize(expanded)
    .replace(/\bwi fi\b/g, 'wifi')
    .replace(/\bi'm\b/g, 'i am')
    .replace(/'re\b/g, ' are')
    .replace(/'ve\b/g, ' have')
    .replace(/'ll\b/g, ' will')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/\b(?:can't|cannot)\b/g, 'can not')
    .replace(/n't\b/g, ' not')
    .replace(/\b[a-z]+\b/g, (word) => {
      const number = numberWords.indexOf(word)
      return number === -1 ? word : String(number)
    })
}

type Exercise = { text: string; quiz: Quiz }

// Keep the built-in exercise intact if a generated response is incomplete.
function readExercise(reply: string): Exercise | null {
  try {
    const parsed = JSON.parse(reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1))
    const { text, quiz } = parsed
    if (typeof text !== 'string' || !normalize(text) || text.length > 1500) return null
    if (!Array.isArray(quiz) || quiz.length !== 4) return null
    if (quiz.some((line) => typeof line !== 'string' || !normalize(line) || line.length > 240)) return null
    if (new Set(quiz.map(normalize)).size !== 4) return null
    return { text: text.trim(), quiz: quiz.map((line) => line.trim()) as Quiz }
  } catch {
    return null
  }
}

// The small browser model writes a passage. Derive the key from its actual wording.
async function phraseExercise(
  props: ActivityProps,
  previous: string,
  signal: AbortSignal,
): Promise<Exercise | null> {
  const { topic, kind, stage, ask } = props
  const phrases = shuffled(stage.phrases.map(({ en }) => en))
  const cue = phrases.find((p) => !normalize(previous).includes(normalize(p))) || phrases[0]
  const reply = await ask(
    'Write two short sentences of natural English about ' +
      topic.title +
      '. Include the exact phrase "' +
      cue +
      '". Return only the sentences.',
    signal,
  )
  const text = reply
    .trim()
    .replace(/^here (?:are|is) [^:]{1,140}:\s*/i, '')
    .replace(/(^|\s)[12][.)]\s+/g, '$1')
    .replace(/^["“]|["”]$/g, '')
    .trim()
  if (text.length < 18 || text.length > 1000) return null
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
  const { stage, kind, minutes, level, audio, ask, onDone } = props
  const { cancel } = audio
  const listening = kind === 'listening'
  const [{ text, quiz }, setExercise] = useState<Exercise>({
    text: listening ? stage.audio : stage.passage,
    quiz: listening ? stage.listening : stage.reading,
  })
  const { busy: generating, error, request, cancel: stopGenerating } = useLessonRequest()
  const [started, setStarted] = useState(!listening)
  const [results, setResults] = useState<boolean[]>([])
  const [step, setStep] = useState(0)
  const sentences = text.split(/(?<=[.!?])\s+/).filter((line) => line.split(/\s+/).length > 2)
  const practice = sentences.slice(0, Math.floor(minutes / 4))
  const total = practice.length + 1
  const checked = results.length > step
  const score = results.filter(Boolean).length
  const last = step === total - 1
  const target = step === 0 ? text : practice[step - 1]
  const waiting = audio.preparing === target
  const playing = audio.playing === target
  const { prepare } = audio
  useEffect(() => {
    if (listening && !generating) return prepare(target)
  }, [listening, prepare, target, generating])

  useEffect(() => {
    if (listening && step === 0 && playing) setStarted(true)
  }, [listening, step, playing])

  function newExercise() {
    cancel()
    async function cloudExercise(signal: AbortSignal) {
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
        signal,
      )
      return readExercise(response)
    }
    void request(
      (signal) => (props.localOnly ? phraseExercise(props, text, signal) : cloudExercise(signal)),
      (exercise) => {
        if (!exercise || normalize(exercise.text) === normalize(text))
          throw new Error('AI chưa tạo được đề mới hợp lệ. Bạn có thể tiếp tục bài hiện tại.')
        setExercise(exercise)
        setStarted(!listening)
      },
    )
  }

  function grade(correct: boolean) {
    setResults((previous) => (previous.length === step ? [...previous, correct] : previous))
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
          <button className="lesson-link" disabled={!audio.busy} onClick={cancel}>
            <Square size={13} /> Dừng đọc
          </button>
        )}
      </div>
      {step === 0 && (
        <>
          {listening ? (
            <button
              className="lesson-audio"
              disabled={generating || waiting || playing}
              aria-live="polite"
              onClick={() => audio.speak(text)}
            >
              <Headphones size={22} />
              {waiting ? 'Đang chuẩn bị…' : playing ? 'Đang phát' : started ? 'Nghe lại' : 'Nghe đoạn tiếng Anh'}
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
              <button className="lesson-link" onClick={generating ? stopGenerating : newExercise}>
                {generating ? <Square size={14} /> : <Sparkles size={16} />}
                {generating ? 'Đang tạo đề… Bấm để hủy' : 'Nhờ AI tạo đề khác'}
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
          audio={audio}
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
            format={(reply) => {
              if (!props.localOnly || step !== 0) return reply
              // Small models sometimes only repeat the answer. Show the actual
              // evidence from this exercise whenever it can be matched exactly.
              const evidence = sentences.find((s) =>
                (' ' + normalize(s) + ' ').includes(' ' + normalize(quiz[1]) + ' '),
              )
              if (!evidence) return reply
              const note = 'Câu trong bài\n“' + evidence + '”'
              const explanation = reply.replace(/^answer:\s*/i, '').trim()
              return normalize(evidence).includes(normalize(explanation))
                ? note
                : note + '\n\n' + reply
            }}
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
  audio,
  grade,
}: {
  sentence: string
  listening: boolean
  audio: ActivityProps['audio']
  grade: (correct: boolean) => void
}) {
  const [answer, setAnswer] = useState('')
  const [tokens] = useState(() => shuffled(sentence.split(/\s+/)))
  const [order, setOrder] = useState<number[]>([])
  const [checked, setChecked] = useState(false)
  const response = listening ? answer : order.map((i) => tokens[i]).join(' ')
  const normalizedAnswer = listening ? dictationKey : normalize

  function check() {
    if (checked) return
    setChecked(true)
    grade(normalizedAnswer(response) === normalizedAnswer(sentence))
  }

  return (
    <div className="lesson-rebuild">
      <h3>{listening ? 'Nghe và chép lại câu' : 'Ghép lại câu theo đoạn đã đọc'}</h3>
      {listening ? (
        <>
          <button
            className="lesson-link"
            disabled={audio.preparing === sentence || audio.playing === sentence}
            aria-live="polite"
            onClick={() => audio.speak(sentence)}
          >
            <Volume2 size={19} />
            {audio.preparing === sentence ? 'Đang chuẩn bị…' : audio.playing === sentence ? 'Đang phát' : 'Nghe câu'}
          </button>
          <textarea
            className="lesson-draft"
            lang="en"
            rows={3}
            placeholder="Type what you hear…"
            aria-label="Chép lại câu"
            spellCheck={false}
            maxLength={2000}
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
          disabled={!normalize(response) || (!listening && order.length < tokens.length)}
          onClick={check}
        >
          Kiểm tra
        </button>
      )}
    </div>
  )
}
