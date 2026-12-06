#!/usr/bin/env node
// Keeps products/open-agent-stack/skills/ identical to the skills source of truth,
// kits/agentic-income-skill-pack/skills/ (kits/build.mjs already copies the same skills
// into kits/open-agent-stack-kit/). On write it also refreshes the payload's SHA-256
// products/open-agent-stack/MANIFEST.json so `pnpm storefronts:check` stays green.
//
//   node scripts/sync-product-skills.mjs          copy the skills and rewrite MANIFEST.json
//   node scripts/sync-product-skills.mjs --check  fail if any skill file drifted
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { hashPayload } from './storefronts-validate.mjs'

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..')
export const SKILLS_SOURCE = 'kits/agentic-income-skill-pack/skills'
export const PRODUCT_PAYLOAD = 'products/open-agent-stack'

function files(dir) {
  if (!existsSync(dir)) return []
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? files(p).map((c) => join(f, c)) : [f]
  })
}

/** Lists every file that is missing, extra or different in `dest` compared with `src`. */
export function skillDrift(src, dest) {
  const a = new Set(files(src).map((f) => f.split('\\').join('/')))
  const b = new Set(files(dest).map((f) => f.split('\\').join('/')))
  const out = []
  for (const f of [...new Set([...a, ...b])].sort()) {
    if (!b.has(f)) out.push(`${f}: missing from copy`)
    else if (!a.has(f)) out.push(`${f}: not in source`)
    else if (!readFileSync(join(src, f)).equals(readFileSync(join(dest, f)))) out.push(`${f}: differs`)
  }
  return out
}

export function syncSkills(root = ROOT) {
  const dest = join(root, PRODUCT_PAYLOAD, 'skills')
  rmSync(dest, { recursive: true, force: true })
  cpSync(join(root, SKILLS_SOURCE), dest, { recursive: true })
  const payload = join(root, PRODUCT_PAYLOAD)
  const manifest = { product: 'open-agent-stack', algorithm: 'sha256', files: hashPayload(payload) }
  writeFileSync(join(payload, 'MANIFEST.json'), `${JSON.stringify(manifest, null, 2)}\n`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const src = join(ROOT, SKILLS_SOURCE)
  const dest = join(ROOT, PRODUCT_PAYLOAD, 'skills')
  if (process.argv.includes('--check')) {
    const drift = skillDrift(src, dest)
    if (drift.length) {
      for (const d of drift) console.error(`✗ ${relative(ROOT, dest)}/${d}`)
      console.error('product skills drifted from the kit: run node scripts/sync-product-skills.mjs')
      process.exitCode = 1
    } else console.log('product skills: ok')
  } else {
    syncSkills()
    console.log(`synced ${relative(ROOT, dest)} from ${SKILLS_SOURCE}`)
  }
}
