import { env, InterruptableStoppingCriteria, pipeline, TextStreamer } from '@huggingface/transformers'
import type { ChatRequest } from '../store'

env.allowLocalModels = false
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.wasmPaths = self.location.origin + import.meta.env.BASE_URL + 'voice-assets/'
  env.backends.onnx.wasm.numThreads = 1
}

export type Command = { id: number; request: ChatRequest } | { id: number; cancel: true }
export type Reply =
  | { type: 'progress'; label: string }
  | { type: 'ready' | 'loadError' }
  | { type: 'token'; id: number; text: string }
  | { type: 'done' | 'failed'; id: number }

function send(message: Reply) {
  self.postMessage(message)
}

const tasks = {
  talk: "You're talking to a friend in a live voice call. Respond directly to what they just said. Use everyday spoken English, contractions and one or two short sentences. Stay in character. Skip introductions, stage directions and teaching tips. Ask at most one follow-up, only when natural.",
  feedback:
    'Check the learner’s English. If it is correct, say so. Otherwise give a correction, explain briefly and offer a natural example.',
  exercise: 'Help with this English practice task. Use short, practical examples.',
  summary:
    'Summarize the learner’s conversation and useful next step in two sentences. Exclude sensitive details.',
  report:
    'You are an English conversation tutor. Ask a practical question for the next practice session.',
}

function prompt(request: ChatRequest) {
  const { mode, messages, memory, context, topic, level } = request
  if (mode === 'feedback') {
    const learner = messages.at(-1)?.content.split('Learner text: ').at(-1)?.slice(-800) || ''
    return [
      {
        role: 'system',
        content:
          'You are an English grammar tutor. Check one sentence. Keep the meaning and do not answer the question inside it.',
      },
      {
        role: 'user',
        content:
          'Correct the grammar in this sentence only. If correct, repeat it unchanged. Sentence: ' +
          learner,
      },
    ]
  }
  if (mode === 'exercise' || mode === 'report') {
    // Long exercises carry the question at the start and the learner's answer at the end.
    const text = messages.at(-1)?.content ?? ''
    const content = text.length > 3600 ? text.slice(0, 1000) + '\n…\n' + text.slice(-2600) : text
    return [
      { role: 'system', content: tasks[mode] + ' Level: ' + level + '. Topic: ' + topic.slice(0, 200) },
      { role: 'user', content },
    ]
  }
  const system = [
    'You are an English practice partner. Speak only English. Use plain text.',
    tasks[mode],
    'Level: ' + level + '. Topic: ' + topic.slice(0, 360),
    memory && 'Background: ' + memory.slice(0, 220),
  ]
    .filter(Boolean)
    .join('\n')
  const turns = messages.slice(-5).map(({ role, content }) => ({ role, content: content.slice(-450) }))
  if (mode === 'summary') {
    return [
      { role: 'system', content: system },
      {
        role: 'user',
        content: turns.map((turn) => turn.role + ': ' + turn.content).join('\n'),
      },
    ]
  }
  const last = turns.at(-1)
  if (last && context)
    last.content = 'Reference text: ' + context.slice(0, 900) + '\nQuestion: ' + last.content
  return [{ role: 'system', content: system }, ...turns]
}

async function start() {
  const generate = await pipeline('text-generation', 'HuggingFaceTB/SmolLM2-360M-Instruct', {
    dtype: 'q8',
    device: 'wasm',
    progress_callback(event) {
      if (event.status === 'ready' || !event.file.endsWith('.onnx')) return
      if (event.status === 'progress') {
        const percent = Math.floor(event.progress)
        const loaded =
          Number.isFinite(percent) && percent >= 0 && percent <= 100
            ? percent + '%'
            : Math.floor(event.loaded / 1_000_000) + ' MB'
        send({ type: 'progress', label: 'Đang tải AI · ' + loaded })
      }
      if (event.status === 'done') send({ type: 'progress', label: 'Đang khởi động AI…' })
    },
  })
  // Only one WASM inference at a time. Queued turns can also be interrupted.
  const jobs = new Map<number, InterruptableStoppingCriteria>()
  let queue = Promise.resolve()
  self.onmessage = ({ data }: MessageEvent<Command>) => {
    const { id } = data
    if ('cancel' in data) {
      jobs.get(id)?.interrupt()
      return
    }
    const stop = new InterruptableStoppingCriteria()
    jobs.set(id, stop)
    queue = queue.then(async () => {
      try {
        if (stop.interrupted) return
        const options = {
          streamer: new TextStreamer(generate.tokenizer, {
            skip_prompt: true,
            callback_function: (text) => {
              if (text && !stop.interrupted) send({ type: 'token', id, text })
            },
          }),
          stopping_criteria: [stop],
          max_new_tokens: data.request.mode === 'talk' ? 75 : 140,
          repetition_penalty: 1.1,
          do_sample: false,
        }
        await generate(prompt(data.request), options)
        if (!stop.interrupted) send({ type: 'done', id })
      } catch {
        send({ type: 'failed', id })
      } finally {
        jobs.delete(id)
      }
    })
  }
  send({ type: 'ready' })
}

void start().catch(() => send({ type: 'loadError' }))
