#!/usr/bin/env node
// Generates one issue of Agentic Income Weekly from repo data.
// Deterministic sections come from data/programs.json and vault/*.json; the signals section comes from
// products/agentic-income-weekly/signals/<week>.json (written by the weekly-brief skill). An issue is
// marked "ready" only when every signal has an https source and an ISO date; otherwise it is a draft.
// Usage: node scripts/weekly-report.mjs [--date YYYY-MM-DD] [--stdout]
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WEEKLY = join(ROOT, 'products', 'agentic-income-weekly');
export const REVERIFY_WINDOW_DAYS = 60;
const DAY = 86_400_000;

export function isoWeek(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dow = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dow);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d - yearStart) / DAY + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const CALLS = new Set(['do', 'watch', 'ignore']);
const BANNED = /\b(guarantee[ds]?|passive income on autopilot|risk[- ]free|get rich|replace your (salary|income))\b/i;

export function validateSignals(file) {
  const errors = [];
  if (!file || !Array.isArray(file.signals)) return ['signals file missing or has no signals array'];
  if (file.signals.length > 5) errors.push(`at most 5 signals, got ${file.signals.length}`);
  file.signals.forEach((s, i) => {
    const at = `signal ${i + 1}`;
    for (const k of ['title', 'what', 'why']) if (!s[k] || typeof s[k] !== 'string') errors.push(`${at}: ${k} is required`);
    if (!/^https:\/\//.test(s.sourceUrl ?? '')) errors.push(`${at}: sourceUrl must be https`);
    if (!ISO_DATE.test(s.sourceDate ?? '')) errors.push(`${at}: sourceDate must be YYYY-MM-DD`);
    if (!CALLS.has(s.call)) errors.push(`${at}: call must be do, watch or ignore`);
    const text = `${s.title ?? ''} ${s.what ?? ''} ${s.why ?? ''}`;
    if (BANNED.test(text)) errors.push(`${at}: banned claim language`);
  });
  return errors;
}

function daysSince(dateStr, today) {
  if (!dateStr || !ISO_DATE.test(dateStr)) return null;
  return Math.floor((today - new Date(`${dateStr}T00:00:00Z`)) / DAY);
}

export function registryDrift(programs, today, window = REVERIFY_WINDOW_DAYS) {
  const rows = (programs?.programs ?? []).filter((p) => p.hasProgram);
  const out = { overdue: [], dueSoon: [], never: [] };
  for (const p of rows) {
    const verified = p.commissionVerifiedAt ?? p.verifiedAt;
    const age = daysSince(verified, today);
    const row = { tool: p.tool, terms: p.commission ?? 'not stated', verified: verified ?? null, age, source: p.commissionSourceUrl ?? null };
    if (age === null) out.never.push(row);
    else if (age > window) out.overdue.push(row);
    else if (age > window - 14) out.dueSoon.push(row);
  }
  for (const k of Object.keys(out)) out[k].sort((a, b) => (b.age ?? 1e9) - (a.age ?? 1e9) || a.tool.localeCompare(b.tool));
  return out;
}

export function feeWatch(supply) {
  return (supply?.rows ?? [])
    .filter((r) => r.category === 'payments' || r.category === 'agent-payments')
    .map((r) => ({ id: r.id, vendor: r.vendor, text: r.priceText, retrievedAt: r.retrievedAt, sourceUrl: r.sourceUrl }));
}

export function sourceHealth(verification) {
  const results = verification?.results ?? [];
  const confirmed = results.filter((r) => r.verdict === 'number-found' || r.verdict === 'reviewer-confirmed').length;
  const attention = results.filter((r) => ['number-missing', 'no-number'].includes(r.verdict));
  return { checkedAt: verification?.checkedAt ?? null, total: results.length, confirmed, attention };
}

const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');

export function buildReport({ programs, supply, verification, experiments, signalsFile, today }) {
  const week = isoWeek(today);
  const date = today.toISOString().slice(0, 10);
  const signalErrors = signalsFile ? validateSignals(signalsFile) : ['no signals file for this week'];
  const status = signalErrors.length === 0 ? 'ready' : 'draft';
  const drift = registryDrift(programs, today);
  const fees = feeWatch(supply);
  const health = sourceHealth(verification);
  const running = (experiments?.experiments ?? []).filter((e) => e.status === 'running');
  const proposed = (experiments?.experiments ?? []).filter((e) => e.status === 'proposed');

  const L = [];
  L.push(`# Agentic Income Weekly — ${week}`, '');
  L.push(`Generated ${date} by \`scripts/weekly-report.mjs\` · status: **${status}**`, '');
  L.push('Every number below links to its source and date. No income claims, no screenshots — the ledger is the product.', '');

  L.push('## 1. Signals', '');
  if (status === 'ready') {
    for (const s of signalsFile.signals) {
      L.push(`### ${s.title} — **${s.call}**`, '', s.what, '', `Why it matters: ${s.why}`, '', `Source: ${s.sourceUrl} (${s.sourceDate})`, '');
    }
  } else {
    L.push('> Draft: this section does not ship until the weekly-brief skill writes a valid signals file.', '');
    for (const e of signalErrors) L.push(`- ${e}`);
    L.push('');
  }

  L.push('## 2. Registry drift', '');
  L.push(`Payer terms past the ${REVERIFY_WINDOW_DAYS}-day re-verification window. Do not publish a page naming these terms until they are re-checked.`, '');
  const table = (rows) => {
    if (!rows.length) return ['_None._', ''];
    return ['| Tool | Stated terms | Verified | Days | Source |', '|---|---|---|---|---|',
      ...rows.map((r) => `| ${esc(r.tool)} | ${esc(r.terms)} | ${r.verified ?? 'never'} | ${r.age ?? '—'} | ${r.source ?? '—'} |`), ''];
  };
  L.push(`**Overdue (${drift.overdue.length})**`, '', ...table(drift.overdue));
  L.push(`**Due within 14 days (${drift.dueSoon.length})**`, '', ...table(drift.dueSoon));
  L.push(`**Never verified (${drift.never.length})**`, '', ...table(drift.never));

  L.push('## 3. Fee watch', '');
  L.push('Selling-platform and agent-payment terms as last read from official pages. Re-check any row older than 60 days before a pricing decision.', '');
  L.push('| Vendor | Terms | Read on | Days | Source |', '|---|---|---|---|---|');
  for (const f of fees) L.push(`| ${esc(f.vendor)} | ${esc(f.text)} | ${f.retrievedAt} | ${daysSince(f.retrievedAt, today) ?? '—'} | ${f.sourceUrl} |`);
  L.push('');

  L.push('## 4. Source health', '');
  L.push(`Last full re-fetch: ${health.checkedAt ?? 'never'}. ${health.confirmed} of ${health.total} vault rows confirmed against their own source page.`, '');
  if (health.attention.length) {
    L.push('Rows whose source no longer shows the stated number (fix or withdraw before public use):', '');
    for (const r of health.attention) L.push(`- \`${r.file}/${r.id}\` — ${r.verdict} — ${r.url}`);
    L.push('');
  }

  L.push('## 5. Experiments', '');
  L.push(`${running.length} running, ${proposed.length} proposed. A result appears here only with a receipt.`, '');
  for (const e of running) L.push(`- **${esc(e.title ?? e.id)}** — running`);
  if (!running.length && proposed.length) L.push(`Next to start: **${esc(proposed[0].title ?? proposed[0].id)}** (\`${proposed[0].id}\`).`);
  L.push('');

  L.push('## 6. Build of the week (Lab members)', '');
  L.push('One concrete build tied to a playbook in `products/income-stream-playbooks/`, posted in the Lab with its files. Not included in the free edition.', '');

  L.push('---', '', 'Agentic Income Weekly is free. It is education and sourced reporting, not financial, legal or tax advice.', '');
  return { week, status, signalErrors, markdown: L.join('\n') };
}

function readJson(p) { return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null; }

function main() {
  const args = process.argv.slice(2);
  const dateArg = args.includes('--date') ? args[args.indexOf('--date') + 1] : null;
  const today = dateArg ? new Date(`${dateArg}T00:00:00Z`) : new Date();
  if (Number.isNaN(today.getTime())) { console.error('invalid --date'); process.exit(2); }
  const week = isoWeek(today);
  const report = buildReport({
    programs: readJson(join(ROOT, 'data', 'programs.json')),
    supply: readJson(join(ROOT, 'vault', 'supply-chain.json')),
    verification: readJson(join(ROOT, 'vault', 'verification.json')),
    experiments: readJson(join(ROOT, 'vault', 'experiments.json')),
    signalsFile: readJson(join(WEEKLY, 'signals', `${week}.json`)),
    today,
  });
  if (args.includes('--stdout')) { process.stdout.write(report.markdown); return; }
  mkdirSync(join(WEEKLY, 'issues'), { recursive: true });
  const out = join(WEEKLY, 'issues', `${week}.md`);
  writeFileSync(out, report.markdown);
  console.log(`${report.status}: ${out}`);
  for (const e of report.signalErrors) console.log(`  - ${e}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
