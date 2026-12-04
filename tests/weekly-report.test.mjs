import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isoWeek, validateSignals, registryDrift, buildReport } from '../scripts/weekly-report.mjs';

const good = { title: 'T', what: 'W', why: 'Y', call: 'watch', sourceUrl: 'https://example.com/x', sourceDate: '2026-12-01' };

test('iso week matches ISO-8601 numbering at year boundaries', () => {
  assert.equal(isoWeek(new Date('2026-12-04T00:00:00Z')), '2026-W49');
  assert.equal(isoWeek(new Date('2027-01-01T00:00:00Z')), '2026-W53');
  assert.equal(isoWeek(new Date('2025-12-29T00:00:00Z')), '2026-W01');
});

test('a signal without an https source is rejected', () => {
  const errs = validateSignals({ signals: [{ ...good, sourceUrl: 'http://example.com' }] });
  assert.ok(errs.some((e) => e.includes('https')));
});

test('a signal with income-promise language is rejected', () => {
  const errs = validateSignals({ signals: [{ ...good, why: 'Guaranteed returns every month' }] });
  assert.ok(errs.some((e) => e.includes('banned claim')));
});

test('more than five signals are rejected', () => {
  assert.ok(validateSignals({ signals: Array(6).fill(good) }).some((e) => e.includes('at most 5')));
});

test('registry drift buckets by verified date and ignores rows without a program', () => {
  const today = new Date('2026-12-04T00:00:00Z');
  const drift = registryDrift({ programs: [
    { tool: 'Old', hasProgram: true, verifiedAt: '2026-09-01' },
    { tool: 'Soon', hasProgram: true, verifiedAt: '2026-10-10' },
    { tool: 'Fresh', hasProgram: true, verifiedAt: '2026-11-30' },
    { tool: 'Never', hasProgram: true, verifiedAt: null },
    { tool: 'NoProgram', hasProgram: false, verifiedAt: null },
  ] }, today);
  assert.deepEqual(drift.overdue.map((r) => r.tool), ['Old']);
  assert.deepEqual(drift.dueSoon.map((r) => r.tool), ['Soon']);
  assert.deepEqual(drift.never.map((r) => r.tool), ['Never']);
});

test('an issue without a valid signals file is a draft and prints no signals', () => {
  const r = buildReport({ programs: { programs: [] }, supply: { rows: [] }, verification: { results: [] }, experiments: { experiments: [] }, signalsFile: null, today: new Date('2026-12-04T00:00:00Z') });
  assert.equal(r.status, 'draft');
  assert.ok(r.markdown.includes('does not ship'));
});

test('an issue with valid signals is ready and cites each source', () => {
  const r = buildReport({ programs: { programs: [] }, supply: { rows: [] }, verification: { results: [] }, experiments: { experiments: [] }, signalsFile: { signals: [good] }, today: new Date('2026-12-04T00:00:00Z') });
  assert.equal(r.status, 'ready');
  assert.ok(r.markdown.includes('Source: https://example.com/x (2026-12-01)'));
});
