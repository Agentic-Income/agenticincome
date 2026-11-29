import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { rpc } from './support/mcp-rpc.mjs'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

const routeSource = read('app/api/mcp/[transport]/route.ts')
const snapshot = JSON.parse(read('tests/fixtures/mcp-tools.snapshot.json'))

// Each registerTool call plus everything up to the next one, so a description is
// always attributed to the tool that owns it.
const registeredTools = [...routeSource.matchAll(/registerTool\(\s*'([a-z_]+)'/g)].map((match, index, all) => ({
  name: match[1],
  block: routeSource.slice(match.index, all[index + 1]?.index ?? routeSource.length),
}))
const snapshotNames = snapshot.tools.map((tool) => tool.name)

/** Compare text the way it reaches the reader: escapes resolved, line breaks flattened. */
const normalize = (value) => value.replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\s+/g, ' ').trim()

test('the snapshot was captured from the live endpoint, not written by hand', () => {
  assert.equal(snapshot._source, 'https://www.agenticincome.ai/api/mcp tools/list')
  assert.match(snapshot._captured, /^\d{4}-\d{2}-\d{2}$/)
  assert.equal(snapshot._count, snapshot.tools.length)
})

test('the live MCP surface is exactly 17 tools', () => {
  assert.equal(
    snapshot.tools.length,
    17,
    'the published surface is 17 tools; if that changed on purpose, recapture the snapshot with pnpm run mcp:snapshot',
  )
  assert.equal(new Set(snapshotNames).size, snapshotNames.length, 'snapshot contains a duplicate tool name')

  for (const tool of snapshot.tools) {
    assert.match(tool.name, /^[a-z][a-z0-9_]*$/, `${tool.name} is not a snake_case tool name`)
    assert.equal(typeof tool.description, 'string')
    assert.ok(tool.description.length > 20, `${tool.name} has no usable description`)
  }
})

test('the registered tools match the snapshot set exactly', () => {
  assert.equal(registeredTools.length, 17, 'expected exactly 17 registerTool calls in the MCP route')
  assert.equal(
    new Set(registeredTools.map((tool) => tool.name)).size,
    registeredTools.length,
    'a tool is registered twice',
  )

  assert.deepEqual(
    registeredTools.map((tool) => tool.name).sort(),
    [...snapshotNames].sort(),
    'the tools registered in app/api/mcp/[transport]/route.ts differ from the live contract snapshot',
  )
})

test('each registered description belongs to its own tool', () => {
  for (const tool of registeredTools) {
    const description =
      tool.block.match(/description:\s*'((?:\\.|[^'\\])*)'/)?.[1] ??
      tool.block.match(/description:\s*"((?:\\.|[^"\\])*)"/)?.[1]
    assert.ok(description, `${tool.name}: no readable description literal in its registerTool block`)

    const expected = snapshot.tools.find((entry) => entry.name === tool.name)
    assert.equal(
      normalize(description),
      normalize(expected.description),
      `${tool.name}: the description in the route no longer matches the live contract. Recapture with pnpm run mcp:snapshot only if the change is intentional.`,
    )
  }
})

test('the handler serves exactly the snapshotted contract', async () => {
  const response = await rpc('tools/list', {}, 2)
  const served = response.result?.tools ?? []

  assert.equal(served.length, snapshot.tools.length, 'the handler returned a different number of tools than the snapshot')
  assert.deepEqual(served.map((tool) => tool.name).sort(), [...snapshotNames].sort())

  for (const tool of served) {
    const expected = snapshot.tools.find((entry) => entry.name === tool.name)
    assert.equal(
      normalize(tool.description),
      normalize(expected.description),
      `${tool.name}: the description the handler serves differs from the snapshot`,
    )
  }
})
