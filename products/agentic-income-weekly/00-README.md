# Agentic Income Weekly

The free, sourced weekly ledger for people building agentic income: which payer terms went stale, which platform fees and model prices moved, which agent-stack releases matter, and five signals with a do / watch / ignore call. The deep layer (build of the week, Private Intel) lives inside the Agentic Income Lab.

- **Product ID:** `agentic-income-weekly` (free; lead magnet for the Lab)
- **Cadence:** every Monday.
- **Rule:** a signal without an https source and a date does not ship. An issue without valid signals is marked `draft` by the generator and is not posted.

## Pipeline

```
weekly-brief skill  ──►  signals/<YYYY>-W<NN>.json   (5 sourced signals, human-reviewed)
                              │
data/programs.json ─┐         ▼
vault/*.json ───────┼──►  pnpm weekly:report  ──►  issues/<YYYY>-W<NN>.md  (status: ready | draft)
                    │
                    └── registry drift · fee watch · source health · experiments (deterministic)
```

1. Run the `weekly-brief` skill (`products/open-agent-stack/skills/weekly-brief/`) in Hermes, OpenClaw or Claude Code. It writes `signals/<week>.json`.
2. A human reads the signals file and deletes anything weak.
3. `pnpm weekly:report` (or `node scripts/weekly-report.mjs --date YYYY-MM-DD`) writes `issues/<week>.md` and prints `ready` or `draft` with the reasons.
4. A human posts a `ready` issue to the Whop feed and, later, the Gumroad/Beehiiv list. Nothing is posted automatically.

The schedule for steps 1 and 3 is recipe 1 in `products/open-agent-stack/schedules/recipes.md`.

## Sections

| # | Section | Source | Edition |
|---|---|---|---|
| 1 | Signals | `signals/<week>.json` | Free |
| 2 | Registry drift | `data/programs.json` (60-day window) | Free |
| 3 | Fee watch | `vault/supply-chain.json` payments + agent-payments rows | Free |
| 4 | Source health | `vault/verification.json` | Free |
| 5 | Experiments | `vault/experiments.json` | Free |
| 6 | Build of the week | Lab post with files | Lab only |

## Issues

- `issues/2026-W49.md` — issue 001.
