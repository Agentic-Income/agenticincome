#!/usr/bin/env node
// Validates products/storefronts/manifest.json against products/catalog.json, the payload folders,
// the listing copy, and the claims rules. With --write-manifests it (re)writes SHA-256 MANIFEST.json
// files for the kit payloads; without it, a payload whose files no longer match its MANIFEST.json fails.
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const HASHED_PAYLOADS = ['products/open-agent-stack', 'products/notion-income-os', 'products/income-stream-playbooks'];
const CHANNEL_STATUS = new Set(['draft — not listed', 'later', 'not planned']);
const UNREADY = /(not for sale|not assembled|planned|do not list)/i;
export const BANNED_CLAIMS = [
  /\b(make|earn|making|earning)\s+\$\s?\d/i,
  /passive income on autopilot/i,
  /\bget rich\b/i,
  /\brisk[- ]free\b/i,
  /\breplace your (salary|job|income)\b/i,
  /\bguaranteed (income|returns?|results|profits?|earnings)\b/i,
  /\bset[- ]and[- ]forget\b/i,
  // Phrases from the legacy Whop store copy (see listings/whop-store-profile.md).
  /\bgenerates?\s+passive income\b/i,
  /\bminimal (ongoing )?effort\b/i,
  /\bfinancial (independence|freedom)\b/i,
  /\blifetime updates\b/i,
  /\bsave\s+\d+\s?%/i, // discount anchors against a price that was never charged
  /~~\s*\$\s?\d/, // struck-through reference prices
];
// Listing files may quote removed copy for the editor inside this block; nothing else is exempt.
export const REMOVED_CLAIMS_START = '<!-- removed-claims:start -->';
export const REMOVED_CLAIMS_END = '<!-- removed-claims:end -->';

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const firstPath = (s) => String(s ?? '').split(/\s/)[0].replace(/#.*$/, '');

export function loadAll(root = ROOT) {
  const sf = join(root, 'products', 'storefronts');
  const listingsDir = join(sf, 'listings');
  const listings = existsSync(listingsDir)
    ? Object.fromEntries(readdirSync(listingsDir).filter((f) => f.endsWith('.md')).map((f) => [f, readFileSync(join(listingsDir, f), 'utf8')]))
    : {};
  return { manifest: readJson(join(sf, 'manifest.json')), catalog: readJson(join(root, 'products', 'catalog.json')), listings, root };
}

export function claimHits(text, { allowRemovedClaimsBlock = false } = {}) {
  const hits = [];
  let quoting = false;
  text.split('\n').forEach((line, i) => {
    const t = line.trim();
    if (allowRemovedClaimsBlock && t === REMOVED_CLAIMS_START) { quoting = true; return; }
    if (allowRemovedClaimsBlock && t === REMOVED_CLAIMS_END) { quoting = false; return; }
    // Inside the block only checklist lines that say "Removed" are exempt.
    if (quoting && /^- \[[ x]\] Removed\b/.test(t)) return;
    for (const re of BANNED_CLAIMS) if (re.test(line)) hits.push({ line: i + 1, text: t, rule: String(re) });
  });
  if (allowRemovedClaimsBlock && quoting) hits.push({ line: text.split('\n').length, text: 'unclosed removed-claims block', rule: 'removed-claims' });
  return hits;
}

export function validate({ manifest, catalog, listings, root = ROOT }) {
  const errors = [];
  const ids = new Set();
  const catalogById = new Map((catalog.products ?? []).map((p) => [p.id, p]));
  for (const s of manifest.skus ?? []) {
    const at = `sku ${s.id}`;
    for (const k of ['id', 'name', 'kind', 'source', 'readiness', 'priceProposal', 'buyerJob', 'valueStack', 'honestLimits', 'channels']) {
      if (s[k] === undefined || s[k] === '') errors.push(`${at}: ${k} is required`);
    }
    if (ids.has(s.id)) errors.push(`${at}: duplicate id`);
    ids.add(s.id);
    if (!s.priceProposal?.basis) errors.push(`${at}: priceProposal.basis is required`);
    if (s.catalogRef) {
      const c = catalogById.get(s.catalogRef);
      if (!c) errors.push(`${at}: catalogRef ${s.catalogRef} not in products/catalog.json`);
      else if (c.price_cents / 100 !== s.priceProposal?.usd) errors.push(`${at}: price ${s.priceProposal?.usd} differs from catalog ${c.price_cents / 100}`);
    }
    const src = firstPath(s.source);
    if (src && !existsSync(join(root, src))) errors.push(`${at}: source ${src} does not exist`);
    if (s.delivery) {
      if (s.delivery.productPage && !/^\/kits\/[a-z0-9-]+$/.test(s.delivery.productPage)) errors.push(`${at}: delivery.productPage must be /kits/<slug>`);
      for (const r of [s.delivery.repo, ...(s.delivery.repos ?? [])].filter(Boolean)) {
        if (!/^Agentic-Income\/[a-z0-9-]+$/.test(r)) errors.push(`${at}: delivery repo "${r}" must be Agentic-Income/<name>`);
        else if (!existsSync(join(ROOT, 'kits', r.split('/')[1], 'package.json'))) errors.push(`${at}: delivery repo ${r} has no kits/${r.split('/')[1]} tree`);
      }
      if (!['private', 'public'].includes(s.delivery.visibility)) errors.push(`${at}: delivery.visibility must be private or public`);
      if (s.delivery.visibility === 'public' && s.priceProposal?.usd > 0) errors.push(`${at}: a paid SKU cannot ship from a public repo`);
    }
    for (const [ch, cfg] of Object.entries(s.channels ?? {})) {
      if (!CHANNEL_STATUS.has(cfg.status)) errors.push(`${at}: ${ch}.status "${cfg.status}" is not an allowed value`);
      if (cfg.status === 'draft — not listed') {
        if (UNREADY.test(s.readiness)) errors.push(`${at}: ${ch} has listing copy drafted but readiness is "${s.readiness}"`);
        const file = firstPath(cfg.listing).replace(/^listings\//, '');
        if (!file || !(file in listings)) errors.push(`${at}: ${ch}.listing ${cfg.listing} not found in products/storefronts/listings/`);
      }
    }
  }
  for (const s of manifest.skus ?? []) for (const inc of s.includes ?? []) if (!ids.has(inc)) errors.push(`sku ${s.id}: includes unknown sku ${inc}`);
  const placed = new Map();
  for (const rung of manifest.ladder ?? []) for (const id of rung.skus) {
    if (!ids.has(id)) errors.push(`ladder rung ${rung.rung}: unknown sku ${id}`);
    if (placed.has(id)) errors.push(`ladder: ${id} appears in rungs ${placed.get(id)} and ${rung.rung}`);
    placed.set(id, rung.rung);
  }
  for (const id of ids) if (!placed.has(id)) errors.push(`ladder: ${id} is on no rung`);
  // Files starting with _ document the rules (and so quote the banned phrases); they are not listing copy.
  for (const [file, text] of Object.entries(listings)) if (!file.startsWith('_')) for (const h of claimHits(text, { allowRemovedClaimsBlock: true })) errors.push(`listings/${file}:${h.line}: banned claim "${h.text}"`);
  return errors;
}

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

export function hashPayload(dir) {
  const files = walk(dir).filter((p) => !p.endsWith('MANIFEST.json')).sort();
  return Object.fromEntries(files.map((p) => [relative(dir, p).split('\\').join('/'), createHash('sha256').update(readFileSync(p)).digest('hex')]));
}

export function checkPayloadManifests(root = ROOT) {
  const errors = [];
  for (const rel of HASHED_PAYLOADS) {
    const dir = join(root, rel);
    const mf = join(dir, 'MANIFEST.json');
    if (!existsSync(mf)) { errors.push(`${rel}: MANIFEST.json missing (run with --write-manifests)`); continue; }
    const want = readJson(mf).files ?? {};
    const have = hashPayload(dir);
    for (const f of new Set([...Object.keys(want), ...Object.keys(have)])) {
      if (want[f] !== have[f]) errors.push(`${rel}: ${f} ${!want[f] ? 'not in MANIFEST.json' : !have[f] ? 'missing from payload' : 'hash mismatch'}`);
    }
  }
  return errors;
}

function main() {
  if (process.argv.includes('--write-manifests')) {
    for (const rel of HASHED_PAYLOADS) {
      const files = hashPayload(join(ROOT, rel));
      writeFileSync(join(ROOT, rel, 'MANIFEST.json'), `${JSON.stringify({ product: rel.split('/').pop(), algorithm: 'sha256', files }, null, 2)}\n`);
      console.log(`wrote ${rel}/MANIFEST.json (${Object.keys(files).length} files)`);
    }
  }
  const errors = [...validate(loadAll()), ...checkPayloadManifests()];
  if (errors.length) { for (const e of errors) console.error(`✗ ${e}`); process.exit(1); }
  console.log(`storefronts: ok (${loadAll().manifest.skus.length} skus)`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
