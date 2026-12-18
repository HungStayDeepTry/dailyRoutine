import { useEffect, useRef, useState } from 'react'
import { ArrowLeftRight, ArrowRight, Check, Layers, RotateCw } from 'lucide-react'
import { cardKey, dateKey, levels, list, reviewTime, type Card, type Notebook } from '../data'
import { material, topics, type Level, type Phrase, type Topic } from './curriculum'
import type { useVoice } from '../voice'
import { Coach, ListenButton } from './index'
import { examples } from './reviewExamples'
import './review.css'

type Props = {
  localOnly: boolean
  db: Notebook
  due: Card[]
  topic: Topic
  level: Level
  limit?: number
  ask: (prompt: string, signal?: AbortSignal) => Promise<string>
  audio: Pick<ReturnType<typeof useVoice>, 'speak' | 'cancel' | 'speaking' | 'playing' | 'preload'>
  save: (card: Card) => void
  complete: (note: string) => void
  close: () => void
}

type Flashcard = Phrase & { interval?: number }
type Deck = { cards: Flashcard[]; title: string; practice: boolean }

// The small on-device model often invents translations. Keep the learner's
// saved meaning and use the model only for new English usage examples.
function examplesFor(card: Flashcard, response: string) {
  const words = (s: string) =>
    s.toLowerCase().replace(/’/g, "'").replace(/[^\p{L}0-9']+/gu, ' ').trim()
  const phrase = words(card.en)
  const seen = new Set([phrase, words(examples[card.en]?.example ?? '')])
  const matches = (line: string) => {
    const text = words(line)
    return phrase && !seen.has(text) && (' ' + text + ' ').includes(' ' + phrase + ' ')
  }
  const lines: string[] = []
  for (const part of response.split(/\n|(?<=[.!?])\s+/)) {
    const line = part.replace(/^\s*(?:[-*•]|\d+[.)])?\s*["“]?|["”]\s*$/g, '').trim()
    if (!matches(line)) continue
    if (line.length > 280 || /\b(translat\w*|vietnamese|example[s]?|phrase means)\b/i.test(line)) continue
    seen.add(words(line))
    lines.push(line)
    if (lines.length === 2) break
  }
  if (lines.length) return lines.join('\n\n')
  // Local generation is deterministic. A retry with the same prompt would
  // give the same invalid example, so check the lesson texts first.
  for (const topic of topics) {
    for (const level of levels) {
      const stage = material(topic.id, level)
      const example = [stage.audio, stage.passage, stage.sample]
        .flatMap((text) => text.split(/(?<=[.!?])\s+/))
        .find(matches)
      if (example) return 'Ví dụ trong bài “' + topic.title + '”\n' + example
    }
  }
  throw new Error('AI chưa tạo được ví dụ mới có đúng cụm từ này.')
}

// Take a snapshot so saving one rating never moves the next card out from under the learner.
function makeDeck({ db, due, topic, level, limit }: Props): Deck {
  if (due.length) return { cards: due.slice(0, limit), title: 'Đến hạn ôn', practice: false }
  if (limit === undefined) return { cards: list<Card>(db, 'card'), title: 'Sổ tay', practice: true }

  const phrases = material(topic.id, level).phrases
  const fresh = phrases.filter((phrase) => !db[cardKey(phrase.en)]?.value)
  return {
    cards: fresh.length ? fresh : phrases,
    title: topic.title,
    practice: !fresh.length,
  }
}

const labels = ['Học lại', 'Khó', 'Tốt', 'Dễ']
function intervals(previous = 0) {
  // Zero resets the interval and schedules a short retry. Longer intervals use calendar days.
  return [
    0,
    Math.max(1, Math.ceil(previous * 1.3)),
    Math.max(3, previous * 2),
    Math.max(7, previous * 3),
  ].map((days) => Math.min(days, 365))
}

function schedule({ en, vi }: Phrase, interval: number) {
  const now = new Date()
  if (interval) return { en, vi, interval, due: dateKey(now, interval) }
  const dueAt = now.getTime() + 10 * 60_000
  return { en, vi, interval, dueAt, due: dateKey(new Date(dueAt)) }
}

function highlight(text: string, phrase: string) {
  const start = text.toLowerCase().indexOf(phrase.toLowerCase())
  if (start < 0) return text
  const end = start + phrase.length
  return (
    <>
      {text.slice(0, start)}
      <strong>{text.slice(start, end)}</strong>
      {text.slice(end)}
    </>
  )
}

export function Review(props: Props) {
  const { ask, audio, save, complete, close, limit } = props
  const { cancel, preload } = audio
  const [listening, setListening] = useState('')
  const [{ cards, title, practice }] = useState(() => makeDeck(props))
  const [index, setIndex] = useState(0)
  const [back, setBack] = useState(false)
  const [reverse, setReverse] = useState(false)
  const [next, setNext] = useState<Card & { interval: number }>()
  const flipButton = useRef<HTMLButtonElement>(null)
  const card = cards[index]
  const choices = intervals(card?.interval)
  const usage = card && Object.hasOwn(examples, card.en) ? examples[card.en] : undefined

  useEffect(() => cancel, [cancel])
  useEffect(() => {
    if (!card) return
    const phrases = cards.slice(index, index + 4).map((item) => item.en)
    if (usage) phrases.splice(1, 0, usage.example)
    return preload(phrases, true)
  }, [cards, card, index, usage, preload])
  useEffect(() => {
    // The parent opens its native dialog after the children have mounted.
    const frame = requestAnimationFrame(() => flipButton.current?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(frame)
  }, [index])

  function listenButton(text: string, label: string) {
    return (
      <ListenButton
        className="review-listen"
        label={label}
        active={audio.speaking && listening === text}
        playing={audio.playing}
        size={20}
        cancel={cancel}
        play={() => {
          cancel()
          setListening(text)
          audio.speak(text)
        }}
      />
    )
  }
  function flip() {
    cancel()
    setBack(!back)
  }
  function advance(days?: number) {
    cancel()
    if (days !== undefined) {
      const scheduled = schedule(card, days)
      save(scheduled)
      if (!next || days < next.interval) setNext(scheduled)
    }
    if (index + 1 === cards.length && (!practice || limit !== undefined)) {
      complete('Đã ôn ' + cards.length + ' thẻ')
    }
    setIndex(index + 1)
    setBack(false)
  }

  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (!card || e.altKey || e.ctrlKey || e.metaKey || e.isComposing || e.defaultPrevented) return
      if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        if (!e.repeat) flip()
      } else if (back && !practice && /^[1-4]$/.test(e.key)) {
        e.preventDefault()
        if (!e.repeat) advance(choices[Number(e.key) - 1])
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  })

  if (!card) {
    return (
      <div className="review-finish">
        <span>
          <Check size={32} />
        </span>
        <h2 role="status">Đã ôn xong {cards.length} thẻ</h2>
        <p>{next ? reviewTime(next) + ' · ' + next.en : 'Lịch ôn trong sổ tay vẫn giữ nguyên.'}</p>
        <button className="primary wide" onClick={close} autoFocus>
          Xong
        </button>
      </div>
    )
  }

  const noMeaning = card.vi === 'Câu đã lưu trong hội thoại'
  const vietnameseFirst = reverse && !noMeaning
  const prompt = vietnameseFirst ? card.vi : card.en
  const answer = vietnameseFirst ? card.en : card.vi
  const englishVisible = !vietnameseFirst || back

  return (
    <div className="review-deck">
      <div className="review-head">
        <Layers size={23} />
        <h2>Flashcard</h2>
        <span aria-live="polite">
          {index + 1} / {cards.length}
        </span>
      </div>
      <div
        className="bar"
        role="progressbar"
        aria-label="Thẻ hiện tại"
        aria-valuemin={0}
        aria-valuemax={cards.length}
        aria-valuenow={index + 1}
      >
        <div style={{ width: ((index + 1) / cards.length) * 100 + '%' }} />
      </div>
      <div className="review-options">
        <span>{practice ? 'Luyện thêm' : title}</span>
        {!noMeaning && (
          <button
            aria-label="Đổi chiều thẻ"
            title="Đổi chiều thẻ"
            aria-pressed={reverse}
            onClick={() => {
              cancel()
              setReverse(!reverse)
              setBack(false)
              flipButton.current?.focus({ preventScroll: true })
            }}
          >
            {reverse ? 'Việt' : 'Anh'} <ArrowLeftRight size={15} /> {reverse ? 'Anh' : 'Việt'}
          </button>
        )}
      </div>
      <div className={'review-card' + (back ? ' is-back' : '')}>
        <div className="review-face" key={index + '-' + back + '-' + reverse} aria-live="polite">
          <div
            lang={vietnameseFirst ? 'vi' : 'en'}
            className={prompt.length > 54 ? 'review-long' : 'review-prompt'}
          >
            {prompt}
          </div>
          {!vietnameseFirst && usage && <div className="review-ipa">/{usage.ipa}/</div>}
          {back && (
            <>
              <div className="review-answer" lang={vietnameseFirst ? 'en' : 'vi'}>
                {answer}
              </div>
              {vietnameseFirst && usage && <div className="review-ipa">/{usage.ipa}/</div>}
              {usage && (
                <div className="review-example">
                  <div lang="en">{highlight(usage.example, card.en)}</div>
                  <small>{usage.translation}</small>
                  {listenButton(usage.example, 'Nghe câu ví dụ')}
                </div>
              )}
            </>
          )}
        </div>
        <button
          className="review-flip"
          ref={flipButton}
          aria-label={back ? 'Xem lại mặt trước' : 'Lật thẻ'}
          aria-keyshortcuts="Space"
          onClick={flip}
        />
        {englishVisible && listenButton(card.en, 'Nghe phát âm')}
      </div>
      {!back ? (
        <button
          className="primary wide review-reveal"
          onClick={() => {
            flip()
            flipButton.current?.focus({ preventScroll: true })
          }}
        >
          <RotateCw size={18} /> Lật thẻ <kbd>Space</kbd>
        </button>
      ) : practice ? (
        <button className="primary wide review-reveal" onClick={() => advance()}>
          {index + 1 === cards.length ? 'Hoàn thành' : 'Thẻ tiếp theo'} <ArrowRight size={17} />
        </button>
      ) : (
        <div className="review-ratings" role="group" aria-label="Bạn nhớ cụm từ này đến đâu?">
          {labels.map((label, i) => (
            <button key={label} aria-keyshortcuts={String(i + 1)} onClick={() => advance(choices[i])}>
              <span>
                <kbd aria-hidden="true">{i + 1}</kbd>
                {label}
              </span>
              <small>{choices[i] ? choices[i] + ' ngày' : '10 phút'}</small>
            </button>
          ))}
        </div>
      )}
      {back && (
        <div className="lesson-content">
          <Coach
            key={card.en}
            ask={ask}
            label={noMeaning ? 'Nhờ AI dịch và giải thích' : 'Thêm ví dụ với AI'}
            prompt={props.localOnly && !noMeaning
              ? 'Write two short everyday English sentences. Each sentence must contain the exact words "' +
                card.en + '". Return only the sentences, one per line.'
              : 'Explain “' + card.en + '” in Vietnamese. Give two natural English examples with Vietnamese translations.'}
            format={props.localOnly && !noMeaning ? (reply) => examplesFor(card, reply) : undefined}
          />
        </div>
      )}
      {practice && !back && (
        <small className="review-hint">Lượt luyện thêm sẽ giữ nguyên lịch ôn.</small>
      )}
    </div>
  )
}
