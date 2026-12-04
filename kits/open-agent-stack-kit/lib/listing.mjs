// Deterministic first pass of the listing-qa skill: price parity, readiness,
// claims and affiliate disclosure for one SKU's listing copy.
import { lintClaims } from './claims.mjs';

const AFFILIATE_LINK = /https?:\/\/\S*([?&](ref|via|aff|affiliate|a_aid|tag)=|utm_medium=affiliate)/i;
const DISCLOSURE = /\b(affiliate|commission|compensated|disclos|we earn|paid link|sponsored)\b/i;
const NOT_READY = /not assembled|planned|not for sale|do not list/i;

export function findSku(manifest, skuId) {
  const sku = (manifest.skus || []).find((s) => s.id === skuId);
  if (!sku) throw new Error(`SKU "${skuId}" not found in manifest`);
  return sku;
}

export function checkListing({ manifest, skuId, listingText }) {
  const sku = findSku(manifest, skuId);
  const checks = [];
  const add = (check, ok, detail) => checks.push({ check, verdict: ok ? 'pass' : 'fail', detail });

  const price = sku.priceProposal?.usd;
  if (typeof price === 'number') {
    const prices = [...listingText.matchAll(/\$\s?(\d[\d,]*(?:\.\d+)?)/g)].map((m) => Number(m[1].replace(/,/g, '')));
    const free = price === 0 && /\b(free|\$0\+?|pay what you want)\b/i.test(listingText);
    const ok = free || prices.includes(price);
    add('price parity', ok, ok ? `manifest $${price} found in listing` : `manifest $${price}; listing shows ${prices.length ? prices.map((p) => '$' + p).join(', ') : 'no price'}`);
  }

  const lines = listingText.split(/\r?\n/);
  const nameWords = String(sku.name).toLowerCase().split(/\W+/).filter((w) => w.length > 3);
  const hits = nameWords.filter((w) => listingText.toLowerCase().includes(w)).length;
  add('name match', nameWords.length === 0 || hits / nameWords.length >= 0.6, `${hits}/${nameWords.length} name words present`);

  const readiness = String(sku.readiness || '');
  add('readiness', !NOT_READY.test(readiness), `manifest readiness: "${readiness}"`);

  const claims = lintClaims(listingText).findings.filter((f) => f.gate === 1);
  add('claims', claims.length === 0, claims.length ? claims.map((f) => `L${f.line} "${f.match}" — ${f.fix}`).join('; ') : 'no regulated promises');

  const undisclosed = [];
  lines.forEach((l, i) => {
    if (!AFFILIATE_LINK.test(l)) return;
    const window = [lines[i - 1] ?? '', l, lines[i + 1] ?? ''].join(' ');
    if (!DISCLOSURE.test(window)) undisclosed.push(`L${i + 1}`);
  });
  add('affiliate disclosure', undisclosed.length === 0, undisclosed.length ? `compensated link without adjacent disclosure at ${undisclosed.join(', ')}` : 'every compensated link disclosed');

  if (price > 0) add('refund terms', /\brefund/i.test(listingText), /\brefund/i.test(listingText) ? 'refund terms stated' : 'no refund terms in listing');

  const verdict = checks.some((c) => c.verdict === 'fail') ? 'fail' : 'pass';
  return { sku: skuId, verdict, checks };
}

export function listingTable(r) {
  const rows = r.checks.map((c) => `| ${c.check} | ${c.verdict} | ${c.detail.replace(/\|/g, '\\|')} |`);
  return [`Listing QA — ${r.sku}: ${r.verdict}`, '', '| Check | Verdict | Detail |', '|---|---|---|', ...rows, '', 'Human creates or edits the listing.'].join('\n');
}
