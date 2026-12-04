import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, validateAll, validateDatabase, loadSchema, databasePayload, pageProperties, provision, parseCsv } from '../lib/income-os.mjs';
import { verifyManifest } from '../lib/manifest.mjs';

test('every shipped CSV matches the schema', () => {
  assert.deepEqual(validateAll().errors, []);
});

test('MANIFEST.json matches the files on disk', () => {
  assert.deepEqual(verifyManifest(ROOT).problems, []);
});

test('a select value outside the options fails', () => {
  const db = loadSchema().databases.find((d) => d.key === 'streams');
  const csv = parseCsv('Name,Archetype,Stage,Owner,Hours per week (floor),First dollar target date,Kill rule,Kill review date,Proof grade,Notes\nX,Other,Scaling,Me,3,2027-01-01,r,2027-02-01,none yet,\n');
  assert.match(validateDatabase(db, csv).join('\n'), /Stage.*Scaling/);
});

test('a payer without a non-affiliate alternative fails', () => {
  const db = loadSchema().databases.find((d) => d.key === 'payers');
  const csv = parseCsv('Tool,Has program,Stated terms (verbatim),Recurring,Source URL,Verified on,Re-verify by,Non-affiliate alternative,Disclosure placed\nT,Yes,terms,12 months,https://t.example,2026-12-01,,,Yes\n');
  assert.match(validateDatabase(db, csv).join('\n'), /Non-affiliate alternative.*required/);
});

test('database payload carries formulas and relations to earlier databases', () => {
  const schema = loadSchema();
  const streams = databasePayload(schema.databases[0], 'p', {});
  assert.match(streams.properties['Kill review due'].formula.expression, /Days to kill review/);
  const exp = databasePayload(schema.databases.find((d) => d.key === 'experiments'), 'p', { streams: 'S1' });
  assert.equal(exp.properties.Stream.relation.database_id, 'S1');
  assert.throws(() => databasePayload(schema.databases.find((d) => d.key === 'experiments'), 'p', {}), /not created yet/);
});

test('page properties map types and resolve relations by title', () => {
  const db = loadSchema().databases.find((d) => d.key === 'experiments');
  const unresolved = [];
  const props = pageProperties(db, { Name: 'E', Stream: 'S', Start: '2026-12-15', Status: 'Running', 'Receipt link': '' }, { streams: new Map([['S', 'page-s']]) }, unresolved);
  assert.deepEqual(props.Stream, { relation: [{ id: 'page-s' }] });
  assert.deepEqual(props.Start, { date: { start: '2026-12-15' } });
  assert.equal(props['Receipt link'], undefined);
  pageProperties(db, { Name: 'E', Stream: 'Missing' }, { streams: new Map() }, unresolved);
  assert.equal(unresolved.length, 1);
});

test('provision creates 8 databases in order and every row, against a fake Notion API', async () => {
  const calls = [];
  let n = 0;
  const fakeFetch = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push({ path: url.replace('https://api.notion.com/v1/', ''), body, headers: init.headers });
    return { ok: true, status: 200, json: async () => ({ id: `id-${++n}`, url: `https://notion.so/id-${n}` }) };
  };
  const r = await provision({ token: 'secret_test', parentPageId: '0123456789abcdef0123456789abcdef', fetchImpl: fakeFetch });
  const dbCalls = calls.filter((c) => c.path === 'databases');
  assert.equal(dbCalls.length, 8);
  assert.equal(dbCalls[0].body.title[0].text.content, 'Streams');
  assert.equal(calls[0].headers['Notion-Version'], '2022-06-28');
  assert.ok(r.rows >= 8);
  const expRow = calls.find((c) => c.path === 'pages' && c.body.properties.Hypothesis);
  assert.ok(expRow.body.properties.Stream.relation[0].id.startsWith('id-'));
});

test('provision refuses without a token or with a malformed parent, and on invalid CSVs', async () => {
  await assert.rejects(provision({ token: '', parentPageId: '0123456789abcdef0123456789abcdef' }), /NOTION_TOKEN/);
  await assert.rejects(provision({ token: 't', parentPageId: 'nope' }), /page ID/);
  const tmp = mkdtempSync(join(tmpdir(), 'nos-'));
  cpSync(ROOT, tmp, { recursive: true });
  const f = join(tmp, 'csv', 'streams.csv');
  writeFileSync(f, readFileSync(f, 'utf8').replace('Building', 'Scaling'));
  await assert.rejects(provision({ token: 't', parentPageId: '0123456789abcdef0123456789abcdef', root: tmp, fetchImpl: async () => { throw new Error('should not call'); } }), /validation failed/);
});
