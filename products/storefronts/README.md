# Storefronts — Whop first, Gumroad and Notion next

The Agentic Income product line as one manifest, mapped to every channel it sells on. Whop (https://whop.com/agentic-income/) is the first storefront: on 2026-12-04 it is live with 0 products and 1 member. Polar remains the canonical checkout for agenticincome.ai and its sale gate (`products/catalog.json`, read by `lib/polar.ts`) is untouched by this folder.

## Files

| Path | What it is |
|---|---|
| `manifest.json` | 18 SKUs on a 5-rung ladder: price proposal and basis, readiness, buyer job, value stack, honest limits, channel status, Whop affiliate rate, pricing research anchors, channel fees |
| `listings/_conventions.md` | Claims and copy rules plus the Whop field map |
| `listings/*.md` | Draft listing copy per SKU for Whop, Gumroad and Notion Marketplace |
| `../../scripts/storefronts-validate.mjs` | `pnpm storefronts:check` — manifest ↔ catalog prices, payload paths, readiness gates, ladder coverage, banned claims, SHA-256 payload manifests |
| `../../scripts/weekly-report.mjs` | `pnpm weekly:report` — generates Agentic Income Weekly issues |

## The ladder

| Rung | Job | SKUs (proposed price) |
|---|---|---|
| 0 Free proof | See the method work before paying | Starter Kit, Agentic Income Weekly, Skill Pack sampler ($0+) |
| 1 Kits | Install one working system this week | Hardened Skill Pack ($29), Income Stream Playbooks ($39), Notion Income OS ($49), Open Agent Stack Kit ($79), Claims Guard ($39), Vibe OS ($24), All Kits Bundle ($147) |
| 2 Operating desk | Run the whole machine | Blueprint ($67), ABOS Bundle ($99), Agent Team Pro ($129, not built), Agent Deploy Kit ($497, not built) |
| 3 Continuous intelligence | Stay current without the research | Private Intel ($19/mo), Agentic Income Lab ($49/mo or $390/yr) |
| 4 Done with you | Have it built in your repo | Implementation Sprint ($2.5k–5k), Private build or license ($10k+) |

Prices come from the market-research pass and the BrowserOS neo competitor scan of 2026-12-04 (`pricingResearch` in the manifest). They are proposals until a human sets them live.

## Positioning in one line

The "make money with AI" claim is exhausted (stage 5); hardened open-source agent stacks are not (stage 3). Identify with the sceptical builder, sell the mechanism only where it is new, and make proof structural — every number sourced, dated and labelled, or not shown.

## Channel roles

Whop is the checkout and the community, not the discovery engine: Claude Code kits on Whop show 1–6 members each. GitHub READMEs and Gumroad send traffic to the Whop store. Gumroad is where reviews get built, led by the $0+ sampler and the Starter Kit.

## Whop launch runbook (human steps)

Order matters: free products first so Whop discovery and the member list work for the paid rungs.

1. **Store profile:** headline and about text from `listings/agentic-income-lab.md` description, first paragraph.
2. **Free products:** create Starter Kit (files app) and Agentic Income Weekly (free membership with a feed). Post issue `products/agentic-income-weekly/issues/2026-W49.md` as the first feed post.
3. **Kits:** for each rung-1 SKU with `readiness: payload complete`, build the zip (below), create a digital-download product, paste the listing copy, set the price from the manifest, set the affiliate rate from `whopAffiliateRate`.
4. **Lab:** create the membership with content, forum and chat apps; attach the kit files; set monthly and annual prices.
5. **Tax:** turn on Whop's tax-remittance add-on before the first EU sale, or confirm why not.
6. **QA:** run the `listing-qa` skill against each live listing (BrowserOS neo, read tier). Fix any fail.
7. **Record:** flip the channel's `status` in `manifest.json` to a listed value only after a PR that adds that value to the validator's allowed set — listing is a human decision, and the repo records it.

Packaging a payload:

```bash
pnpm storefronts:check                                   # hashes must match first
cd products && zip -r ../dist/open-agent-stack-v0.1.0.zip open-agent-stack
```

## Gumroad and Notion (next)

- **Gumroad:** same copy and zips; use direct links (10% + $0.50) rather than Discover traffic where the fee is higher. Starter Kit as $0+.
- **Notion Marketplace:** Notion Income OS only. A human builds the template from `products/notion-income-os/csv/` with `01-build-guide.md`, then publishes the duplicate link. Confirm the 8% + $0.40 fee on Notion's creator terms first (secondary source today).

## What this folder never does

List, publish, price live, enable payouts or send to customers. Those stay with Frank.
