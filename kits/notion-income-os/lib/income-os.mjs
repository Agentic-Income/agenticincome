// Notion Income OS: validate the CSVs against the schema and provision the
// whole workspace (8 databases, relations, formulas, rows) through the Notion API.
// Zero dependencies; `fetch` is injectable so everything is testable offline.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export function loadSchema(root = ROOT) {
  return JSON.parse(readFileSync(join(root, 'schema', 'income-os.json'), 'utf8'));
}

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
  return { header, records: body.map((r) => Object.fromEntries(header.map((h, i) => [h, (r[i] ?? '').trim()]))) };
}

export function loadCsv(db, root = ROOT) {
  return parseCsv(readFileSync(join(root, db.csv), 'utf8'));
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const isExample = (row) => Object.values(row).some((v) => /^EXAMPLE\b/.test(v));

export function validateDatabase(db, { header, records }) {
  const errs = [];
  const at = (m) => errs.push(`${db.name}: ${m}`);
  const props = db.properties;
  const writable = Object.entries(props).filter(([, p]) => p.type !== 'formula');
  for (const h of header) if (!(h in props)) at(`CSV column "${h}" is not in the schema`);
  for (const [name] of writable) if (!header.includes(name)) at(`schema property "${name}" has no CSV column`);
  if (!Object.values(props).some((p) => p.type === 'title')) at('no title property');
  records.forEach((row, i) => {
    const line = i + 2;
    for (const [name, p] of writable) {
      const v = row[name] ?? '';
      if (!v) {
        if (p.type === 'title' || p.required) at(`row ${line}: "${name}" is required`);
        continue;
      }
      if (p.type === 'select' && !p.options.includes(v)) at(`row ${line}: "${name}" value "${v}" is not one of ${p.options.join(' | ')}`);
      if (p.type === 'date' && !ISO_DATE.test(v)) at(`row ${line}: "${name}" must be YYYY-MM-DD, got "${v}"`);
      if (p.type === 'number' && Number.isNaN(Number(v)) && !isExample(row)) at(`row ${line}: "${name}" must be a number, got "${v}"`);
      if (p.type === 'url' && !/^https:\/\//.test(v)) at(`row ${line}: "${name}" must be an https URL`);
      if (p.type === 'checkbox' && !/^(yes|no|true|false|x|)$/i.test(v)) at(`row ${line}: "${name}" must be yes/no`);
    }
  });
  return errs;
}

export function validateAll(root = ROOT) {
  const schema = loadSchema(root);
  const errors = [];
  const keys = new Set();
  for (const db of schema.databases) {
    keys.add(db.key);
    for (const [n, p] of Object.entries(db.properties)) {
      if (p.type === 'relation' && !keys.has(p.to)) errors.push(`${db.name}: relation "${n}" points at "${p.to}", which must be created earlier in the list`);
    }
    errors.push(...validateDatabase(db, loadCsv(db, root)));
  }
  return { schema, errors };
}

// ---------- Notion payloads ----------

const text = (s) => [{ type: 'text', text: { content: String(s).slice(0, 2000) } }];

export function databasePayload(db, parentPageId, dbIds) {
  const properties = {};
  for (const [name, p] of Object.entries(db.properties)) {
    switch (p.type) {
      case 'title': properties[name] = { title: {} }; break;
      case 'rich_text': properties[name] = { rich_text: {} }; break;
      case 'number': properties[name] = { number: { format: p.format || 'number' } }; break;
      case 'date': properties[name] = { date: {} }; break;
      case 'url': properties[name] = { url: {} }; break;
      case 'checkbox': properties[name] = { checkbox: {} }; break;
      case 'select': properties[name] = { select: { options: p.options.map((o) => ({ name: o })) } }; break;
      case 'formula': properties[name] = { formula: { expression: p.expression } }; break;
      case 'relation':
        if (!dbIds[p.to]) throw new Error(`${db.name}.${name}: related database "${p.to}" not created yet`);
        properties[name] = { relation: { database_id: dbIds[p.to], single_property: {} } };
        break;
      default: throw new Error(`unknown property type ${p.type}`);
    }
  }
  return {
    parent: { type: 'page_id', page_id: parentPageId },
    icon: db.icon ? { type: 'emoji', emoji: db.icon } : undefined,
    title: text(db.name),
    properties,
  };
}

// lookups: { [dbKey]: Map(titleValue -> pageId) }
export function pageProperties(db, row, lookups, unresolved = []) {
  const out = {};
  for (const [name, p] of Object.entries(db.properties)) {
    const v = row[name] ?? '';
    if (p.type === 'formula' || v === '') continue;
    switch (p.type) {
      case 'title': out[name] = { title: text(v) }; break;
      case 'rich_text': out[name] = { rich_text: text(v) }; break;
      case 'number': { const n = Number(v); if (!Number.isNaN(n)) out[name] = { number: n }; else out[name] = undefined; break; }
      case 'date': out[name] = { date: { start: v } }; break;
      case 'url': out[name] = { url: v }; break;
      case 'checkbox': out[name] = { checkbox: /^(yes|true|x)$/i.test(v) }; break;
      case 'select': out[name] = { select: { name: v } }; break;
      case 'relation': {
        const ids = v.split(/\s*;\s*/).map((t) => lookups[p.to]?.get(t)).filter(Boolean);
        if (ids.length) out[name] = { relation: ids.map((id) => ({ id })) };
        else unresolved.push(`${db.name}.${name} = "${v}"`);
        break;
      }
    }
    if (out[name] === undefined) delete out[name];
  }
  return out;
}

const titleOf = (db) => Object.entries(db.properties).find(([, p]) => p.type === 'title')[0];

export async function provision({ token, parentPageId, fetchImpl = fetch, root = ROOT, includeExamples = true, log = () => {}, notionVersion }) {
  if (!token) throw new Error('NOTION_TOKEN is required (create an internal integration and share the parent page with it)');
  if (!/^[0-9a-f]{32}$/i.test(parentPageId.replace(/-/g, ''))) throw new Error('parent must be a Notion page ID (32 hex characters, dashes optional)');
  const { schema, errors } = validateAll(root);
  if (errors.length) throw new Error(`CSV validation failed:\n${errors.join('\n')}`);
  const version = notionVersion || schema.notionVersion;
  const call = async (path, body) => {
    const res = await fetchImpl(`https://api.notion.com/v1/${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Notion-Version': version, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(`Notion ${path} ${res.status}: ${data.message || JSON.stringify(data)}`);
    return data;
  };
  const dbIds = {};
  const lookups = {};
  const unresolved = [];
  let rows = 0;
  for (const db of schema.databases) {
    const created = await call('databases', databasePayload(db, parentPageId, dbIds));
    dbIds[db.key] = created.id;
    log(`database ${db.name} → ${created.url || created.id}`);
    lookups[db.key] = new Map();
    const title = titleOf(db);
    for (const row of loadCsv(db, root).records) {
      if (!includeExamples && isExample(row)) continue;
      const page = await call('pages', { parent: { database_id: created.id }, properties: pageProperties(db, row, lookups, unresolved) });
      lookups[db.key].set(row[title], page.id);
      rows++;
    }
  }
  return { databases: dbIds, rows, unresolved };
}
