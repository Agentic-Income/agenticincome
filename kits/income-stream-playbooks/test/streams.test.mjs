import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, scoreStream, netPerSale, loadFees } from '../lib/streams.mjs';
import { lintClaims } from '../lib/claims.mjs';
import { verifyManifest } from '../lib/manifest.mjs';

const card = (n, killRule = 'Fewer than 10 waitlist signups in 21 days') => ({
  stream: 'Test', killRule, scores: Object.fromEntries(['buyerJobClarity', 'proofIn30Days', 'laborFloorFits', 'distribution', 'feeStack', 'regulatoryExposure', 'agentLeverage', 'compounding'].map((k) => [k, n])),
});

test('scorecard thresholds follow docs/00-stream-scorecard.md', () => {
  assert.equal(scoreStream(card(1)).verdict, "Don't start."); // 8
  assert.match(scoreStream(card(2)).verdict, /kill rule written first/); // 16
  assert.equal(scoreStream(card(3)).verdict, 'Start this week.'); // 24
});

test('no kill rule (or the template text) scores 0', () => {
  assert.equal(scoreStream(card(3, '')).total, 0);
  assert.equal(scoreStream(card(3, 'One sentence, one metric, one threshold — written before you score the last line')).total, 0);
});

test('out-of-range scores are rejected', () => {
  const c = card(2); c.scores.feeStack = 4;
  assert.equal(scoreStream(c).ok, false);
});

test('net per sale matches the worked Whop example in the digital product chapter ($29 → $27.92)', () => {
  const whop = netPerSale({ price: 29 }).find((r) => r.channel === 'Whop direct');
  assert.equal(whop.net, 27.92);
});

test('affiliate share is subtracted and every fee row has an https source and date', () => {
  const r = netPerSale({ price: 49, affiliateShare: 0.4 }).find((x) => x.channel === 'Whop direct');
  assert.equal(r.affiliate, 19.6);
  for (const c of loadFees()) {
    assert.match(c.sourceUrl, /^https:\/\//);
    assert.match(c.verifiedOn, /^\d{4}-\d{2}-\d{2}$/);
  }
});

test('no chapter makes a regulated income or return promise', () => {
  for (const f of readdirSync(join(ROOT, 'docs'))) {
    const r = lintClaims(readFileSync(join(ROOT, 'docs', f), 'utf8'));
    assert.deepEqual(r.findings.filter((x) => x.gate === 1).map((x) => `${f}:${x.line} ${x.match}`), []);
  }
});

test('MANIFEST.json matches the files on disk', () => {
  assert.deepEqual(verifyManifest(ROOT).problems, []);
});
