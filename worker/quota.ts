import { ApiError } from './http'

// Same UTC day and units as https://developers.cloudflare.com/workers-ai/platform/pricing/
export const dailyLimit = 10_000

function todayUTC() {
  return new Date().toISOString().slice(0, 10)
}

export function chatCost(inputTokens: number, outputTokens: number) {
  return Math.ceil((inputTokens * 9_091 + outputTokens * 27_273) / 1_000_000)
}

export async function usageToday(db: D1Database) {
  const result = await db
    .prepare('SELECT neurons FROM ai_usage WHERE day = ?')
    .bind(todayUTC())
    .first<{ neurons: number }>()
  return result?.neurons ?? 0
}

// Atomic across tabs and devices. Charge a conservative estimate until the model
// provides exact token counts. Keep the estimate for interrupted streams.
export async function reserve(db: D1Database, estimate: number, largeAttachment = false) {
  const day = todayUTC()
  const ceiling = largeAttachment ? dailyLimit * 0.9 : dailyLimit
  const row = await db
    .prepare(
      'INSERT INTO ai_usage(day, neurons) SELECT ?, ? WHERE ? <= ? ' +
        'ON CONFLICT(day) DO UPDATE SET neurons = neurons + excluded.neurons ' +
        'WHERE neurons + excluded.neurons <= ? RETURNING neurons',
    )
    .bind(day, estimate, estimate, ceiling, ceiling)
    .first()
  if (!row) {
    const error = largeAttachment
      ? 'Đang dành hạn mức cho hội thoại. Hãy gửi đoạn văn ngắn thay cho tài liệu lớn.'
      : 'Đã hết hạn mức AI hôm nay. Anh có thể ôn bài đã lưu hoặc quay lại sau 7 giờ sáng giờ Việt Nam.'
    throw new ApiError(429, error)
  }
  return async function settle(actual: number) {
    if (actual === estimate) return
    await db
      .prepare('UPDATE ai_usage SET neurons = neurons + ? WHERE day = ?')
      .bind(actual - estimate, day)
      .run()
  }
}
