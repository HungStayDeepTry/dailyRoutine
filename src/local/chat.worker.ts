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
  talk: 'Reply in plain spoken English. Stay in character. Use one short sentence, about eight words, unless asked for detail.',
  feedback:
    'Check the learner’s English. If it is correct, say so. Otherwise give a correction, explain briefly and offer a natural example.',
  exercise: 'Help with this English practice task. Use short, practical examples.',
  summary:
    'Summarize this conversation and a useful next step in one short English sentence. Exclude sensitive details.',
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
    tasks[mode],
    'Level: ' + level + '. Topic: ' + topic.slice(0, 360),
    memory && 'Background: ' + memory.slice(0, 220),
  ]
    .filter(Boolean)
    .join('\n')
  const turns = messages.slice(-5).map(({ role, content }) => ({
    role,
    content: content.slice(-450),
  }))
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
  const jobs = new Map<number, { stop: InterruptableStoppingCriteria; summary: boolean }>()
  let queue = Promise.resolve()
  self.onmessage = ({ data }: MessageEvent<Command>) => {
    const { id } = data
    if ('cancel' in data) {
      jobs.get(id)?.stop.interrupt()
      jobs.delete(id)
      return
    }
    const summary = data.request.mode === 'summary'
    if (!summary) {
      for (const job of jobs.values()) if (job.summary) job.stop.interrupt()
    }
    const stop = new InterruptableStoppingCriteria()
    jobs.set(id, { stop, summary })
    const run = async () => {
      try {
        if (stop.interrupted) return
        // Keep background output private until complete so a restart never duplicates text.
        let summaryText = ''
        const options = {
          streamer: new TextStreamer(generate.tokenizer, {
            skip_prompt: true,
            callback_function: (text) => {
              if (summary) summaryText += text
              else if (text && !stop.interrupted) send({ type: 'token', id, text })
            },
          }),
          stopping_criteria: [stop],
          max_new_tokens: summary ? 48 : data.request.mode === 'talk' ? 75 : 140,
          repetition_penalty: 1.1,
          do_sample: false,
        }
        await generate(prompt(data.request), options)
        if (stop.interrupted) return
        if (summary) send({ type: 'token', id, text: summaryText })
        send({ type: 'done', id })
      } catch {
        if (!stop.interrupted) send({ type: 'failed', id })
      } finally {
        // Explicit cancellation removes the job. Preempted summaries resume behind live turns.
        if (summary && stop.interrupted && jobs.has(id)) {
          stop.reset()
          queue = queue.then(run)
        } else jobs.delete(id)
      }
    }
    queue = queue.then(run)
  }
  send({ type: 'ready' })
}

void start().catch(() => send({ type: 'loadError' }))
