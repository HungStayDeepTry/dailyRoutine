import { useEffect, useRef, useState } from 'react'
import {
  AudioLines,
  Bookmark,
  Check,
  CircleStop,
  FileText,
  Headphones,
  Keyboard,
  Mic,
  MicOff,
  Pencil,
  PhoneOff,
  Play,
  RotateCcw,
  Send,
  Settings2,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { Modal, Orb } from './App'
import { askAI, getBook, prepareAI, put, releaseEngine, useBook } from './store'
import { topics, material } from './lessons/curriculum'
import {
  modes,
  durationText,
  cardKey,
  dateKey,
  type Conversation,
  type Message,
  type Profile,
} from './data'
import { assessPronunciation, prepareVoice, useVoice } from './voice'
import { prepareTurn } from './local'
import { Attachment, type DocumentPart } from './Attachment'
import './talk.css'

export type TalkSetup = { topic: string; mode: string; routine?: boolean; previous?: Conversation }
type Props = {
  profile: Profile
  initial: TalkSetup
  memory: string
  day: string
  settings: () => void
  onReset: () => void
  onEnd: (completed: boolean, note: string) => void
}
const prompts = [
  'Chat casually, like a friend on a call.',
  'Play the other person in a realistic roleplay. Start in character and introduce an unexpected constraint.',
  'Give one quick real-life situation at a time. Wait for my spontaneous reply.',
  'Model one short English phrase, then wait for me to repeat it. Give another when I am ready.',
  'Give one short phrase at a time for pronunciation practice.',
  'Take the opposite side in a friendly debate. Keep arguments brief.',
  'Be the interviewer. Ask one realistic interview question at a time, including follow-ups.',
]
const starter = [
  'What was the best part of your day?',
  'Hi there! What can I get for you today?',
  'Your train has been cancelled. What would you ask at the ticket counter?',
  'Could you give me a little more time?',
  "I'd like a small coffee, please.",
  'Should everyone have a four-day work week? Why?',
  'Could you tell me about a challenge you faced at work?',
]
const nextQuestions = [
  'Could you tell me a little more about that?',
  'What other options would you consider?',
  'How would you explain that to a friend?',
  'What question would you ask me next?',
  'Can you sum up your point in one sentence?',
]
const errors =
  /correct (?:me|my|the)|review (?:our|my)|any mistakes|sửa (?:câu|giúp|lỗi|cho)|góp ý|nói .*tự nhiên|say .*more naturally|check my (?:english|grammar)/i

// Start on a natural phrase, then stream whole sentences for steadier prosody.
// Require whitespace so split tokens and decimal points never end a sentence.
function nextPhrase(text: string, first: boolean) {
  const breaks = first
    ? /[.!?,;:]+[”"')]*(?=\s)|\s+(?=(?:and|but|or|because|so|while|before|after|when|if|instead|then|to|with|for|in|at|on|from|around|near|by|\d+\.)\s)/gi
    : /[.!?]+[”"')]*(?=\s)/g
  for (const match of text.matchAll(breaks)) {
    const phrase = text.slice(0, match.index + match[0].length)
    if (!/\p{L}/u.test(phrase) || /(?:\b(?:Mr|Mrs|Ms|Dr|Prof|St|vs|etc)|\b[A-Za-z])\.$/i.test(phrase))
      continue
    if (/[.!?]/.test(match[0])) return phrase
    const words = phrase.trim().split(/\s+/).length
    if (/^to\s/i.test(text.slice(phrase.length)) && words < 7) continue
    if (words >= 4 || (words >= 3 && /[,;:]/.test(match[0]))) return phrase
  }
  return ''
}

function spokenText(message: Message) {
  // A feedback bubble can include the learner's original quoted mistake.
  return message.role === 'assistant' && message.feedback
    ? message.content.split('”\n\n').at(-1)!
    : message.content
}

function feedbackTarget(history: Message[], request: string) {
  const previous = history.filter((m) => m.role === 'user' && !m.feedback).map((m) => m.content)
  if (/conversation|hội thoại|cuộc trò chuyện/i.test(request)) return previous.slice(-20).join('\n')
  return previous.at(-1)
}

function startConversation(setup: TalkSetup, day: string): Conversation {
  return {
    id: crypto.randomUUID(),
    date: day,
    topic: setup.topic,
    mode: setup.mode,
    messages: setup.previous?.messages ?? [],
  }
}

export function Talk({ profile, initial, memory, day, onEnd, settings, onReset }: Props) {
  const { status, db, local } = useBook()
  const [practiceOnly, setPracticeOnly] = useState(false)
  const [retryLast, setRetryLast] = useState(false)
  const preparing = !status.ready && local.loading
  const [session, setSession] = useState(() => startConversation(initial, day))
  const [options, showOptions] = useState(false)
  const [showText, setShowText] = useState(false)
  const [voiceLoading, setVoiceLoading] = useState(false)
  const [speakOn, setSpeakOn] = useState(true)
  const speakerEnabled = useRef(true)
  const autoRead = useRef(false)
  const keyboardOpen = useRef(showText)
  keyboardOpen.current = showText
  const lastSpeech = useRef<{ answer: string; parts: string[] } | null>(null)
  const [text, setText] = useState('')
  const [partial, setPartial] = useState('')
  const [loading, setLoading] = useState(false)
  const [warning, setWarning] = useState('')
  const [file, attach] = useState<DocumentPart | null>(null)
  const [document, keepDocument] = useState<DocumentPart | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [phrase, practice] = useState<string | null>(null)
  const [analysis, setAnalysis] = useState('')
  const [assessing, setAssessing] = useState(false)
  const reference = useRef<{ phrase: string; phones: string } | null>(null)
  const [saving, setSaving] = useState<string | null>(null)
  const [meaning, setMeaning] = useState('')
  const [ending, setEnding] = useState(false)
  const controller = useRef<AbortController | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const ended = useRef(0)
  const initialLength = useRef(session.messages.length)
  const started = useRef(0)
  const latest = useRef(session)
  latest.current = session
  const index = Math.max(0, modes.indexOf(session.mode))
  const isPractice = index === 3 || index === 4
  const match = topics.find((t) => t.title === session.topic)
  const example = match ? material(match.id, profile.level).audio : starter[index]
  const intro = match && index === 1 && match.id !== 'coffee' ? example : starter[index]
  const voice = useVoice({
    ...profile,
    privateAudio: true,
    online: status.ready,
    onText: (s, seconds) => void submit(s, seconds),
    onInterrupt: stopAnswer,
  })
  const startedChat = session.messages.length > initialLength.current
  const hasAnswer = session.messages
    .slice(initialLength.current)
    .some((m) => m.role === 'user' && !m.feedback)
  const key = 'chat/' + session.id
  const topic = prompts[index] + ' ' + session.topic

  useEffect(() => {
    if (status.ready || !local.ready || practiceOnly || loading || ending || document || file) return
    // While the learner listens, process the four known messages of the next
    // five-message window. The actual question is always handled on submit.
    const timer = window.setTimeout(() => {
      prepareTurn({
        mode: 'talk', topic, level: profile.level, memory,
        messages: session.messages.slice(-4),
      })
    }, session.messages.length ? 450 : 0)
    return () => window.clearTimeout(timer)
  }, [status.ready, local.ready, practiceOnly, loading, ending, document, file, topic, profile.level, memory, session])

  useEffect(() => () => prepareTurn(null), [])

  const completed = useRef(false)
  const sample = phrase ?? (practiceOnly && !session.messages.length && speakOn ? intro : '')
  const canPreload = !voice.active && !voice.recordingSample && !loading && !assessing && !ending
  useEffect(() => {
    if (!sample.trim() || sample.length > 220 || !canPreload || profile.voice === 'device') return
    // Let edits settle before warming a pronunciation model in the session's RAM.
    let cancel: (() => void) | undefined
    const timer = window.setTimeout(() => {
      cancel = voice.preload([sample], true)
    }, 180)
    return () => {
      window.clearTimeout(timer)
      cancel?.()
    }
  }, [sample, canPreload, profile.voice, voice.preload])

  useEffect(() => {
    let active = true
    const natural = profile.voice !== 'device'
    setVoiceLoading(natural)
    if (natural) {
      // Playback retries on demand and switches to a system voice if loading fails.
      void prepareVoice()
        .catch(() => {})
        .finally(() => {
          if (active) setVoiceLoading(false)
        })
    }
    return () => {
      active = false
    }
  }, [profile.voice])
  function warmUp() {
    setPracticeOnly(false)
    setWarning('')
    // A failed warmup is shown by the shared status below. Sending a turn also retries it.
    void prepareAI().catch(() => {})
  }
  useEffect(() => {
    warmUp()
    const id = window.setInterval(() => {
      if (started.current) setElapsed(Math.floor((Date.now() - started.current) / 1000))
    }, 1000)
    function saveTime() {
      const chat = latest.current
      if (!completed.current && started.current && chat.messages.length > initialLength.current) {
        put({ ['time/' + chat.id]: Math.round((Date.now() - started.current) / 1000) })
      }
    }
    window.addEventListener('pagehide', saveTime)
    return () => {
      window.removeEventListener('pagehide', saveTime)
      window.clearInterval(id)
      controller.current?.abort()
      saveTime()
    }
  }, [])
  useEffect(() => {
    if (!voice.speaking) ended.current = performance.now()
  }, [voice.speaking])
  useEffect(() => {
    const box = listRef.current
    if (box) box.scrollTop = box.scrollHeight
  }, [session, partial, warning, loading, showText])

  function stopAnswer() {
    autoRead.current = false
    controller.current?.abort()
    controller.current = null
    setPartial('')
    setLoading(false)
    voice.cancel()
  }
  function save(chat: Conversation) {
    latest.current = chat
    setSession(chat)
    put({ ['chat/' + chat.id]: chat })
  }
  async function submit(
    input: string,
    seconds?: number,
    requested = false,
    opening = false,
    retry = false,
  ) {
    const clean = input.trim()
    if (!clean || ending) return
    if (speakerEnabled.current) voice.unlock()
    if (/check my pronunciation|sửa phát âm|kiểm tra phát âm/i.test(clean)) {
      openPractice([...session.messages].reverse().find((m) => m.role === 'user')?.content || starter[4])
      setText('')
      return
    }
    const feedback = requested || errors.test(clean)
    if (practiceOnly && (feedback || file)) {
      setWarning('Hãy thử lại AI để sửa câu hoặc dùng tài liệu.')
      return
    }
    if (!status.ready && (file || document)?.image) {
      setWarning('Chọn Đọc chữ hoặc Mô tả ảnh trước khi gửi.')
      return
    }
    setRetryLast(false)
    if (!started.current) started.current = Date.now()
    stopAnswer()
    const abort = new AbortController()
    controller.current = abort
    const doc = file || document
    if (file) {
      keepDocument(file)
      attach(null)
    }
    const history = retry ? latest.current.messages.slice(0, -1) : latest.current.messages
    const target = feedback ? feedbackTarget(history, clean) : undefined
    const message: Message = {
      role: 'user',
      content: clean,
      spoken: seconds,
      file: file?.name,
      feedback,
    }
    if (seconds && ended.current && session.messages.length)
      message.reaction = Math.max(0, performance.now() - ended.current - seconds * 1000)
    const all = retry ? latest.current.messages : [...history, message]
    const base: Conversation = {
      ...latest.current,
      demo: practiceOnly,
      messages: opening ? latest.current.messages : all,
    }
    if (!opening) save(base)
    if (!seconds && !retry) setText('')
    setWarning('')
    setLoading(true)
    autoRead.current = speakerEnabled.current
    const parts: string[] = []
    let spokenThrough = 0
    const update = (value: string) => {
      if (abort.signal.aborted) return
      if (keyboardOpen.current) setPartial(value)
      // Keep corrections, pronunciation models and readings intact.
      if (feedback || isPractice || doc || !autoRead.current) return
      const stream = value.trimStart()
      while (spokenThrough < stream.length) {
        const phrase = nextPhrase(stream.slice(spokenThrough), !spokenThrough && profile.voice !== 'device')
        if (!phrase) break
        spokenThrough += phrase.length
        // A comma keeps the voice in mid-sentence at a conjunction.
        const part = phrase.trim() + (/\s$/.test(phrase) ? ',' : '')
        parts.push(part)
        voice.speak(part)
      }
    }
    try {
      let answer: string
      if (!practiceOnly) {
        const selection: Message[] = target
          ? [
              {
                role: 'user',
                content:
                  'Check only the following English from the learner. ' +
                  clean +
                  '\nLearner text: ' +
                  target.slice(-12000),
              },
            ]
          // A live turn uses at most 10 messages in the cloud and 5 on the device.
          : all.slice(feedback ? -80 : -10)
        answer = await askAI(
          {
            mode: feedback ? 'feedback' : 'talk',
            level: profile.level,
            topic: feedback ? session.topic : topic,
            memory: feedback ? '' : memory,
            messages: selection,
            context: doc?.context,
            image: doc?.image,
          },
          abort.signal,
          update,
        )
      } else {
        const turn = base.messages.filter((m) => m.role === 'user').length
        answer = opening
          ? intro
          : nextQuestions[(turn - 1 + nextQuestions.length) % nextQuestions.length]
        if (!opening && isPractice)
          answer = material(topics[turn % topics.length].id, profile.level).phrases[0].en
      }
      if (abort.signal.aborted) return
      const remaining = answer.slice(spokenThrough).trim()
      if (autoRead.current) {
        if (remaining) {
          parts.push(remaining)
          voice.speak(remaining)
        }
        lastSpeech.current = { answer, parts }
      }
      if (target) answer = '“' + target + '”\n\n' + answer
      save({ ...base, messages: [...base.messages, { role: 'assistant', content: answer, feedback }] })
    } catch (error) {
      if (!abort.signal.aborted) {
        if (spokenThrough && autoRead.current) voice.cancel()
        setWarning((error as Error).message)
        setRetryLast(!opening)
      }
    } finally {
      if (controller.current === abort) {
        setPartial('')
        setLoading(false)
        controller.current = null
      }
    }
  }

  function openPractice(target: string) {
    stopAnswer()
    voice.stop()
    setAnalysis('')
    practice(target.trim().split(/\s+/).slice(0, 12).join(' '))
  }
  async function analyze() {
    if (!phrase || !voice.lastRecording) return
    setAssessing(true)
    try {
      setAnalysis(await assessPronunciation(phrase, voice.lastRecording, reference))
    } catch (e) {
      setAnalysis((e as Error).message)
    } finally {
      setAssessing(false)
    }
  }
  async function finish() {
    if (ending) return
    completed.current = true
    setEnding(true)
    voice.stop()
    stopAnswer()
    const chat = latest.current
    if (startedChat && hasAnswer) {
      const summary = (chat.topic || chat.mode) + ' · ' + chat.messages.length + ' tin nhắn'
      if (!initial.routine) put({ ['time/' + chat.id]: elapsed })
      if ((status.ready || local.ready) && !chat.demo) {
        void askAI({
          messages: chat.messages.slice(-60),
          mode: 'summary',
          topic: chat.topic || chat.mode,
          level: profile.level,
          memory: '',
        })
          .then((result) => {
            const previous = getBook()[key]?.value as Conversation | undefined
            if (previous && previous.messages.length === chat.messages.length)
              put({ [key]: { ...previous, summary: result } })
          })
          .catch(() => {})
      }
      onEnd(!!initial.routine, summary)
    } else onEnd(false, '')
  }
  function reset(mode: string, topic: string) {
    stopAnswer()
    voice.stop()
    if (startedChat && hasAnswer) put({ ['time/' + session.id]: elapsed })
    lastSpeech.current = null
    setSession(startConversation({ topic, mode }, day))
    initialLength.current = 0
    started.current = 0
    setElapsed(0)
    setText('')
    keepDocument(null)
    attach(null)
    setWarning('')
    setRetryLast(false)
    showOptions(false)
    onReset()
  }
  function silenceReply() {
    autoRead.current = false
    voice.cancel()
  }
  function listen(s: string) {
    silenceReply()
    const last = lastSpeech.current
    if (last?.answer === s) last.parts.forEach(voice.speak)
    else voice.speak(s)
  }
  function toggleMic() {
    if (voice.active) {
      voice.stop()
      stopAnswer()
      return
    }
    setShowText(false)
    if (!started.current) started.current = Date.now()
    void voice.start()
  }
  function toggleKeyboard() {
    if (!showText && voice.active) {
      autoRead.current = false
      voice.stop()
    }
    setShowText(!showText)
  }
  function openWithAI() {
    const prompt =
      index === 0 && !session.topic
        ? 'Ask me one short, casual question about my day. Say only the question.'
        : 'Start our conversation with one short line in character. Say only your line.'
    void submit(prompt, undefined, false, true)
  }
  const lastAnswer = session.messages.findLast((m) => m.role === 'assistant')
  const talking = voice.speaking || loading
  const callStatus = voice.speaking
    ? voice.status
    : loading
      ? preparing
        ? 'Đang chuẩn bị AI'
        : 'Đang suy nghĩ…'
      : voice.active
        ? voice.status
        : started.current
          ? 'Mic đang tắt'
          : 'Bật mic và nói bằng tiếng Anh'
  const retry = () => {
    const last = session.messages.at(-1)
    if (last?.role === 'user') void submit(last.content, last.spoken, last.feedback, false, true)
  }
  return (
    <section className={'talk-shell ' + (showText ? 'with-text' : 'voice-only')} aria-label="Trò chuyện">
      <div className="talk-top">
        <div className="row talk-header">
          <button className="pill" onClick={() => showOptions(true)}>
            {session.mode}
            <Pencil size={14} />
          </button>
          <span>{durationText(elapsed)}</span>
          <button className="icon" onClick={settings} aria-label="Cài đặt giọng nói">
            <Settings2 size={21} />
          </button>
        </div>
        <div className={'call-stage' + (voice.playing ? ' responding' : '')}>
          <Orb live={voice.active || voice.speaking || loading} />
          <h2>{session.topic || (practiceOnly ? 'Luyện theo mẫu' : 'Trò chuyện với AI')}</h2>
          <p role="status" className="call-status">
            {voice.active && !talking && <span aria-hidden="true" />}
            {callStatus}
          </p>
          {!showText && (
            <div className="call-actions">
              {talking ? (
                <button className="pill" onClick={stopAnswer}>
                  <CircleStop size={16} /> Ngắt lời
                </button>
              ) : !speakOn ? (
                <span>Loa đang tắt</span>
              ) : lastAnswer ? (
                <button className="pill" onClick={() => listen(spokenText(lastAnswer))}>
                  <RotateCcw size={15} /> Nghe lại
                </button>
              ) : (
                <button className="pill" onClick={openWithAI}>
                  <Play size={15} /> {practiceOnly ? 'Nghe câu gợi ý' : 'Để AI mở lời'}
                </button>
              )}
            </div>
          )}
        </div>
        <div className="talk-controls">
          <button
            className="round"
            title={speakOn ? 'Tắt loa' : 'Bật loa'}
            aria-label={speakOn ? 'Tắt loa' : 'Bật loa'}
            onClick={() => {
              if (!speakOn) voice.unlock()
              silenceReply()
              speakerEnabled.current = !speakOn
              setSpeakOn(!speakOn)
            }}
          >
            {speakOn ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            className={'primary mic-control' + (voice.active ? ' listening' : '')}
            aria-pressed={voice.active}
            onClick={toggleMic}
          >
            {voice.active ? <MicOff size={19} /> : <Mic size={19} />}
            {voice.active ? 'Tắt mic' : 'Bật mic'}
          </button>
          <button className="round hangup" aria-label="Kết thúc" title="Kết thúc" onClick={finish}>
            <PhoneOff size={19} />
          </button>
        </div>
        <div className="call-links">
          <button className="text-link" aria-expanded={showText} onClick={toggleKeyboard}>
            {showText ? <Headphones size={16} /> : <Keyboard size={17} />}
            {showText ? 'Chỉ nghe nói' : 'Bàn phím'}
          </button>
          {!showText && (
            <button
              className="text-link"
              onClick={() =>
                openPractice(isPractice ? starter[index] : lastAnswer?.content || starter[4])
              }
            >
              <AudioLines size={16} /> Phát âm
            </button>
          )}
        </div>
        {voice.error && (
          <p className="warning" role="alert">
            {voice.error}
          </p>
        )}
      </div>
      <div className="call-updates">
        {!showText && warning && warning !== local.error && (
          <p className="warning" role="alert">
            {warning}
          </p>
        )}
        {!showText && retryLast && !loading && !file && (
          <button className="text-link" onClick={retry}>
            Thử lại câu vừa nói
          </button>
        )}
        {voiceLoading && !preparing && <small>Đang chuẩn bị giọng Heart · Lần đầu khoảng 95 MB</small>}
        {preparing && (
          <div className="model-note">
            <span>{local.label}</span>
            <button onClick={releaseEngine}>Hủy tải</button>
          </div>
        )}
        {!status.ready && (local.error || practiceOnly) && (
          <div className="model-note warning">
            <span>{practiceOnly ? 'Đang luyện theo mẫu' : local.error}</span>
            <button onClick={warmUp}>Thử lại AI</button>
            {!practiceOnly && (
              <button
                onClick={() => {
                  setPracticeOnly(true)
                  setWarning('')
                }}
              >
                Luyện theo mẫu
              </button>
            )}
          </div>
        )}
        {status.ready && status.used / status.limit >= 0.7 && (
          <small>
            Đã dùng khoảng {Math.round((100 * status.used) / status.limit)}% hạn mức AI. Đang tiết kiệm
            ngữ cảnh.
          </small>
        )}
      </div>
      {showText && (
        <div className="chat-box">
          <div className="row chat-label">
            <h3>Hội thoại</h3>
            <div className="chat-tools">
              <button
                className="text-link"
                onClick={() =>
                  openPractice(
                    isPractice ? starter[index] : session.messages.at(-1)?.content || starter[4],
                  )
                }
              >
                <AudioLines size={16} />
                Phát âm
              </button>
              {startedChat && hasAnswer && (
                <button onClick={finish} className="text-link">
                  <Check size={16} />
                  {initial.routine ? 'Xong bài nói' : 'Kết thúc'}
                </button>
              )}
            </div>
          </div>
          <div className="messages" ref={listRef}>
            {!session.messages.length && !loading && (
              <div className="start-talk">
                <p>{match?.goal || 'Anh có thể bật mic để nói, gõ tin nhắn hoặc gửi tài liệu.'}</p>
                <button className="pill" onClick={openWithAI}>
                  <Play size={15} />
                  {practiceOnly ? 'Nghe câu gợi ý' : 'Để AI mở lời'}
                </button>
                {isPractice && (
                  <button className="pill" onClick={() => openPractice(intro)}>
                    Thu âm và luyện lại
                  </button>
                )}
              </div>
            )}
            {session.messages.map((m, i) => (
              <div className={'entry ' + m.role} key={session.id + i}>
                <div className={'bubble ' + m.role}>
                  {m.file && (
                    <small>
                      <FileText size={15} />
                      {m.file}
                    </small>
                  )}
                  {m.feedback && m.role === 'assistant' && <b>Nhận xét theo yêu cầu</b>}
                  {m.content}
                </div>
                <div className="message-actions">
                  <button title="Nghe mẫu" aria-label="Nghe mẫu" onClick={() => listen(spokenText(m))}>
                    <Volume2 size={15} />
                  </button>
                  <button title="Nói lại" aria-label="Nói lại" onClick={() => openPractice(m.content)}>
                    <Mic size={15} />
                  </button>
                  <button
                    title="Lưu vào sổ tay"
                    aria-label="Lưu vào sổ tay"
                    onClick={() => {
                      setMeaning('')
                      setSaving(m.content)
                    }}
                  >
                    {db[cardKey(m.content)]?.value ? <Check size={15} /> : <Bookmark size={15} />}
                  </button>
                </div>
              </div>
            ))}
            {loading && (
              <div className="bubble assistant" aria-live="polite">
                {partial || (preparing ? 'AI sẽ trả lời khi tải xong.' : '…')}
              </div>
            )}
            {warning && warning !== local.error && <p className="warning">{warning}</p>}
            {retryLast && !loading && !file && (
              <button className="text-link" onClick={retry}>
                Thử lại câu vừa gửi
              </button>
            )}
          </div>
          {hasAnswer && !practiceOnly && !loading && (
            <button
              className="correct text-link"
              onClick={() => submit('Please correct my last sentence.', undefined, true)}
            >
              <Sparkles size={14} />
              Sửa câu vừa nói
            </button>
          )}
          {(file || document) && (
            <div className="document">
              <FileText size={16} />
              {(file || document)?.name}
              <button
                aria-label="Gỡ tài liệu"
                onClick={() => {
                  attach(null)
                  keepDocument(null)
                }}
              >
                <X size={15} />
              </button>
            </div>
          )}
          <form
            className="composer"
            onSubmit={(e) => {
              e.preventDefault()
              if (loading) stopAnswer()
              else void submit(text || (file ? 'Please read this aloud.' : ''))
            }}
          >
            <Attachment
              localOnly={!status.ready}
              value={file}
              onChange={attach}
              speak={listen}
              preload={voice.preload}
              cancel={silenceReply}
            />
            <textarea
              aria-label="Tin nhắn"
              maxLength={16000}
              rows={1}
              placeholder="Nhập tin nhắn hoặc nhờ sửa câu…"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  e.currentTarget.form?.requestSubmit()
                }
              }}
            />
            <button
              className="send"
              aria-label={loading ? 'Dừng phản hồi' : 'Gửi'}
              disabled={!text.trim() && !file && !loading}
            >
              {loading ? <CircleStop size={19} /> : <Send size={17} />}
            </button>
          </form>
        </div>
      )}
      {options && (
        <Modal title="Chế độ nói" close={() => showOptions(false)}>
          <h2>Cuộc trò chuyện mới</h2>
          <form
            className="preferences"
            onSubmit={(e) => {
              e.preventDefault()
              const form = new FormData(e.currentTarget)
              reset(String(form.get('mode')), String(form.get('topic')).trim())
            }}
          >
            <label>
              Chế độ
              <select name="mode" defaultValue={session.mode}>
                {modes.map((mode) => (
                  <option key={mode}>{mode}</option>
                ))}
              </select>
            </label>
            <label>
              Chủ đề
              <input
                list="topic-options"
                name="topic"
                maxLength={150}
                placeholder="Tự do hoặc nhập chủ đề"
                defaultValue={session.topic}
                readOnly={initial.routine}
              />
            </label>
            <datalist id="topic-options">
              {topics.map((t) => (
                <option key={t.id} value={t.title} />
              ))}
            </datalist>
            <button className="primary">Bắt đầu lượt mới</button>
          </form>
        </Modal>
      )}
      {phrase !== null && (
        <Modal
          title="Luyện phát âm"
          close={() => {
            voice.stop()
            practice(null)
          }}
        >
          <h2>Luyện phát âm</h2>
          <div className="preferences">
            <label>
              Câu tiếng Anh · tối đa 12 từ
              <textarea
                rows={2}
                value={phrase}
                onChange={(e) => {
                  practice(e.target.value)
                  setAnalysis('')
                }}
              />
            </label>
            <div className="line">
              <button className="pill" onClick={() => listen(phrase)}>
                <Volume2 size={17} />
                Nghe mẫu
              </button>
              <button
                className="primary"
                disabled={assessing || voice.recordingSample || !phrase.trim()}
                onClick={async () => {
                  setAnalysis('')
                  try {
                    await voice.recordSample()
                  } catch (e) {
                    setAnalysis((e as Error).message)
                  }
                }}
              >
                <Mic size={16} />
                {voice.recordingSample ? 'Đang thu…' : 'Thu 5 giây'}
              </button>
            </div>
            {voice.lastRecording && (
              <>
                <audio controls src={voice.lastRecording} />
                <small>
                  Phân tích trên thiết bị. Lần đầu cần tải mô hình âm vị khoảng 175 MB và giọng Kokoro.
                </small>
                <button className="pill" disabled={assessing || voice.recordingSample} onClick={analyze}>
                  {assessing ? 'Đang phân tích…' : 'So sánh với giọng mẫu'}
                </button>
              </>
            )}
            {analysis && <p className="soft pre">{analysis}</p>}
          </div>
        </Modal>
      )}
      {saving !== null && (
        <Modal title="Lưu câu" close={() => setSaving(null)}>
          <h2>Lưu vào sổ tay</h2>
          <form
            className="preferences"
            onSubmit={(e) => {
              e.preventDefault()
              put({
                [cardKey(saving)]: {
                  en: saving.trim(),
                  vi: meaning.trim() || 'Câu đã lưu trong hội thoại',
                  due: dateKey(),
                },
              })
              setSaving(null)
            }}
          >
            <label>
              Câu cần ôn
              <textarea required rows={3} value={saving} onChange={(e) => setSaving(e.target.value)} />
            </label>
            <label>
              Ghi chú hoặc nghĩa tiếng Việt
              <input value={meaning} onChange={(e) => setMeaning(e.target.value)} />
            </label>
            <button className="primary" disabled={!saving.trim()}>
              Lưu lại
            </button>
          </form>
        </Modal>
      )}
    </section>
  )
}
