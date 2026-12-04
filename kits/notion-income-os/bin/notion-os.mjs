#!/usr/bin/env node
// notion-os — validate and provision the Notion Income OS workspace.
import { validateAll, loadSchema, databasePayload, provision } from '../lib/income-os.mjs';

const [cmd, ...rest] = process.argv.slice(2);
const arg = (name) => {
  const i = rest.indexOf(`--${name}`);
  if (i === -1) return undefined;
  const v = rest[i + 1];
  return v && !v.startsWith('--') ? v : true;
};

const HELP = `notion-os <command>

  validate                         Check every CSV against schema/income-os.json
  plan                             Print the databases, properties and relations that provision would create
  provision --parent <page-id> [--no-examples]
                                   Create all eight databases, relations, formulas and rows in Notion.
                                   Needs NOTION_TOKEN (an internal integration shared with the parent page).
`;

let code = 0;
switch (cmd) {
  case 'validate': {
    const { schema, errors } = validateAll();
    if (errors.length) { errors.forEach((e) => console.error(`✗ ${e}`)); code = 1; }
    else console.log(`✓ ${schema.databases.length} databases, every CSV matches the schema`);
    break;
  }
  case 'plan': {
    const schema = loadSchema();
    const ids = Object.fromEntries(schema.databases.map((d) => [d.key, `<${d.key}-id>`]));
    for (const db of schema.databases) {
      const p = databasePayload(db, '<parent-page>', ids);
      const kinds = Object.entries(p.properties).map(([n, v]) => `${n}:${Object.keys(v)[0]}`);
      console.log(`${db.icon} ${db.name}\n  ${kinds.join(' · ')}`);
    }
    break;
  }
  case 'provision': {
    const parent = arg('parent');
    if (!parent || parent === true) { console.error('provision needs --parent <page-id>'); code = 2; break; }
    try {
      const r = await provision({
        token: process.env.NOTION_TOKEN,
        parentPageId: String(parent),
        includeExamples: !arg('no-examples'),
        log: (m) => console.log(m),
      });
      console.log(`\n✓ ${Object.keys(r.databases).length} databases, ${r.rows} rows`);
      if (r.unresolved.length) console.log(`Relations left empty (no matching row):\n  ${r.unresolved.join('\n  ')}`);
      console.log('\nNext: add the dashboard views from docs/01-build-guide.md step 5 (the API cannot create linked views).');
    } catch (e) { console.error(`✗ ${e.message}`); code = 1; }
    break;
  }
  default:
    console.log(HELP);
    if (cmd && cmd !== 'help' && cmd !== '--help') code = 2;
}
process.exitCode = code;
