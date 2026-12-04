// Stream scorecard and fee-stack calculator from docs/00-stream-scorecard.md and data/fees.json.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const FACTORS = {
  buyerJobClarity: 'Buyer job clarity',
  proofIn30Days: 'Proof you can produce in 30 days',
  laborFloorFits: 'Labor floor fits your week',
  distribution: 'Distribution you own or rent cheaply',
  feeStack: 'Fee stack',
  regulatoryExposure: 'Regulatory exposure',
  agentLeverage: 'Agent leverage',
  compounding: 'Compounding',
};

export function scoreStream(card) {
  const problems = [];
  for (const k of Object.keys(FACTORS)) {
    const v = card.scores?.[k];
    if (!Number.isInteger(v) || v < 0 || v > 3) problems.push(`${FACTORS[k]}: score must be an integer 0-3`);
  }
  if (problems.length) return { ok: false, problems };
  const killRule = String(card.killRule || '').trim();
  const hasKillRule = killRule.length >= 15 && !/^One sentence, one metric/.test(killRule) && /\d/.test(killRule);
  const raw = Object.keys(FACTORS).reduce((s, k) => s + card.scores[k], 0);
  const total = hasKillRule ? raw : 0;
  const verdict = !hasKillRule
    ? 'No kill rule with a number in it, so the score is 0. Write one sentence, one metric, one threshold.'
    : total >= 18 ? 'Start this week.'
    : total >= 12 ? 'Start, with the kill rule written first.'
    : "Don't start.";
  const weakest = Object.entries(card.scores).sort((a, b) => a[1] - b[1]).slice(0, 2).map(([k, v]) => `${FACTORS[k]} (${v})`);
  return { ok: true, stream: card.stream, raw, total, max: 24, verdict, hasKillRule, weakest };
}

export function loadFees(root = ROOT) {
  return JSON.parse(readFileSync(join(root, 'data', 'fees.json'), 'utf8')).channels;
}

const round2 = (n) => Math.round(n * 100) / 100;

export function netPerSale({ price, affiliateShare = 0, channels = loadFees() }) {
  if (!(price > 0)) throw new Error('price must be a positive number');
  if (affiliateShare < 0 || affiliateShare >= 1) throw new Error('affiliate share must be between 0 and 1');
  return channels
    .map((c) => {
      const fees = price * c.percent + c.fixed;
      const affiliate = price * affiliateShare;
      const net = round2(price - fees - affiliate);
      return { channel: c.name, fees: round2(fees), affiliate: round2(affiliate), net, keep: round2((net / price) * 100), source: c.sourceUrl, verifiedOn: c.verifiedOn };
    })
    .sort((a, b) => b.net - a.net);
}
