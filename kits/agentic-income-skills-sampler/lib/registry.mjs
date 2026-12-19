// Deterministic first pass of the registry-drift skill: which payer/affiliate
// rows are past their re-verification window, and which were never verified.

const DATE_FIELDS = ['commissionVerifiedAt', 'verifiedAt', 'Verified on', 'verified_on', 'verifiedOn'];
const NAME_FIELDS = ['tool', 'Tool', 'name', 'Name', 'program'];
const SOURCE_FIELDS = ['commissionSourceUrl', 'sourceUrl', 'Source URL', 'source_url'];

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((v) => v !== '')) rows.push(row);
      row = [];
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); if (row.some((v) => v !== '')) rows.push(row); }
  const [header = [], ...body] = rows;
  return { header, records: body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? '']))) };
}

export function loadEntries(text, filename = '') {
  if (filename.endsWith('.csv')) return parseCsv(text).records;
  const data = JSON.parse(text);
  if (Array.isArray(data)) return data;
  for (const key of ['programs', 'payers', 'entries', 'items']) if (Array.isArray(data[key])) return data[key];
  throw new Error('registry JSON must be an array or have a programs/payers/entries/items array');
}

const pick = (obj, fields) => fields.map((f) => obj[f]).find((v) => v !== undefined && v !== null && v !== '');

export function findDrift(entries, { now = new Date(), windowDays = 60 } = {}) {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const overdue = [];
  const neverVerified = [];
  const fresh = [];
  const missingSource = [];
  for (const e of entries) {
    const name = pick(e, NAME_FIELDS) ?? '(unnamed)';
    const source = pick(e, SOURCE_FIELDS);
    const raw = pick(e, DATE_FIELDS);
    if (!source) missingSource.push({ name });
    const t = raw ? Date.parse(`${String(raw).slice(0, 10)}T00:00:00Z`) : NaN;
    if (Number.isNaN(t)) { neverVerified.push({ name, source: source ?? null }); continue; }
    const days = Math.floor((today - t) / 86_400_000);
    (days > windowDays ? overdue : fresh).push({ name, verifiedOn: String(raw).slice(0, 10), days, source: source ?? null });
  }
  overdue.sort((a, b) => b.days - a.days);
  return { windowDays, overdue, neverVerified, fresh, missingSource };
}

export function driftReport(r, { date = new Date().toISOString().slice(0, 10) } = {}) {
  const lines = [`# Registry drift — ${date} (window ${r.windowDays} days)`, '', 'Draft for a human. Nothing in the registry was changed.', ''];
  lines.push(`## Overdue (${r.overdue.length})`, '', '| Name | Verified on | Days | Source |', '|---|---|---|---|');
  for (const o of r.overdue) lines.push(`| ${o.name} | ${o.verifiedOn} | ${o.days} | ${o.source ?? 'missing'} |`);
  lines.push('', `## Never verified (${r.neverVerified.length})`, '');
  for (const n of r.neverVerified) lines.push(`- ${n.name}${n.source ? ` — ${n.source}` : ' — no source URL'}`);
  lines.push('', `## Fresh (${r.fresh.length})`, '');
  return lines.join('\n') + '\n';
}
