// The deterministic halves of claims-gate, registry-drift and listing-qa,
// tested against the cases in each skill's eval.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lintClaims } from '../lib/claims.mjs';
import { findDrift, loadEntries, parseCsv } from '../lib/registry.mjs';
import { checkListing } from '../lib/listing.mjs';

test('claims-gate eval 1: "passive income on autopilot" fails gate 1', () => {
  const r = lintClaims('Earn passive income on autopilot');
  assert.equal(r.verdict, 'fail');
  assert.ok(r.findings.some((f) => f.gate === 1));
});

test('claims-gate eval 2: unsourced fee figure warns on gate 2', () => {
  const r = lintClaims('Whop charges 2.7% + $0.30');
  assert.equal(r.verdict, 'warn');
  assert.ok(r.findings.some((f) => f.gate === 2));
});

test('claims-gate eval 3: clean, sourced copy passes', () => {
  const r = lintClaims('Whop charges 2.7% + $0.30 per sale (https://docs.whop.com/fees, checked 2026-10-25).\nThe kit installs six skills.');
  assert.equal(r.verdict, 'pass');
});

test('claims-gate: income-rate and return claims fail', () => {
  assert.equal(lintClaims('Make $5k/month with agents').verdict, 'fail');
  assert.equal(lintClaims('Bots that return 12% ROI').verdict, 'fail');
  assert.equal(lintClaims('Results guaranteed').verdict, 'fail');
});

test('claims-gate: rules that quote a banned phrase are not flagged', () => {
  assert.notEqual(lintClaims("Never write 'passive income' in a listing.").verdict, 'fail');
});

test('claims-gate: code fences are ignored and slop warns', () => {
  assert.equal(lintClaims('```\nguaranteed\n```').verdict, 'pass');
  assert.ok(lintClaims('This will unlock your workflow').findings.some((f) => f.gate === 4));
});

const NOW = new Date('2026-12-04T12:00:00Z');

test('registry-drift eval 1: row verified 90 days ago with window 60 is overdue with days=90', () => {
  const r = findDrift([{ tool: 'A', verifiedAt: '2026-09-05', sourceUrl: 'https://a.example' }], { now: NOW, windowDays: 60 });
  assert.equal(r.overdue.length, 1);
  assert.equal(r.overdue[0].days, 90);
});

test('registry-drift eval 2: row with no verified date is never verified, not fresh', () => {
  const r = findDrift([{ tool: 'B' }], { now: NOW });
  assert.equal(r.neverVerified.length, 1);
  assert.equal(r.fresh.length, 0);
  assert.equal(r.missingSource.length, 1);
});

test('registry-drift reads programs.json shape and CSV', () => {
  const json = loadEntries(JSON.stringify({ programs: [{ tool: 'C', commissionVerifiedAt: '2026-12-01' }] }), 'p.json');
  assert.equal(findDrift(json, { now: NOW }).fresh.length, 1);
  const csv = parseCsv('Tool,Verified on,Source URL\n"Tool, Inc",2026-01-01,https://x.example\n');
  assert.equal(csv.records[0].Tool, 'Tool, Inc');
  assert.equal(findDrift(csv.records, { now: NOW }).overdue.length, 1);
});

const manifest = {
  skus: [
    { id: 'kit', name: 'Notion Income OS', priceProposal: { usd: 49 }, readiness: 'payload complete' },
    { id: 'wip', name: 'Agent Team Pro', priceProposal: { usd: 129 }, readiness: 'payload not assembled — do not list' },
    { id: 'free', name: 'Skill sampler', priceProposal: { usd: 0 }, readiness: 'payload complete' },
  ],
};

test('listing-qa eval 1: "make $5k/month" fails on claims', () => {
  const r = checkListing({ manifest, skuId: 'kit', listingText: 'Notion Income OS — $49. Make $5k/month. 30-day refund.' });
  assert.equal(r.checks.find((c) => c.check === 'claims').verdict, 'fail');
});

test('listing-qa eval 2: price $39 vs manifest $49 fails naming both values', () => {
  const r = checkListing({ manifest, skuId: 'kit', listingText: 'Notion Income OS — $39. 30-day refund.' });
  const c = r.checks.find((x) => x.check === 'price parity');
  assert.equal(c.verdict, 'fail');
  assert.match(c.detail, /\$49/);
  assert.match(c.detail, /\$39/);
});

test('listing-qa eval 3: readiness "payload not assembled" fails', () => {
  const r = checkListing({ manifest, skuId: 'wip', listingText: 'Agent Team Pro $129, refund 30 days' });
  assert.equal(r.checks.find((c) => c.check === 'readiness').verdict, 'fail');
});

test('listing-qa: undisclosed affiliate link fails; disclosed passes; free SKU passes', () => {
  const bad = checkListing({ manifest, skuId: 'kit', listingText: 'Notion Income OS $49, refund 30 days\nTry https://tool.example/?ref=abc' });
  assert.equal(bad.verdict, 'fail');
  const good = checkListing({ manifest, skuId: 'kit', listingText: 'Notion Income OS $49, refund 30 days\nAffiliate link (we earn a commission): https://tool.example/?ref=abc' });
  assert.equal(good.verdict, 'pass');
  assert.equal(checkListing({ manifest, skuId: 'free', listingText: 'Skill sampler — free' }).verdict, 'pass');
});

test('claims-gate: negated promises pass, own prices pass', () => {
  assert.notEqual(lintClaims('No revenue or traffic guarantees.').verdict, 'fail');
  assert.equal(lintClaims('The full pack ($29) adds three skills.').verdict, 'pass');
});

test('claims-gate: a price ladder with a monthly membership is not an income claim', () => {
  assert.notEqual(lintClaims('Free proof → $29 kit → $49/mo membership').verdict, 'fail');
  assert.equal(lintClaims('Make $5k/month with this kit').verdict, 'fail');
});
