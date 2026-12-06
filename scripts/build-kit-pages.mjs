#!/usr/bin/env node
// Generates lib/kit-pages.ts from products/storefronts/manifest.json (SKUs with a
// delivery block) and the real files under kits/. Byte counts, line counts, test
// counts and excerpts are read from disk; nothing is typed by hand.
//
//   node scripts/build-kit-pages.mjs          write lib/kit-pages.ts
//   node scripts/build-kit-pages.mjs --check  fail if lib/kit-pages.ts is stale
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { WHOP_STORE_URL } from '../lib/storefront.ts'

const root = process.cwd()
const OUT = path.join(root, 'lib', 'kit-pages.ts')
const EXCERPT_LINES = 18

const manifest = JSON.parse(readFileSync(path.join(root, 'products/storefronts/manifest.json'), 'utf8'))

if (manifest.store?.whop !== WHOP_STORE_URL) {
  throw new Error(`manifest store.whop (${manifest.store?.whop}) differs from WHOP_STORE_URL in lib/storefront.ts (${WHOP_STORE_URL})`)
}

const sizeLabel = (b) => (b < 1024 ? `${b} B` : `${(b / 1024).toFixed(1)} KB`)

function walk(dir) {
  const out = []
  for (const name of readdirSync(dir).sort()) {
    if (name === 'node_modules' || name === '.git') continue
    const p = path.join(dir, name)
    if (statSync(p).isDirectory()) out.push(...walk(p))
    else out.push(p)
  }
  return out
}

function kindOf(rel) {
  if (/SKILL\.md$/.test(rel)) return 'skill'
  if (/\.json$/.test(rel)) return 'json'
  if (/\.csv$/.test(rel)) return 'csv'
  if (/\.(mjs|js|sh|ps1)$/.test(rel)) return 'script'
  return 'markdown'
}

function badgeOf(rel) {
  if (rel === 'README.md') return 'Start here'
  if (rel.startsWith('test/')) return 'Test suite'
  if (rel.startsWith('bin/')) return 'CLI'
  if (rel.startsWith('lib/')) return 'Library'
  if (rel.startsWith('skills/')) return 'Skill'
  if (rel.startsWith('templates/')) return 'Template'
  if (rel.startsWith('docs/')) return 'Guide'
  if (rel.startsWith('csv/')) return 'Import file'
  return 'File'
}

function countTests(repoDir) {
  const t = path.join(repoDir, 'test')
  if (!existsSync(t)) return 0
  return readdirSync(t)
    .filter((f) => f.endsWith('.test.mjs'))
    .reduce((n, f) => n + (readFileSync(path.join(t, f), 'utf8').match(/^test\(/gm) || []).length, 0)
}

const kits = []
const skuById = new Map(manifest.skus.map((s) => [s.id, s]))
const slugOf = (sku) => sku.delivery.productPage.replace('/kits/', '')
for (const sku of manifest.skus.filter((s) => s.delivery?.productPage)) {
  const d = sku.delivery
  const slug = d.productPage.replace('/kits/', '')
  const repos = d.repo ? [d.repo] : d.repos
  const repoDir = d.repo ? path.join(root, 'kits', d.repo.split('/')[1]) : null
  const allFiles = repoDir ? walk(repoDir) : []
  const totalBytes = allFiles.reduce((n, f) => n + statSync(f).size, 0)
  const files = (d.inspect || []).map((rel) => {
    const abs = path.join(repoDir, rel)
    const raw = readFileSync(abs, 'utf8').replace(/\r\n/g, '\n')
    const lines = raw.replace(/\n$/, '').split('\n')
    const isPublic = d.visibility === 'public'
    const excerpt = lines.slice(0, isPublic ? Math.min(lines.length, 40) : Math.min(EXCERPT_LINES, Math.max(1, lines.length - 1)))
    return {
      path: rel,
      diskPath: path.relative(root, abs).split(path.sep).join('/'),
      bytes: statSync(abs).size,
      sizeLabel: sizeLabel(statSync(abs).size),
      kind: kindOf(rel),
      badge: badgeOf(rel),
      totalLines: lines.length,
      excerpt,
    }
  })
  // A bundle lists the SKUs it contains; each must have its own kit page and ship from one
  // of the bundle's repos, so the bundle page can never name a kit it does not deliver.
  const included = (sku.includes || []).map((id) => {
    const inc = skuById.get(id)
    if (!inc?.delivery?.productPage) throw new Error(`${sku.id}: included sku ${id} has no kit page`)
    if (!repos.includes(inc.delivery.repo)) throw new Error(`${sku.id}: included sku ${id} ships from ${inc.delivery.repo}, which is not in delivery.repos`)
    return inc
  })
  const repoName = d.repo ? d.repo.split('/')[1] : `${repos.length} repositories`
  kits.push({
    slug,
    skuId: sku.id,
    name: d.displayName || sku.name,
    fullName: sku.name,
    kind: sku.kind,
    priceUsd: sku.priceProposal.usd,
    priceBasis: sku.priceProposal.basis,
    buyerJob: sku.buyerJob,
    valueStack: sku.valueStack,
    honestLimits: sku.honestLimits,
    repos,
    visibility: d.visibility,
    repoLive: /^live/.test(d.status || ''),
    deliveryStatus: d.status || '',
    whopListed: sku.channels?.whop?.status === 'listed',
    whopUrl: sku.channels?.whop?.url || null,
    // schema.org Offer availability. Nothing is purchasable until the Whop listing is live,
    // so an unlisted kit says OutOfStock (no order can be placed, not even a pre-order).
    schemaAvailability:
      sku.channels?.whop?.status === 'listed' && sku.channels?.whop?.url
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    includes: included.map(slugOf),
    standaloneTotalUsd: included.length ? included.reduce((n, inc) => n + inc.priceProposal.usd, 0) : null,
    quickstart: d.quickstart || [],
    freeAlternative: d.freeAlternative || null,
    tests: repoDir ? countTests(repoDir) : repos.reduce((n, r) => n + countTests(path.join(root, 'kits', r.split('/')[1])), 0),
    fileCount: repoDir ? allFiles.length : null,
    inspector: repoDir
      ? {
          slug,
          previewMode: 'deliverable-files',
          archiveName: repoName,
          totalFilesLabel: `${allFiles.length} files in the repository`,
          totalSizeLabel: sizeLabel(totalBytes),
          licenseShort: d.visibility === 'public' ? 'MIT' : 'Personal commercial license',
          plateSvg: '',
          skipIf: (sku.honestLimits || []).join(' '),
          buyIf: sku.buyerJob,
          files,
        }
      : null,
  })
}

const body = `// AUTO-GENERATED by scripts/build-kit-pages.mjs from products/storefronts/manifest.json and kits/.
// Do not edit by hand: change the manifest or the kit, then run node scripts/build-kit-pages.mjs.
// The Whop store URL is not here: import WHOP_STORE_URL / whopStoreUrl from '@/lib/storefront'.
import type { PackManifest } from '@/lib/pack-manifests'

export type KitPage = {
  slug: string
  skuId: string
  name: string
  fullName: string
  kind: string
  priceUsd: number
  priceBasis: string
  buyerJob: string
  valueStack: string[]
  honestLimits: string[]
  repos: string[]
  visibility: 'private' | 'public'
  repoLive: boolean
  deliveryStatus: string
  whopListed: boolean
  whopUrl: string | null
  schemaAvailability: 'https://schema.org/InStock' | 'https://schema.org/OutOfStock'
  includes: string[]
  standaloneTotalUsd: number | null
  quickstart: string[]
  freeAlternative: { label: string; href: string | null; note: string } | null
  tests: number
  fileCount: number | null
  inspector: PackManifest | null
}

export const KIT_PAGES: KitPage[] = ${JSON.stringify(kits, null, 2)}

export function getKitPage(slug: string): KitPage | undefined {
  return KIT_PAGES.find((k) => k.slug === slug)
}
`

if (process.argv.includes('--check')) {
  const current = existsSync(OUT) ? readFileSync(OUT, 'utf8') : ''
  if (current !== body) {
    console.error('lib/kit-pages.ts is stale: run node scripts/build-kit-pages.mjs')
    process.exitCode = 1
  } else console.log('kit pages: ok')
} else {
  writeFileSync(OUT, body)
  console.log(`wrote lib/kit-pages.ts (${kits.length} kits)`)
}
