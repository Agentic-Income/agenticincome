// The twelve-control security baseline as a checkable file.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scan } from './scan.mjs';
import { validateAll } from './skills.mjs';

const KIT = join(dirname(fileURLToPath(import.meta.url)), '..');

export function loadControls() {
  return JSON.parse(readFileSync(join(KIT, 'baseline', 'controls.json'), 'utf8')).controls;
}

export function emptyBaseline() {
  return {
    _comment: 'Fill status (pass | fail | todo) and evidence for each manual control. Auto controls are re-checked by `oas baseline` every run.',
    updatedAt: new Date().toISOString().slice(0, 10),
    controls: Object.fromEntries(loadControls().map((c) => [c.key, c.auto ? { status: 'auto' } : { status: 'todo', evidence: '' }])),
  };
}

export function runAutoChecks(root) {
  const findings = scan(root);
  const byControl = (n) => findings.filter((f) => f.control === n && f.severity === 'fail');
  const results = {
    'pipe-to-shell': byControl(1),
    secrets: byControl(3),
    'payment-rails': byControl(6),
  };
  const skillsDir = join(root, 'skills');
  const skillErrors = existsSync(skillsDir)
    ? validateAll(skillsDir).errors.filter((e) => /outbound_actions|human_gate|secrets/.test(e))
    : [];
  results['skills-outbound'] = skillErrors.map((e) => ({ file: 'skills/', line: 0, why: e }));
  return { results, warnings: findings.filter((f) => f.severity === 'warn') };
}

export function evaluate(root, baseline) {
  const controls = loadControls();
  const { results, warnings } = runAutoChecks(root);
  const rows = controls.map((c) => {
    if (c.auto) {
      const hits = results[c.auto] || [];
      return {
        ...c,
        status: hits.length ? 'fail' : 'pass',
        evidence: hits.length ? hits.map((h) => `${h.file}:${h.line} ${h.why}`).join('; ') : 'automatic check found nothing',
      };
    }
    const entry = baseline?.controls?.[c.key] || { status: 'todo' };
    const evidence = (entry.evidence || '').trim();
    let status = entry.status || 'todo';
    if (status === 'pass' && evidence.length < 10) status = 'todo'; // a pass needs written evidence
    return { ...c, status, evidence: evidence || '(no evidence written yet)' };
  });
  const passed = rows.filter((r) => r.status === 'pass').length;
  return { rows, passed, total: rows.length, ready: passed === rows.length, warnings };
}

export function renderReport(result, { date = new Date().toISOString().slice(0, 10) } = {}) {
  const icon = { pass: '✅', fail: '❌', todo: '⬜' };
  const lines = [
    `# Security baseline — ${date}`,
    '',
    `${result.passed} of ${result.total} controls pass. ${result.ready ? 'Ready to connect customers or money.' : 'Do not connect customer channels, browser sessions or anything financial until every control passes.'}`,
    '',
    '| # | Control | Status | Evidence |',
    '|---|---|---|---|',
    ...result.rows.map((r) => `| ${r.id} | ${r.title}${r.auto ? ' (auto)' : ''} | ${icon[r.status] || '⬜'} ${r.status} | ${String(r.evidence).replace(/\|/g, '\\|')} |`),
  ];
  if (result.warnings.length) {
    lines.push('', '## Warnings', '', ...result.warnings.map((w) => `- ${w.file}:${w.line} — ${w.why}`));
  }
  return lines.join('\n') + '\n';
}

export function readBaseline(path) {
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
}

export function writeBaseline(path, data) {
  writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
}
