export interface Env {
  DB: D1Database
  AI: Ai
  ACCESS_TEAM_DOMAIN?: string
  ACCESS_AUD?: string
  OWNER_EMAIL?: string
  LOCAL_DEV?: string
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

export function json(value: unknown, status = 200) {
  return Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } })
}

export async function bodyBytes(request: Request, max: number) {
  const tooLarge = new ApiError(413, 'Nội dung quá lớn. Hãy gửi một đoạn ngắn hơn.')
  if (Number(request.headers.get('Content-Length')) > max) throw tooLarge
  if (!request.body) throw new ApiError(400, 'Yêu cầu thiếu nội dung.')
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > max) {
      await reader.cancel()
      throw tooLarge
    }
    chunks.push(value)
  }
  return new Blob(chunks).arrayBuffer()
}

export async function readJson(request: Request, max: number): Promise<Record<string, unknown>> {
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') {
    throw new ApiError(415, 'Yêu cầu cần có định dạng JSON.')
  }
  const bytes = await bodyBytes(request, max)
  try {
    const value = JSON.parse(new TextDecoder().decode(bytes))
    if (value && typeof value === 'object' && !Array.isArray(value)) return value
  } catch {
    // Reject malformed JSON and non-object payloads with the same client error.
  }
  throw new ApiError(400, 'Dữ liệu gửi lên không hợp lệ.')
}
