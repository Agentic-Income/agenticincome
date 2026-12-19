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

test('legacy Whop store phrases are banned outside the removed-claims block', () => {
  for (const line of [
    'Build AI agents that generate passive income.',
    'Runs with minimal ongoing effort.',
    'Your path to financial independence.',
    'Includes lifetime updates.',
    '$97 — Save 20%',
    'Was ~~$121.25~~ now $97',
  ]) assert.ok(claimHits(line).length > 0, line);
  const doc = [
    'Generates passive income.',
    '<!-- removed-claims:start -->',
    '- [ ] Removed "financial independence": outcome promise.',
    'Save 20% today',
    '<!-- removed-claims:end -->',
    'Lifetime updates included.',
  ].join('\n');
  assert.deepEqual(claimHits(doc, { allowRemovedClaimsBlock: true }).map((h) => h.line), [1, 4, 6]);
  assert.equal(claimHits(doc).length, 4, 'without the option, the block is scanned too');
  assert.ok(claimHits('<!-- removed-claims:start -->\n- [ ] Removed "save 20%"', { allowRemovedClaimsBlock: true }).some((h) => h.rule === 'removed-claims'));
});

test('the Whop store profile draft is scanned and passes', () => {
  const { listings } = loadAll();
  assert.ok('whop-store-profile.md' in listings);
  const text = listings['whop-store-profile.md'];
  assert.match(text, /Recommendation: retire it/);
  assert.deepEqual(claimHits(text, { allowRemovedClaimsBlock: true }), []);
  assert.ok(claimHits(text).length >= 5, 'the removed-claims checklist quotes the live copy');
});
