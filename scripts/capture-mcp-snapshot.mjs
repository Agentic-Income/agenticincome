/**
 * Capture the live MCP tool contract into tests/fixtures/mcp-tools.snapshot.json.
 *
 * Run this deliberately, by hand, when the tool surface changes on purpose:
 *
 *   node scripts/capture-mcp-snapshot.mjs
 *
 * Then read the diff. The snapshot is evidence of what the endpoint answers, so
 * it is only ever written from a real tools/list response - never edited by hand.
 * No credentials, no dependencies, no writes outside this file.
 */

import { writeFileSync } from 'node:fs'

const ENDPOINT = 'https://www.agenticincome.ai/api/mcp'
const OUTPUT = 'tests/fixtures/mcp-tools.snapshot.json'

async function rpc(body) {
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`tools/list failed: HTTP ${response.status}`)

  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('text/event-stream')) return response.json()

  // MCP answers over SSE and keeps the stream open, so read up to the first
  // complete data frame and cancel. Awaiting the whole body would wait for EOF.
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffered = ''
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) throw new Error(`stream ended without a data frame: ${buffered.slice(0, 200)}`)
      buffered += decoder.decode(value, { stream: true })
      const frame = buffered.split(/\r?\n/).slice(0, -1).find((line) => line.startsWith('data:'))
      if (frame) return JSON.parse(frame.slice(5))
    }
  } finally {
    await reader.cancel()
  }
}

await rpc({
  jsonrpc: '2.0',
  id: 1,
  method: 'initialize',
  params: {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 'contract-snapshot', version: '1' },
  },
})

const listed = await rpc({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} })
if (!Array.isArray(listed.result?.tools)) throw new Error('tools/list returned no tools')

const tools = listed.result.tools.map((tool) => {
  const record = { name: tool.name }
  if (tool.title) record.title = tool.title
  record.description = tool.description
  return record
})

const snapshot = {
  $comment:
    'Contract snapshot of the live MCP tools/list. Regenerate with scripts/capture-mcp-snapshot.mjs, never by hand. tests/mcp-contract.test.mjs fails when this drifts from app/api/mcp/[transport]/route.ts.',
  _source: `${ENDPOINT} tools/list`,
  _captured: new Date().toISOString().slice(0, 10),
  _count: tools.length,
  tools,
}

writeFileSync(OUTPUT, `${JSON.stringify(snapshot, null, 2)}\n`)
console.log(`Captured ${tools.length} tools into ${OUTPUT}`)
