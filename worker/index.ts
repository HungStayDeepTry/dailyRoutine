import { createRemoteJWKSet, jwtVerify } from 'jose'
import { chat, transcribe } from './ai'
import { ApiError, json, readJson, type Env } from './http'
import { dailyLimit, usageToday } from './quota'

let verifier: { issuer: string; keys: ReturnType<typeof createRemoteJWKSet> } | undefined

async function isOwner(request: Request, env: Env, url: URL) {
  if (env.LOCAL_DEV === '1' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    return true
  }
  const token = request.headers.get('Cf-Access-Jwt-Assertion')
  const audience = env.ACCESS_AUD
  const owner = env.OWNER_EMAIL?.trim().toLowerCase()
  const issuer = env.ACCESS_TEAM_DOMAIN?.trim().replace(/\/$/, '')
  if (!issuer || !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/i.test(issuer)) return false
  if (!token || !audience || !owner) return false
  if (verifier?.issuer !== issuer) {
    verifier = { issuer, keys: createRemoteJWKSet(new URL('/cdn-cgi/access/certs', issuer)) }
  }
  try {
    const { payload } = await jwtVerify(token, verifier.keys, {
      issuer,
      audience,
      algorithms: ['RS256'],
      requiredClaims: ['exp', 'email'],
    })
    return typeof payload.email === 'string' && payload.email.toLowerCase() === owner
  } catch {
    return false
  }
}

async function saveState(request: Request, db: D1Database) {
  // Keep headroom under D1's 2 MB row limit. Attachments belong to the current tab.
  const { state, version } = await readJson(request, 1_900_000)
  if (
    typeof version !== 'number' ||
    !Number.isSafeInteger(version) ||
    version < 0 ||
    !state ||
    typeof state !== 'object' ||
    Array.isArray(state)
  ) {
    throw new ApiError(400, 'Dữ liệu đồng bộ không hợp lệ.')
  }
  const serialized = JSON.stringify(state)
  if (/data:(?:image\/|audio\/|application\/pdf)[^,"]*;base64,/i.test(serialized)) {
    throw new ApiError(400, 'Chỉ đồng bộ nội dung chữ và tiến độ học.')
  }
  const saved = await db
    .prepare(
      'UPDATE learner SET state = ?, version = version + 1 WHERE id = 1 AND version = ? RETURNING version',
    )
    .bind(serialized, version)
    .first<{ version: number }>()
  if (!saved) throw new ApiError(409, 'Tiến độ trên thiết bị khác đã thay đổi. Hãy đồng bộ lại.')
  return json(saved)
}

async function route(request: Request, env: Env, ctx: ExecutionContext) {
  const url = new URL(request.url)
  const path = url.pathname
  const method = request.method
  if (!path.startsWith('/api/')) throw new ApiError(404, 'Không tìm thấy trang.')
  const origin = request.headers.get('Origin')
  if (method !== 'GET' && origin && origin !== url.origin) {
    throw new ApiError(403, 'Nguồn yêu cầu không hợp lệ.')
  }
  const owner = await isOwner(request, env, url)
  if (path === '/api/status' && method === 'GET') {
    const sync = owner && Boolean(env.DB)
    const used = sync ? await usageToday(env.DB) : 0
    return json({ ready: sync && Boolean(env.AI), used, limit: dailyLimit, sync })
  }
  if (!owner) throw new ApiError(401, 'Đăng nhập bằng email chủ tài khoản để sử dụng dịch vụ.')
  if (path === '/api/state') {
    if (method === 'GET') {
      const row = await env.DB.prepare('SELECT state, version FROM learner WHERE id = 1').first<{
        state: string
        version: number
      }>()
      if (!row) throw new ApiError(503, 'Cơ sở dữ liệu chưa được khởi tạo.')
      return json({ state: JSON.parse(row.state), version: row.version })
    }
    if (method === 'PUT') return saveState(request, env.DB)
  }
  if (path === '/api/transcribe' && method === 'POST') return transcribe(request, env)
  if (path === '/api/chat' && method === 'POST') return chat(request, env, ctx)
  throw new ApiError(404, 'Không tìm thấy chức năng này.')
}

export default {
  async fetch(request, env, ctx) {
    try {
      return await route(request, env, ctx)
    } catch (error) {
      if (error instanceof ApiError) return json({ error: error.message }, error.status)
      // Never log the input, user history or provider error bodies.
      const message = error instanceof Error ? error.message : ''
      if (/quota|exceeded.*limit|neuron limit|rate limit|429/i.test(message)) {
        return json({ error: 'AI đã đạt giới hạn sử dụng. Hãy thử lại sau.' }, 429)
      }
      return json({ error: 'Dịch vụ tạm thời không khả dụng. Hãy thử lại sau.' }, 503)
    }
  },
} satisfies ExportedHandler<Env>
