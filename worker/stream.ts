import { chatCost } from './quota'

// Workers AI sends SSE events; the UI and its speech queue consume raw text.
// Read only when the browser requests data and forward barge-ins to the model.
export function streamReply(source: ReadableStream<Uint8Array>, onCost: (cost: number) => void) {
  const reader = source.getReader()
  const decoder = new TextDecoder()
  const encoder = new TextEncoder()
  let pending = ''
  let cost: number | undefined
  let hasText = false

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        while (true) {
          const { done, value } = await reader.read()
          const lines = (pending + decoder.decode(value, { stream: !done })).split(/\r?\n/)
          pending = done ? '' : (lines.pop() ?? '')
          let content = ''
          let finished = done
          for (const line of lines) {
            if (!line.startsWith('data:')) continue
            const data = line.slice(5).trim()
            if (data === '[DONE]') {
              finished = true
              break
            }
            if (!data) continue
            const event = JSON.parse(data)
            if (event.error) throw new Error('AI stream interrupted')
            const next = event.choices?.[0]?.delta?.content ?? event.response
            if (typeof next === 'string') content += next
            const usage = event.usage
            if (
              Number.isSafeInteger(usage?.prompt_tokens) &&
              Number.isSafeInteger(usage.completion_tokens)
            ) {
              cost = chatCost(usage.prompt_tokens, usage.completion_tokens)
            }
          }
          if (content) {
            hasText = true
            controller.enqueue(encoder.encode(content))
          }
          if (finished) {
            if (cost !== undefined) onCost(cost)
            if (!hasText) throw new Error('Empty AI stream')
            controller.close()
            if (!done) await reader.cancel()
            return
          }
          if (content) return
        }
      } catch {
        controller.error(new Error('Phản hồi AI bị gián đoạn. Vui lòng thử lại.'))
        await reader.cancel()
      }
    },
    cancel(reason) {
      return reader.cancel(reason)
    },
  })
}
