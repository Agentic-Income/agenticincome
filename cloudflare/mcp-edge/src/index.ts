/**
 * Cloudflare Worker edge for the public Agentic Income MCP endpoint.
 *
 * The Worker is a narrow reverse proxy: it accepts the Streamable HTTP MCP
 * methods on /api/mcp, enforces a body ceiling and a path allowlist, and streams
 * the origin response back without buffering it. It does not implement MCP,
 * hold state beyond an optional quota counter, or call any provider.
 *
 * The origin remains the Next.js app on Vercel. Nothing here replaces it.
 */

const MCP_PATH = '/api/mcp'
const MAX_BODY_BYTES = 256 * 1024
const ALLOWED_METHODS = ['GET', 'POST', 'OPTIONS', 'DELETE']

/** Request headers worth forwarding. Everything else (cookies included) is dropped. */
const FORWARDED_REQUEST_HEADERS = [
  'accept',
  'authorization',
  'content-type',
  'last-event-id',
  'mcp-protocol-version',
  'mcp-session-id',
  'user-agent',
]

/** Upstream headers worth keeping. `set-cookie` and `server` are deliberately absent. */
const PRESERVED_RESPONSE_HEADERS = [
  'cache-control',
  'content-type',
  'mcp-protocol-version',
  'mcp-session-id',
  'retry-after',
  'vary',
  'www-authenticate',
  'x-accel-buffering',
]

export interface Env {
  /** Absolute HTTPS origin that serves /api/mcp. Set in wrangler.toml. */
  ORIGIN: string
}

function resolveRequestId(request: Request): string {
  const inbound = request.headers.get('x-request-id')
  if (inbound && /^[A-Za-z0-9._:-]{1,64}$/.test(inbound)) return inbound
  return crypto.randomUUID()
}

function edgeHeaders(requestId: string): Headers {
  const headers = new Headers()
  headers.set('X-Request-Id', requestId)
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('X-Frame-Options', 'DENY')
  headers.set('X-Permitted-Cross-Domain-Policies', 'none')
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()')
  headers.set('X-MCP-Edge', 'agentic-income-mcp-edge')
  return headers
}

function errorResponse(
  status: number,
  code: string,
  message: string,
  requestId: string,
  extra: Record<string, string> = {},
): Response {
  const headers = edgeHeaders(requestId)
  headers.set('Content-Type', 'application/json; charset=utf-8')
  headers.set('Cache-Control', 'no-store')
  for (const [name, value] of Object.entries(extra)) headers.set(name, value)
  return new Response(JSON.stringify({ error: code, message, requestId }), { status, headers })
}

/*
 * OPTIONAL per-IP quota. Off by default and inert without a KV binding, because
 * the public MCP endpoint is a free, stateless read surface and a bad quota is a
 * worse failure than a hot client. Uncomment the block below, add the KV binding
 * in wrangler.toml, and set QUOTA_PER_MINUTE to enable it.
 *
 *   async function overQuota(request: Request, env: Env): Promise<boolean> {
 *     if (!env.MCP_QUOTA) return false
 *     const limit = Number(env.QUOTA_PER_MINUTE ?? '120')
 *     if (!Number.isFinite(limit) || limit <= 0) return false
 *     const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
 *     const minute = Math.floor(Date.now() / 60_000)
 *     const key = `quota:${ip}:${minute}`
 *     const used = Number((await env.MCP_QUOTA.get(key)) ?? '0')
 *     if (used >= limit) return true
 *     await env.MCP_QUOTA.put(key, String(used + 1), { expirationTtl: 120 })
 *     return false
 *   }
 */

/**
 * Read a request body, stopping and cancelling the stream as soon as it passes
 * the cap. Buffering first and measuring afterwards would let an 8 MB chunked
 * upload consume 8 MB of Worker memory before the 413.
 *
 * Returns null when the body is over the cap.
 */
async function readCappedBody(request: Request): Promise<Uint8Array<ArrayBuffer> | null> {
  const reader = request.body?.getReader()
  if (!reader) return new Uint8Array(0)

  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (!value) continue
    total += value.byteLength
    if (total > MAX_BODY_BYTES) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }

  const merged = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    merged.set(chunk, offset)
    offset += chunk.byteLength
  }
  return merged
}

const mcpEdge = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const requestId = resolveRequestId(request)
    const url = new URL(request.url)

    if (url.pathname !== MCP_PATH) {
      return errorResponse(404, 'not_found', `Only ${MCP_PATH} is served here.`, requestId)
    }

    const method = request.method.toUpperCase()
    if (!ALLOWED_METHODS.includes(method)) {
      return errorResponse(405, 'method_not_allowed', `${method} is not allowed.`, requestId, {
        Allow: ALLOWED_METHODS.join(', '),
      })
    }

    if (method === 'OPTIONS') {
      const preflight = edgeHeaders(requestId)
      preflight.set('Allow', ALLOWED_METHODS.join(', '))
      preflight.set('Cache-Control', 'no-store')
      return new Response(null, { status: 204, headers: preflight })
    }

    let origin: URL
    try {
      origin = new URL(env.ORIGIN)
    } catch {
      return errorResponse(500, 'edge_misconfigured', 'ORIGIN is not a valid absolute URL.', requestId)
    }
    if (origin.protocol !== 'https:') {
      return errorResponse(500, 'edge_misconfigured', 'ORIGIN must be an https URL.', requestId)
    }

    let body: Uint8Array<ArrayBuffer> | undefined
    if (method === 'POST') {
      const declared = Number(request.headers.get('content-length') ?? '')
      if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
        return errorResponse(413, 'payload_too_large', 'Request body exceeds 256 KB.', requestId)
      }
      const capped = await readCappedBody(request)
      if (!capped) {
        return errorResponse(413, 'payload_too_large', 'Request body exceeds 256 KB.', requestId)
      }
      body = capped
    }

    const forwardHeaders = new Headers()
    for (const name of FORWARDED_REQUEST_HEADERS) {
      const value = request.headers.get(name)
      if (value) forwardHeaders.set(name, value)
    }
    forwardHeaders.set('X-Request-Id', requestId)
    forwardHeaders.set('X-Forwarded-Host', url.host)
    forwardHeaders.set('X-Forwarded-Proto', 'https')

    const init: RequestInit = {
      method,
      headers: forwardHeaders,
      redirect: 'manual',
    }
    if (body) init.body = body

    let upstream: Response
    try {
      upstream = await fetch(new URL(MCP_PATH, origin).toString(), init)
    } catch {
      return errorResponse(502, 'origin_unreachable', 'The origin did not answer.', requestId)
    }

    const responseHeaders = edgeHeaders(requestId)
    for (const name of PRESERVED_RESPONSE_HEADERS) {
      const value = upstream.headers.get(name)
      if (value) responseHeaders.set(name, value)
    }

    const bodyless = upstream.status === 204 || upstream.status === 304
    return new Response(bodyless ? null : upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    })
  },
}

export default mcpEdge
