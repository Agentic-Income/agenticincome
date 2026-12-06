// One Whop store URL: lib/storefront.ts owns it, the manifest matches it, and no other
// source file redefines it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { WHOP_STORE_URL, whopStoreUrl, withUtm } from '../lib/storefront.ts'

test('whopStoreUrl tags the store URL with site defaults', () => {
  assert.equal(
    whopStoreUrl({ campaign: 'kit-x' }),
    'https://whop.com/agentic-income/?utm_source=agenticincome.ai&utm_medium=site&utm_campaign=kit-x',
  )
  assert.equal(
    whopStoreUrl({ campaign: 'c', source: 'newsletter', medium: 'email' }),
    'https://whop.com/agentic-income/?utm_source=newsletter&utm_medium=email&utm_campaign=c',
  )
  assert.equal(withUtm('https://whop.com/a/?utm_source=old', { campaign: 'z' }), 'https://whop.com/a/?utm_source=agenticincome.ai&utm_medium=site&utm_campaign=z')
})

test('the storefront manifest store URL equals WHOP_STORE_URL', () => {
  const manifest = JSON.parse(readFileSync('products/storefronts/manifest.json', 'utf8'))
  assert.equal(manifest.store.whop, WHOP_STORE_URL)
})

test('no app, component, lib or script source redefines the store URL', () => {
  const files = ['app', 'components', 'lib', 'scripts'].flatMap((d) =>
    readdirSync(d, { recursive: true }).map(String).filter((f) => /\.(ts|tsx|mjs|js)$/.test(f)).map((f) => join(d, f)),
  )
  const offenders = files.filter((f) => f !== join('lib', 'storefront.ts') && /['"`]https:\/\/whop\.com\/agentic-income\/?['"`?]/.test(readFileSync(f, 'utf8')))
  assert.deepEqual(offenders, [])
})
