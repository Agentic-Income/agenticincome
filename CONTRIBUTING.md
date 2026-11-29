# Contributing to AgenticIncome

AgenticIncome (`agenticincome.ai`) is the public site and evidence-led knowledge base for scoped AI-agent income work. This repository is the source of truth for its routes, offers, documentation, and MCP surfaces.

Contributions are welcome when they keep claims accurate and the gates green. A change that looks good but invents a number will not merge.

## Before you start

1. Read [`README.md`](README.md), [`AGENTS.md`](AGENTS.md), [`SYSTEM.md`](SYSTEM.md), and — for interface work — [`DESIGN.md`](DESIGN.md) and [`TASTE.md`](TASTE.md).
2. Check open issues and pull requests so you do not duplicate work.
3. Open an issue before a large change: new routes, offer or catalog changes, MCP contract changes, or anything touching a protected surface.
4. Work on one coherent branch. Keep unrelated changes in separate pull requests.

## What we accept

- Corrections to factual claims, with a source.
- Accessibility, reliability, performance, link, and build fixes.
- Documentation, knowledge-base, and MCP tool or schema improvements.
- Catalog or offer changes only when packaging, delivery, merchant, and owner-approval prerequisites are evidenced. Those are business decisions, not refactors.

## What we decline

- Invented revenue, customer, capacity, performance, traffic, or income claims.
- Checkout activation, production promotion, or domain changes.
- Committed secrets, credentials, `.env` files, or customer data.
- Generated noise: formatting-only churn, unreviewed generated snapshots, or dependency bumps presented as product changes.

## Local gates

```powershell
pnpm install --frozen-lockfile
pnpm run type-check
pnpm run links:check:static
pnpm run test
pnpm run build
```

`pnpm run merge:gate` runs the whole set. CI runs the same commands and is the source of truth: report only commands you actually ran, with their results.

## Pull requests

- **Draft first.** Open as a draft and mark ready only after your own review and a green run.
- **Maker is not the checker.** The author does not approve their own work. Another maintainer, or the Review Gate plus an independent reviewer, must clear it.
- **Answer every AI review finding** in its thread: fix it with a commit on this pull request, or decline it with a reason. P0 and P1 findings need one of those two; silence blocks the merge.
- Fill the pull request template: Intent, Change, Evidence. Evidence means commands with results, a preview URL, screenshots, or measurements.
- Describe only externally verifiable outcomes. No deployment, revenue, customer, capacity, or income claims.
- Keep the required checks green: `build`, `Vercel`, `Dependency audit`, `scan`, `Review Gate`, `Surface Guard`.
- `main` is protected, requires up-to-date branches, and takes squash merges. Delete the branch after merge.

## Protected surfaces

Surfaces listed in [`.github/protected-surfaces.json`](.github/protected-surfaces.json) — currently the homepage and the offer pages — must be evolved, not replaced. Include a Surface change brief in the pull request body that states how every listed job survives (`job: how it survives`). Rearchitecting a surface, or changing a locked one, needs the `surface-approved` label from a maintainer, re-applied after any new commit.

## MCP contract changes

If you change an MCP tool name, schema, handler, or edge runtime route, regenerate the contract snapshot and commit the diff with the change:

```powershell
pnpm run mcp:snapshot
```

## Secrets and credentials

Never commit API keys, tokens, private keys, `.env` files, or customer data. Use `.env.example` placeholders. If you suspect a credential leaked, follow [`SECURITY.md`](SECURITY.md) and do not open a public issue.

## Commit messages

Conventional Commits: `type(scope): summary` — `feat`, `fix`, `docs`, `chore`, `test`, `ci`, `refactor`. Use the body to explain why, not what the diff already shows.

## Releases

Only maintainers cut releases, and the process is in [`RELEASING.md`](RELEASING.md). A tag push creates a **draft** GitHub release; publication and any public changelog route are separate, reviewed steps.

## Conduct and support

By participating you agree to the [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md). Report vulnerabilities privately through [`SECURITY.md`](SECURITY.md); usage questions are covered in [`SUPPORT.md`](SUPPORT.md).
