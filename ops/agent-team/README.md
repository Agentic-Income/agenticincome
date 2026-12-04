# Agentic Income agent team

Seven lanes, one board, hard human gates. Every agent harness (Hermes profiles, Claude Code cloud and local sessions, BrowserOS skills, Codex) works the same Linear project and follows the same handoff protocol, so any session can pick up where another stopped.

- **Board:** Linear `arcanea` → team FrankX → project [Agentic Income — Agent Team & Storefront](https://linear.app/arcanea/project/agentic-income-agent-team-and-storefront-fea4930e70f5) (P-FRK-42)
- **Protocol:** [`skills/agent-handoff/SKILL.md`](skills/agent-handoff/SKILL.md)
- **Machine-readable roster:** [`roster.json`](roster.json)
- **Hermes deployment:** [`hermes/`](hermes/) (one profile per lane, cron shipped paused)

## Roster

| Lane | Hermes profile | Owns | MCPs | Schedule (Europe/Amsterdam) |
| --- | --- | --- | --- | --- |
| Ops Lead | `ai-ops-lead` | Board triage, routing, standup, Friday status update | Linear, GitHub (gh), Notion | Mon–Fri 08:30 standup · Fri 16:00 status |
| Market Research | `ai-research` | Offer map, competitor and price scans, sourced weekly signals | Firecrawl, Linear, Notion | Mon 07:00 market scan · Wed 07:00 signals |
| Product Build | `ai-product` | Kit repos + publish.sh, catalog/manifest parity | GitHub (gh), Linear, Notion | Wed 10:00 kit build health |
| Listing & Storefront | `ai-storefront` | Whop → Gumroad → Polar listings, UTM links, drift | Polar sandbox, Composio (Gumroad), Linear, GitHub | Daily 09:00 listing drift |
| Weekly Report | `ai-weekly` | `pnpm weekly:report`, draft PR, Notion copy | GitHub (gh), Linear, Notion | Thu 08:00 draft |
| Growth & Affiliates | `ai-growth` | Taplio drafts, Postiz copy, affiliate copy, analytics | Postiz, Taplio, Linear, Firecrawl | Tue+Fri 11:00 drafts · Mon 12:00 analytics |
| QA & Compliance | `ai-qa` | Claims and disclosure review, estate-guard, merge gate | GitHub (gh), Linear | Mon–Fri 18:00 sweep |

The week flows research (Mon, Wed) → weekly draft (Thu) → growth drafts (Tue, Fri) → QA sweep (daily) → Frank approves on the board → ops lead reports (Fri).

Stripe and live Polar are deliberately on no lane yet. They join `ai-storefront` with read-only tools when Frank decides to sell beyond Whop.

## Gates

Each item below stops at **In Review, assigned to Frank, with a `risk:*` label**. No agent takes the step.

| Action | Label | Enforced by |
| --- | --- | --- |
| Live listing, live price, checkout, payout, affiliate activation | `risk:money` | Storefront lane works in the Polar sandbox; Stripe write tools excluded; no Whop write integration configured |
| Post, schedule, comment, connection request, email, publish the Weekly | `risk:public` | Taplio `publish_draft`/`schedule_draft`/`commit_comment_draft` excluded; Postiz create tool excluded (one tool covers draft, schedule and post-now, so drafting needs Frank to remove one exclude) |
| Delete, archive, DNS, production deploy | `risk:irreversible` | Notion delete/move excluded; Vercel and DNS are on no lane |
| Paid spend (model tokens on a schedule) | `risk:money` | Every cron job installs **paused**; Frank resumes per job |

Every lane's `SOUL.md` repeats these rules, and `AGENTS.md` / `CLAUDE.md` public-language and affiliate rules apply to all drafts. The QA lane reports and blocks but cannot approve or merge.

## Claude sessions and other harnesses

Claude Code sessions (cloud or local) use the same protocol without Hermes: load `ops/agent-team/skills/agent-handoff/SKILL.md`, claim an issue in your lane, link your PR to it, leave a receipt. Set the `agent` label to `claude-cloud` or `claude-local`. BrowserOS skills and Codex do the same with their own `agent` label.

## Deploy Hermes

```bash
ops/agent-team/hermes/install.sh            # all lanes, or name profiles
ai-research setup                           # model + provider per profile
$EDITOR ~/.hermes/profiles/ai-research/.env # keys from distribution.yaml
ai-research mcp login linear                # OAuth per configured server
ai-research cron list                       # jobs are paused
ai-research cron run ai-research-scan       # one supervised run
ai-research cron resume ai-research-scan    # only after reading the output
```

Delivery is `local` (`~/.hermes/cron/output/`) everywhere; switch a job to `telegram` or `slack` with `<profile> cron edit <id> --deliver <target>` once a gateway is set up. The board stays the source of truth either way.

### Assumptions to check on install

- Hermes ≥ 0.12 with profile aliases; field names follow the Hermes docs as of 2026-12-04 (`mcp_servers`, `tools.exclude`, `cron/jobs.json`).
- MCP endpoints verified from vendor docs on 2026-12-04: Linear, Notion, Polar, Stripe, Postiz, Firecrawl. Composio and Taplio URLs are account-specific and come from `.env`.
- GitHub uses Hermes's bundled `github/*` skills with the `gh` CLI, because GitHub's hosted MCP rejects generic client registration.
- Whop has no MCP configured. Listing drift reads the public store page; Whop writes stay manual.
- `pnpm weekly:report` and `products/storefronts/manifest.json` land with Agentic-Income/agenticincome PR 30. The weekly and storefront jobs depend on it.

## Repository note

`Agentic-Income/agenticincome` is a mirror synced from `frankxai/agenticincome`. Anything merged only on the mirror can be overwritten by the next sync. Port this directory to the source repo (tracked on the board).
