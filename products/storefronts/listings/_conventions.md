# Listing conventions (all channels)

Read before writing or editing any listing. The `listing-qa` and `claims-gate` skills enforce these; `pnpm storefronts:check` fails on banned claim language.

1. **Lead with the buyer's job and the artifact**, not the outcome. "Install a hardened agent tonight", never "make money with agents".
2. **Identification over promise.** The market is at sophistication stage 5 on income claims: the reader has seen the screenshots. Say so, and show the mechanism and the receipts instead.
3. **Every number has a source and a date**, labelled verified, platform data or self-reported.
4. **No earnings, return or "autopilot" language.** No "passive income on autopilot", "replace your salary", "risk-free", "guaranteed results".
5. **Say what is not included** and what is not built yet.
6. **Name a free alternative first-class** where one exists (the MIT source on GitHub, the free Starter Kit, the free Weekly).
7. **Refunds:** 30-day no-questions refund on one-time products; memberships cancel anytime, first-month refund on request (matches `products/catalog.json`).
8. **Affiliate disclosure:** if a listing links any compensated partner, the disclosure sits next to the link.
9. **Human gate:** a person creates every listing, sets every live price and turns on payouts. Copy in this folder is draft.
10. **No anchors or open-ended promises.** No "save N%" against a price that was never charged, no struck-through reference prices, no "lifetime updates", "minimal effort" or "financial independence".
11. **Quoting removed copy:** a listing may quote old claims for the editor only as `- [ ] Removed "…"` lines between `<!-- removed-claims:start -->` and `<!-- removed-claims:end -->` (see `whop-store-profile.md`). Everything else in the file is scanned.

## Whop field map

| Whop field | Source in each listing file |
|---|---|
| Product name | `Name` |
| Headline / short description | `Headline` |
| Description | `Description` |
| Features | `What's inside` bullets |
| FAQ | `FAQ` |
| Pricing | manifest `priceProposal` |
| Affiliate rate | manifest `whopAffiliateRate` |
| Delivery | manifest `channels.whop.productType` (files app for downloads; content/forum/chat apps for memberships) |
