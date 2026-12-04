<div align="center">

# Agentic Income

## The hours are over. The machines are yours.

### Build income systems with AI agents — machinery you can inspect, public contracts you can run.

**[agenticincome.ai](https://agenticincome.ai)** · the hub of the trinity:
[**EARN**](https://agenticincome.ai) → [**AUTOMATE**](https://agenticpassiveincome.com) → [**COMPOUND**](https://disruptivepassiveincome.com)

[![CI](https://img.shields.io/github/actions/workflow/status/frankxai/agenticincome/ci.yml?branch=main&label=CI)](.github/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![MCP: 17 tools](https://img.shields.io/badge/MCP-17_tools-2f6f6b)](https://www.agenticincome.ai/mcp)
[![Live](https://img.shields.io/badge/live-agenticincome.ai-black)](https://agenticincome.ai)

</div>

---

## Start here

**The site.** [agenticincome.ai](https://agenticincome.ai) is the public hub. The MCP surface has its own page at [agenticincome.ai/mcp](https://www.agenticincome.ai/mcp).

**The MCP server.** Seventeen tools over Streamable HTTP at `https://www.agenticincome.ai/api/mcp`. In Claude Code:

```bash
claude mcp add --transport http agentic-income \
  https://www.agenticincome.ai/api/mcp
```

Any client that speaks Streamable HTTP can use the same endpoint; discovery lives at [`public/.well-known/mcp.json`](public/.well-known/mcp.json).

**The skill.** [`agentic-income-skills`](https://github.com/frankxai/agentic-income-skills) is plain Markdown that Claude Code, Codex, Gemini CLI, Cursor, OpenCode and other capable agents can read without a marketplace plugin. The full scaffold-and-validate flow is under [Run the public system](#run-the-public-system).

**The paid rung.** Everything above is free and stays free. When you want the guided version, the education products are on sale now on our [Whop store](https://whop.com/agentic-income/?utm_source=github&utm_medium=readme&utm_campaign=agenticincome): Agentic Income Education Products, $97 at the time of writing. Education and machinery only, never an income promise.

**The repo map.**

| Path | What lives there |
|---|---|
| `app/` | Next.js 16 App Router pages and routes: hub, workbench, offers, pack, mcp, proof, tools, blog, atlas and `api/` |
| `lib/income-graph/` | The IncomeGraph.v1 engine: seventeen node types, the deterministic A01–A04 review, and the generated JSON Schema |
| `lib/offer-brief.ts` | OfferBrief.v1: a costed offer draft, its contribution arithmetic, and the verbatim Markdown export |
| `data/`, `products/` | Income models, verified partner terms, and the gated product catalog and manifests |
| `knowledge/` | The dated research library, 01–07, re-verified on a quarterly loop |
| `skills/`, `commands/`, `agents/`, `packs/` | Portable agent surfaces; [`packs/PORTABLE.md`](packs/PORTABLE.md) explains the packaging |
| `tests/` | `node --test` suites: graph review, offer brief, MCP contract, payment and availability paths |
| `vault/`, `ops/` | Economy vault data and the activation packets |
| `cloudflare/mcp-edge/` | Optional edge Worker in front of `/api/mcp`; scaffolded, not deployed |
| `docs/`, `design/` | Getting started, the release ledger, page specs and design evidence |

---

Something structural changed in 2025–2026: the same agent runtimes that write software now research markets, draft offers, build sites, wire checkouts, and run weekly operating loops. One person directing an agent team can deliver work that once required a small firm.

That changes the oldest constraint on solo income: your hours.

Agentic Income publishes the machinery, honest costs, and operating discipline without promising a result. The reusable system is public in [frankxai/agentic-income-skills](https://github.com/frankxai/agentic-income-skills): inspectable contracts, executable scripts, and a governed reference implementation under MIT.

## Run the public system

The public repository works with any capable coding agent that can read a Markdown skill. Its scaffold and validator require Node.js 20 or newer.

```bash
git clone https://github.com/frankxai/agentic-income-skills.git
cd agentic-income-skills
npm install
npm test
npm run income:init -- --output=../my-income-system
npm run income:validate -- ../my-income-system/income-system.json
```

Then ask an agent to use the public skill:

```text
/agentic-income build a request-to-quote desk for Amsterdam renovation
businesses, with human approval before pricing or outbound commitments.
```

The public repository ships:

| Surface | What it does |
|---|---|
| `skills/agentic-income/SKILL.md` | Discover, validate, build, sell, deliver, operate, publish, prove, and improve a principal-owned agent service |
| `schemas/income-system.v1.schema.json` | Defines the system, authority, evaluation, economics, operations, and evidence contract |
| `scripts/scaffold-income-system.mjs` | Creates an owned copy of the reference Outcome Pack |
| `scripts/validate-income-system.mjs` | Runs schema and non-negotiable policy checks |
| `examples/request-to-quote-desk` | Provides the first governed reference system |

No Claude marketplace or private-repository plugin is required or advertised.

## The workbench — model one income system, then attack it

`/workbench` and five MCP tools operate on **IncomeGraph.v1**: seventeen node types (Problem,
Customer, Offer, Evidence, Channel, Partner, Asset, Workflow, AgentRole, HumanGate, Cost,
RevenueObservation, Experiment, Risk, Maintenance, KillCriterion, Receipt) and the legal
relationships between them. Every node and edge carries an owner, a source, a date, a version, a
visibility, and the evaluation rule that would prove it wrong.

The review is deterministic and runs the same code in the browser, over MCP, and under `node --test`:

| Check | What it refuses |
|---|---|
| A01 hype | Language promising an outcome the seller does not control |
| A02 fabricated demand | A demand claim with no dated Evidence node; revenue with no Receipt |
| A03 dark patterns | Scarcity with no basis, recurring charges with no exit, undisclosed buyer-borne costs |
| A04 unauthorized execution | An irreversible agent step with no named HumanGate; an AgentRole that does not deny signing, repricing, moving money, or raising its own budget |

Economics are arithmetic on your own numbers: monthly cost floor, founder hours, break-even units.
**Observed revenue counts only when a Receipt attests it.** Activation is a validated manifest plus a
first real market test — a valid graph with no revenue reports `ready-to-test`, never "activated".

`draft_income_system_manifest` projects the graph into an **IncomeSystem.v1** draft and lists every
required field it cannot know. That document contract is owned by
[agentic-income-skills](https://github.com/frankxai/agentic-income-skills) and is not redefined here;
its validator remains the gate.

```bash
node --test tests/income-graph.test.mjs         # 26 tests including every adversarial check
node scripts/gen-income-graph-schema.mjs --check # the published JSON Schema is generated, never hand-edited
```

## The knowledge base — factual, dated, re-verified on a loop

The site research library carries dated sources and a quarterly review cycle:

| | |
|---|---|
| [01 · The Agent Landscape](knowledge/01-landscape.md) | Claude Code, Codex, Gemini CLI, OpenCode, OpenClaw, Hermes, MCP — what to use for what, right now |
| [02 · Income Models](knowledge/02-income-models.md) | Services → products → systems: the three mechanisms, real economics, the path through them |
| [03 · Agent Fulfillment](knowledge/03-agent-fulfillment.md) | The five delivery patterns, quality floors, and the two-day sprint anatomy |
| [04 · The Tool Stack](knowledge/04-tool-stack.md) | The five-slot minimum machine — merchant of record, email, web, analytics, agents |
| [05 · Honest Marketing](knowledge/05-honest-marketing.md) | Selling without income claims: the FTC/EU floor and evidence-led language |
| [06 · Attested Cases](knowledge/06-cases.md) | Proof with provenance — the case format and standing library |
| [07 · Field Dossier](knowledge/07-field-dossier.md) | The raw verified research — every claim sourced, conflicts flagged |

The reusable, public operating contract remains [agentic-income-skills](https://github.com/frankxai/agentic-income-skills).

## The business model

1. **Open core (MIT):** the public skill, schema, scaffold, validator, and reference system.
2. **The Brief:** weekly landscape diffs, one stream teardown, and system updates.
3. **Self-serve products:** Starter Kit (free), Income Architecture Blueprint ($67), Agent Team Pro ($129), and Private Intel ($19/mo). On-site checkout stays visibly closed until it is connected; the education products are already on sale on [Whop](https://whop.com/agentic-income/?utm_source=github&utm_medium=readme&utm_campaign=agenticincome).
4. **Disclosed affiliate research:** recommendations that survive without the incentive. Compensated destinations are labeled before the click, with a non-affiliate alternative named when one exists.
5. **Implementation Sprint:** scope-first agent-system delivery documented with acceptance and evidence.

No earnings claims anywhere. We sell machinery and education, never outcomes.

## The trinity

| Property | Job |
|---|---|
| **[agenticincome.ai](https://agenticincome.ai)** | EARN — accepted paid work and principal-owned agent services |
| **[agenticpassiveincome.com](https://agenticpassiveincome.com)** | AUTOMATE — owned assets that run on bounded loops |
| **[disruptivepassiveincome.com](https://disruptivepassiveincome.com)** | COMPOUND — simulation-first portfolio and wealth-system research |

Public machinery: [agentic-income-skills](https://github.com/frankxai/agentic-income-skills) · [affiliate-agent-skills](https://github.com/frankxai/affiliate-agent-skills) · [agentic-income-template](https://github.com/frankxai/agentic-income-template) · [awesome-agentic-income](https://github.com/frankxai/awesome-agentic-income).

## Site development

Next.js 16 · React 19 · Tailwind 4 · GSAP.

```bash
pnpm install --frozen-lockfile
pnpm run merge:gate
```

## License and disclaimers

Public skills, schemas, scripts, and reference systems are MIT licensed in their public repository. Curated registries may use CC-BY-4.0. Paid products use separate terms when checkout is live. Educational content is not financial, legal, or tax advice. Affiliate relationships are disclosed before compensated routes.

<div align="center">

**Clone the public system. Create one Outcome Pack. Validate it before implementation.**

</div>
