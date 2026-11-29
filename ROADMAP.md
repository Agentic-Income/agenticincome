# Roadmap

The order open work is worked in, derived from the issue tracker on 2026-11-29. No
dates are promised here: an item moves when its evidence exists, not when a
calendar says so. Every issue below is real and links to its own acceptance
criteria; this file only sequences them.

Two rules decide the sequence:

1. **Money before surface.** Nothing is advertised ahead of a path that can take
   money honestly and deliver what was bought.
2. **Evidence before claim.** A page, a tool or a receipt is published after the
   thing it describes is verified, never before.

Checkout activation, domain changes, buyer-facing promises and any spend remain
human-gated. Merging code does not flip any of them.

## Now — the money path

The Blueprint is the only paid product with a built path, and it is not live. These
issues decide whether it can be sold, at what promise, and whether the traffic that
finds it can be measured.

| Issue | What it settles |
|---|---|
| [#48](https://github.com/frankxai/agenticincome/issues/48) | Activate Blueprint checkout end to end: Polar product from `products/catalog.json`, production env vars, one real purchase and refund, gate G1 receipt. |
| [#167](https://github.com/frankxai/agenticincome/issues/167) | Align the Blueprint's paid benefits and access wording before checkout activation, so the offer page, catalog and delivery docs promise the same thing. Commercial acceptance for #35 and #48. |
| [#156](https://github.com/frankxai/agenticincome/issues/156) | Waitlist and subscribe are unwired by design; confirm a server-side guard rejects a Blueprint checkout session without a release-gate PASS, with a fixture test. |
| [#105](https://github.com/frankxai/agenticincome/issues/105) | exp-001 part A: tag partner links with `src=mcp\|page` so agent traffic and reader traffic can be told apart before any affiliate revenue is claimed. |
| [#103](https://github.com/frankxai/agenticincome/issues/103) | Economy vault: from map to revenue — the Blueprint activation packet, exp-001/002/010, row verification and the remaining MCP tool decisions. |

A buyer cannot complete a purchase today. That stays visible on the site until
#48 and #167 close.

## Next — the product surface

Work that makes the thing being sold better rather than making it purchasable.

| Issue | What it settles |
|---|---|
| [#70](https://github.com/frankxai/agenticincome/issues/70) | Offer evidence workbench: a costed offer hypothesis with explicit assumptions, a bounded validation experiment, and verifiable delivery inside the existing customer journey. |
| [#119](https://github.com/frankxai/agenticincome/issues/119) | Complete the CI dependency and review gates: code scanning, a dependency-audit job, explicit job permissions, and a protection set that binds the build status to the app. |

## Later — the programme

Three issues that describe a larger platform. They are scoped proposals and
dependency indexes, not live capabilities. They stay here until the money path and
the workbench are settled, and none of them should be started as a parallel build.

| Issue | What it settles |
|---|---|
| [#76](https://github.com/frankxai/agenticincome/issues/76) | One domain service behind REST, MCP, CLI and the web UI, with generated catalogs and authenticated additions that stay closed until accepted. |
| [#75](https://github.com/frankxai/agenticincome/issues/75) | Reconcile provider receipts, costs and accepted work in one private income ledger, as the shared domain service for the income suite rather than a second accounting authority. |
| [#74](https://github.com/frankxai/agenticincome/issues/74) | The income suite programme: Agentic Income, Agentic Passive Income and DPI as three entrances with shared identity, catalog, entitlements and evidence. |

## How this file changes

- An item moves between sections only when its issue does, and the issue is the
  authority for scope.
- Closed issues leave this file; the [changelog](CHANGELOG.md) and the
  [release ledger](docs/releases/release-ledger.json) record what actually shipped.
- No delivery dates, percentages or outcome promises are added here. If a reader
  needs a status, the issue is the source.
