import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadAll, validate, claimHits, checkPayloadManifests } from '../scripts/storefronts-validate.mjs';

const fresh = () => structuredClone(loadAll());

test('committed storefront manifest validates', () => {
  assert.deepEqual(validate(loadAll()), []);
});

test('committed kit payloads match their SHA-256 manifests', () => {
  assert.deepEqual(checkPayloadManifests(), []);
});

test('a catalog price drift is rejected', () => {
  const d = fresh();
  d.manifest.skus.find((s) => s.id === 'blueprint').priceProposal.usd = 1;
  assert.ok(validate(d).some((e) => e.includes('differs from catalog')));
});

test('drafting listing copy for an unready sku is rejected', () => {
  const d = fresh();
  const s = d.manifest.skus.find((x) => x.id === 'agent-team-pro');
  s.channels.whop = { status: 'draft — not listed', listing: 'listings/catalog-crossposts.md' };
  assert.ok(validate(d).some((e) => e.includes('readiness is')));
});

test('an unknown channel status is rejected', () => {
  const d = fresh();
  d.manifest.skus[0].channels.whop.status = 'live';
  assert.ok(validate(d).some((e) => e.includes('not an allowed value')));
});

test('a sku on no ladder rung is rejected', () => {
  const d = fresh();
  d.manifest.ladder = d.manifest.ladder.map((r) => ({ ...r, skus: r.skus.filter((id) => id !== 'notion-income-os') }));
  assert.ok(validate(d).some((e) => e.includes('notion-income-os is on no rung')));
});

test('income-promise copy in a listing is rejected', () => {
  const d = fresh();
  d.listings['notion-income-os.md'] += '\nEarn $5,000 a month with this template.\n';
  assert.ok(validate(d).some((e) => e.includes('banned claim')));
});

test('honest negations are not flagged', () => {
  assert.deepEqual(claimHits('No income figures, screenshots or testimonials. No outcome guarantees.'), []);
});
