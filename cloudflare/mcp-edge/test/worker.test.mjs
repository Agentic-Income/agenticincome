import assert from 'node:assert/strict'
import test from 'node:test'
import worker from '../src/index.ts'

const ENV = { ORIGIN: 'https://www.agenticincome.ai' }
const EDGE = 'https://mcp-edge.agenticincome.ai/api/mcp'

/** Replace global fetch for one test and record what the Worker asked for. */
function mockOrigin(respond) {
  const calls = []
  const original = globalThis.fetch
  globalThis.fetch = async (input, init) => {
    calls.push({ url: String(input), init })
    return respond()
  }
  return {
    calls,
    restore() {
      globalThis.fetch = original
    },
  }
}

function post(body, headers = {}) {
  return new Request(EDGE, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers },
    body,
  })
}

test('rejects unknown paths without touching the origin', async () => {
  const origin = mockOrigin(() => new Response('nope'))
  try {
    const res = await worker.fetch(new Request('https://mcp-edge.agenticincome.ai/health'), ENV)
    assert.equal(res.status, 404)
    const body = await res.json()
    assert.equal(body.error, 'not_found')
    assert.match(body.requestId, /^[0-9a-f-]{36}$/)
    assert.equal(res.headers.get('content-type'), 'application/json; charset=utf-8')
    assert.equal(origin.calls.length, 0)
  } finally {
    origin.restore()
  }
})

test('rejects methods outside the MCP allowlist', async () => {
  const origin = mockOrigin(() => new Response('nope'))
  try {
    const res = await worker.fetch(new Request(EDGE, { method: 'PUT', body: 'x' }), ENV)
    assert.equal(res.status, 405)
    assert.equal(res.headers.get('allow'), 'GET, POST, OPTIONS, DELETE')
    assert.equal((await res.json()).error, 'method_not_allowed')
    assert.equal(origin.calls.length, 0)
  } finally {
    origin.restore()
  }
})

test('answers preflight locally with the allowed methods', async () => {
  const origin = mockOrigin(() => new Response('nope'))
  try {
    const res = await worker.fetch(new Request(EDGE, { method: 'OPTIONS' }), ENV)
    assert.equal(res.status, 204)
    assert.equal(res.headers.get('allow'), 'GET, POST, OPTIONS, DELETE')
    assert.equal(await res.text(), '')
    assert.equal(origin.calls.length, 0)
  } finally {
    origin.restore()
  }
})

test('caps the request body at 256 KB', async () => {
  const origin = mockOrigin(() => new Response('nope'))
  try {
    const oversized = await worker.fetch(post('x'.repeat(256 * 1024 + 1)), ENV)
    assert.equal(oversized.status, 413)
    assert.equal((await oversized.json()).error, 'payload_too_large')

    const declared = await worker.fetch(post('{}', { 'content-length': String(512 * 1024) }), ENV)
    assert.equal(declared.status, 413)
    assert.equal(origin.calls.length, 0)
  } finally {
    origin.restore()
  }
})

test('stops reading a chunked body the moment it passes the cap', async () => {
  const origin = mockOrigin(() => new Response('nope'))
  try {
    let cancelled = false
    let pulled = 0
    const chunk = new Uint8Array(64 * 1024)
    const stream = new ReadableStream({
      pull(controller) {
        pulled += 1
        if (pulled > 8) return controller.close()
        controller.enqueue(chunk)
        return undefined
      },
      cancel() {
        cancelled = true
      },
    })

    const request = new Request(EDGE, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: stream,
      duplex: 'half',
    })

    const res = await worker.fetch(request, ENV)
    assert.equal(res.status, 413)
    assert.equal((await res.json()).error, 'payload_too_large')
    assert.equal(cancelled, true, 'the reader must be cancelled, not drained')
    assert.ok(pulled < 8, `expected the cap to stop the stream early, pulled ${pulled} chunks`)
    assert.equal(origin.calls.length, 0)
  } finally {
    origin.restore()
  }
})

test('proxies /api/mcp to the origin and preserves the SSE response', async () => {
  const origin = mockOrigin(
    () =>
      new Response('event: message\ndata: {"jsonrpc":"2.0"}\n\n', {
        status: 200,
        headers: {
          'content-type': 'text/event-stream',
          'cache-control': 'no-cache, no-transform',
          'mcp-session-id': 'session-1',
          'x-accel-buffering': 'no',
          server: 'Vercel',
          'set-cookie': 'leak=1',
        },
      }),
  )
  try {
    const res = await worker.fetch(
      post('{"jsonrpc":"2.0","id":1,"method":"tools/list"}', {
        'mcp-session-id': 'session-1',
        cookie: 'private=1',
        'x-request-id': 'req-abc',
      }),
      ENV,
    )

    assert.equal(origin.calls.length, 1)
    assert.equal(origin.calls[0].url, 'https://www.agenticincome.ai/api/mcp')
    assert.equal(origin.calls[0].init.method, 'POST')

    const forwarded = new Headers(origin.calls[0].init.headers)
    assert.equal(forwarded.get('accept'), 'application/json, text/event-stream')
    assert.equal(forwarded.get('content-type'), 'application/json')
    assert.equal(forwarded.get('mcp-session-id'), 'session-1')
    assert.equal(forwarded.get('cookie'), null, 'cookies must not reach the origin')
    assert.equal(forwarded.get('x-forwarded-host'), 'mcp-edge.agenticincome.ai')

    assert.equal(res.status, 200)
    assert.equal(res.headers.get('content-type'), 'text/event-stream')
    assert.equal(res.headers.get('cache-control'), 'no-cache, no-transform')
    assert.equal(res.headers.get('mcp-session-id'), 'session-1')
    assert.equal(res.headers.get('x-accel-buffering'), 'no')
    assert.equal(res.headers.get('set-cookie'), null)
    assert.equal(res.headers.get('server'), null)
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(res.headers.get('x-request-id'), 'req-abc')
    assert.ok(res.body instanceof ReadableStream, 'the response body must stay streamed')
    assert.equal(await res.text(), 'event: message\ndata: {"jsonrpc":"2.0"}\n\n')
  } finally {
    origin.restore()
  }
})

test('mints a request id when the inbound one is unusable', async () => {
  const origin = mockOrigin(() => new Response('{}', { headers: { 'content-type': 'application/json' } }))
  try {
    const res = await worker.fetch(post('{}', { 'x-request-id': '<script>alert(1)</script>' }), ENV)
    const id = res.headers.get('x-request-id')
    assert.match(id, /^[0-9a-f-]{36}$/)
    assert.notEqual(id, '<script>alert(1)</script>')
  } finally {
    origin.restore()
  }
})

test('passes GET and DELETE through', async () => {
  for (const method of ['GET', 'DELETE']) {
    const origin = mockOrigin(() => new Response('', { status: 200 }))
    try {
      const res = await worker.fetch(new Request(EDGE, { method }), ENV)
      assert.equal(origin.calls.length, 1)
      assert.equal(origin.calls[0].init.method, method)
      assert.equal(res.status, 200)
    } finally {
      origin.restore()
    }
  }
})

test('returns the origin status and body unchanged on error', async () => {
  const origin = mockOrigin(
    () => new Response(JSON.stringify({ error: 'boom' }), { status: 503, headers: { 'content-type': 'application/json' } }),
  )
  try {
    const res = await worker.fetch(post('{}'), ENV)
    assert.equal(res.status, 503)
    assert.equal((await res.json()).error, 'boom')
  } finally {
    origin.restore()
  }
})

test('answers 502 when the origin refuses the connection', async () => {
  const original = globalThis.fetch
  globalThis.fetch = async () => {
    throw new TypeError('connection refused')
  }
  try {
    const res = await worker.fetch(post('{}'), ENV)
    assert.equal(res.status, 502)
    assert.equal((await res.json()).error, 'origin_unreachable')
  } finally {
    globalThis.fetch = original
  }
})

test('refuses to run without a usable https origin', async () => {
  const origin = mockOrigin(() => new Response('nope'))
  try {
    const missing = await worker.fetch(post('{}'), { ORIGIN: '' })
    assert.equal(missing.status, 500)
    assert.equal((await missing.json()).error, 'edge_misconfigured')

    const plaintext = await worker.fetch(post('{}'), { ORIGIN: 'http://www.agenticincome.ai' })
    assert.equal(plaintext.status, 500)
    assert.equal(origin.calls.length, 0)
  } finally {
    origin.restore()
  }
})
