# Whop store profile and legacy $97 product — replacement copy

Draft for a person to paste into whop.com/agentic-income. Nothing here is live until a human edits the store. Follows `_conventions.md`; `pnpm storefronts:check` scans this file for banned claims, except the quoted lines inside the removed-claims block at the end, which exist so the editor can find and delete them.

**Store state this copy replaces** (reported 2026-12-06, not re-fetched for this draft): one product, "Agentic Income Education Products", $97, shown against a struck-through $121.25 discount anchor (quoted in the removed-claims block below). `products/storefronts/manifest.json` still records the store as "0 products" as of 2026-12-04; update `store.whopStateAt…` once a person confirms the live state.

## (a) Store profile

**Store name:** Agentic Income

**Headline:** Agent kits you can inspect before you buy: repositories, runbooks and checklists with tests and SHA-256 manifests.

**About:**
Agentic Income publishes the files we use to run AI agents on real business work: hardened skills with permission scopes, self-hosted agent runbooks with a security baseline, a Notion workspace for tracking every stream and payer, and playbooks with sourced fees and kill rules.

Each product page on agenticincome.ai/kits shows excerpts of the delivered files, with real byte and line counts, before you pay. Free options come first: the Income Flywheel Starter Kit, and the Skills Sampler (MIT) once its public GitHub repository opens.

What we do not sell: income figures, screenshots of other people's results, courses, coaching calls or a community forum. No product here promises earnings; what you build with the tooling is yours.

Refunds: 30-day no-questions refund on one-time products. Questions: hello@agenticincome.ai.

## (b) The $97 "Agentic Income Education Products" listing

### Recommendation: retire it

Archive the $97 product and list the manifest SKUs instead (free Starter Kit and Skills Sampler first, then the single kits and the All Kits Bundle as each repository and Whop listing opens). Reasons:

1. Its description sells things that do not exist in this repository: video courses, community forums, a monthly live Q&A and an open-ended update promise (each quoted in the removed-claims block below).
2. $97 maps to no SKU in `products/storefronts/manifest.json`, and the $121.25 anchor was never a real price.
3. Every SKU already has reviewed listing copy in this folder (`starter-kit.md`, `skill-pack-sampler.md`, `hardened-skill-pack.md`, `open-agent-stack.md`, `notion-income-os.md`, `income-stream-playbooks.md`, `all-kits-bundle.md`, `catalog-crossposts.md#blueprint`).

If anyone already bought it, honour the 30-day refund on request and give them access to the Blueprint and the Starter Kit (below) before archiving.

### Fallback: keep the product, convert it to the Blueprint

Use this only if the product URL has to stay live for a while. It maps the listing onto files that exist today in `products/blueprint/` and `products/starter-kit/`. **Price it at $67 one-time**, the Blueprint's price in `products/catalog.json`, with no strike-through or "save" anchor; a person sets the live price.

**Name:** Agentic Income Blueprint (with the free Starter Kit)

**Headline:** The operating desk we use for one honest income loop: workspace, comparison matrix, verified payer catalog, offer ladder and a fail-closed fulfillment checklist.

**Description:**
You have seen the "AI income" screenshots. This is not that. It is a set of seven working files for running one product or service loop with agents, where every number is sourced and every customer-facing step stays human-approved.

The Blueprint covers the operating desk (architecture and weekly cadence), a primary-sourced coding-tool comparison matrix with a page template, a 12-row recurring-payer CSV with a primary source URL and verified-on date per row, a 4-stage offer and waitlist ladder with its schema, and a fulfillment checklist that fails closed when a file or payment step is missing. A SHA-256 MANIFEST.json lets you confirm the files you received are the files that shipped. Scenario tables are labelled as assumptions, not forecasts.

The free Income Flywheel Starter Kit is included: a 30-minute checklist to pick a category, structure one comparison and route one recurring payer.

**What's inside:**
- Operating-desk architecture and cadence (`operating-desk-architecture.md`)
- Coding-tool comparison matrix and page template (`coding-tool-comparison-matrix.md`)
- Recurring-payer catalog, 12 rows, each with primary source URL and verified-on date (`recurring-payer-catalog.csv`)
- Offer and waitlist ladder with schema (`offer-and-waitlist-ladder.md`)
- Fail-closed fulfillment checklist (`polar-fulfillment-checklist.md`)
- Product, service and system kit notes (`product-kit.md`, `service-kit.md`, `system-kit.md`)
- SHA-256 `MANIFEST.json`
- Income Flywheel Starter Kit (free, `products/starter-kit/`)

**Not included:** video lessons, a community forum, live calls, coaching, hosting, API credits, income figures or trading signals. Updates ship when the files change; there is no promise of a fixed update schedule.

**Free alternative:** the Income Flywheel Starter Kit on its own (agenticincome.ai), and the Skills Sampler (MIT) once its GitHub repository opens.

**FAQ:**
- *Will this make me money?* We do not promise outcomes. The Blueprint gives you a working desk and sourced inputs; whether a loop earns depends on your category, your work and your buyers.
- *Is this a course?* No. It is files: markdown, a CSV and a manifest. There are no videos, no forum and no live sessions.
- *How much time does it take?* The Starter Kit checklist takes about 30 minutes. Running a loop is ongoing work you do yourself, with agents doing the drafting and you approving every send.
- *How do updates work?* If a file changes, the new version is delivered through the same Whop files app. There is no fixed schedule and no "lifetime" promise.
- *Refunds?* 30-day no-questions refund.
- *Affiliate links?* The Blueprint names payers and tools. Where we are compensated, the disclosure sits next to the link, and a non-affiliate alternative is named.

## (c) Claims removed, and why

Each line quotes the live store copy so the editor can find it. The quotes are exempt from the banned-claims scan only inside this block.

<!-- removed-claims:start -->
- [ ] Removed "build AI agents that generate passive income": an outcome promise; conventions rule 1 and 4 (lead with the job and artifact, no earnings language) and the CLAUDE.md capability-over-income rule.
- [ ] Removed "minimal ongoing effort": an effort/autopilot claim; every customer-facing send stays human-gated, so running a loop is ongoing work (conventions rule 4).
- [ ] Removed "financial independence": an outcome promise no product here can support (conventions rule 4).
- [ ] Removed "video courses": none exist in this repository (conventions rule 5, say what is not built).
- [ ] Removed "community forums": no forum exists; the Lab forum is a draft SKU, not live (conventions rule 5).
- [ ] Removed "monthly live Q&A": no live sessions are scheduled or staffed (conventions rule 5).
- [ ] Removed "lifetime updates": an open-ended promise with no defined delivery; replaced with "updates ship when files change" (conventions rule 5).
- [ ] Removed FAQ "Will AI agents actually generate income?" and its affirmative answer: replaced with "Will this make me money? We do not promise outcomes" (conventions rule 2 and 4).
- [ ] Removed "Save 20%" with the struck-through $121.25: a reference price that was never charged, which is a misleading discount anchor; the price stands alone (conventions rule 3, every number has a source).
- [ ] Removed product name "Agentic Income Education Products": vague, implies courses; replaced with the name of the files actually delivered.
- [ ] Removed the $97 price: maps to no SKU; the fallback uses the catalog's $67 Blueprint price (conventions field map, pricing from the manifest).
<!-- removed-claims:end -->

## Human gate

A person edits the store profile, archives or converts the product, sets the live price and confirms the refund handling. Nothing in this file is published by a script.
