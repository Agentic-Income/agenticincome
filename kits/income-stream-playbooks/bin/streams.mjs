#!/usr/bin/env node
// streams — score a stream before you start it, and compare net per sale across channels.
import { readFileSync, copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, scoreStream, netPerSale } from '../lib/streams.mjs';

const [cmd, ...rest] = process.argv.slice(2);
const arg = (n, d) => { const i = rest.indexOf(`--${n}`); return i === -1 ? d : rest[i + 1]; };
let code = 0;

switch (cmd) {
  case 'new': {
    const out = rest[0] || 'my-stream.json';
    if (existsSync(out)) { console.error(`${out} exists`); code = 1; break; }
    copyFileSync(join(ROOT, 'data', 'scorecard.template.json'), out);
    console.log(`wrote ${out} — fill the kill rule first, then score each factor 0-3 (docs/00-stream-scorecard.md)`);
    break;
  }
  case 'score': {
    const file = rest[0];
    if (!file) { console.error('score needs a scorecard file (create one with: streams new)'); code = 2; break; }
    const r = scoreStream(JSON.parse(readFileSync(file, 'utf8')));
    if (!r.ok) { r.problems.forEach((p) => console.error(`✗ ${p}`)); code = 1; break; }
    console.log(`${r.stream}\n  score ${r.total}/${r.max}${r.hasKillRule ? '' : ` (raw ${r.raw})`}\n  ${r.verdict}\n  weakest: ${r.weakest.join(', ')}`);
    break;
  }
  case 'fees': {
    const price = Number(arg('price'));
    const share = Number(arg('affiliate', 0));
    try {
      const rows = netPerSale({ price, affiliateShare: share });
      console.log(`Net per $${price} sale${share ? ` with a ${share * 100}% affiliate share` : ''}\n`);
      console.log('| Channel | Fees | Affiliate | Net | Keep | Source (verified) |\n|---|---|---|---|---|---|');
      for (const r of rows) console.log(`| ${r.channel} | $${r.fees.toFixed(2)} | $${r.affiliate.toFixed(2)} | $${r.net.toFixed(2)} | ${r.keep}% | ${r.source} (${r.verifiedOn}) |`);
    } catch (e) { console.error(`✗ ${e.message}`); code = 2; }
    break;
  }
  default:
    console.log(`streams <command>

  new [file]                        Write a blank scorecard (default my-stream.json)
  score <file>                      Score it: under 12 don't start, 12-17 start with the kill rule, 18+ start
  fees --price 29 [--affiliate 0.4] Net per sale on Whop, Gumroad, Polar and Notion, with sources
`);
    if (cmd && cmd !== 'help' && cmd !== '--help') code = 2;
}
process.exitCode = code;
