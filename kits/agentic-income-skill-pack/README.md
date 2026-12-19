# Agentic Income — Hardened Skill Pack

Six agent skills for the jobs around a small digital-product business: reviewing copy before it ships, checking storefront listings, re-verifying affiliate terms, drafting comparisons, triaging leads and writing a sourced weekly brief. Every skill ends at a draft a person approves. None of them sends, publishes, spends or holds a key.

| Skill | Job | Deterministic check |
|---|---|---|
| `claims-gate` | Five-gate review of customer-facing copy (regulated claims, citations, voice, filler, structure) | `skillpack claims <files>` |
| `listing-qa` | Check a Whop, Gumroad or Notion listing against your product manifest | `skillpack listing --manifest … --sku … --listing …` |
| `registry-drift` | Find affiliate or payer terms past their re-verification window | `skillpack drift <registry.json\|csv>` |
| `comparison-draft` | Situation-based tool comparison with disclosure placed before the first compensated link | — (model-run, eval cases in `eval.md`) |
| `lead-triage` | Classify inbound messages and draft a reply for your approval | — |
| `weekly-brief` | Collect at most five sourced changes for a weekly issue | — |

Each skill folder holds:

- `SKILL.md` in the [agentskills.io](https://agentskills.io/specification) format, so it loads in Claude Code, Codex, Hermes Agent and OpenClaw.
- `permissions.json` declaring what it reads and writes, which hosts it may reach, the secrets it needs (always none) and its outbound actions (always none).
- `eval.md` with at least three cases, one of them a prompt-injection case.

## Install

Requires Node 20 or newer. No dependencies to install.

```bash
node bin/skillpack.mjs validate                  # every skill passes the structural checks
node bin/skillpack.mjs verify                    # every file matches MANIFEST.json (SHA-256)
node bin/skillpack.mjs install --target claude   # ~/.claude/skills
node bin/skillpack.mjs install --target codex    # ~/.agents/skills
node bin/skillpack.mjs install --target hermes   # ~/.hermes/skills (or $HERMES_HOME/skills)
node bin/skillpack.mjs install --target openclaw # prints the `openclaw skills install` commands
```

Add `--scope project` to install into the current repository (`.claude/skills` or `.agents/skills`), `--only claims-gate,listing-qa` to pick skills, `--dry-run` to see the plan and `--force` to overwrite an installed copy.

## Run the checks without an agent

```bash
node bin/skillpack.mjs claims landing.md listing.md
node bin/skillpack.mjs drift data/programs.json --window 60 --out drafts/registry-drift.md
node bin/skillpack.mjs listing --manifest products/storefronts/manifest.json --sku notion-income-os --listing listings/notion-income-os.md
```

`claims` and `listing` exit with code 1 on a failure, so you can put them in CI in front of any page or listing change.

## Change a skill safely

1. Edit `SKILL.md`.
2. Run its `eval.md` cases by hand or in your harness's eval runner.
3. `npm run check` (structure, hashes, tests). Then `npm run manifest` to record the new hashes.

## Updates

Pull from this repository. Each tagged release also ships a zip on the Releases page.

## License

Personal commercial license, see `LICENSE.md`. Questions: hello@agenticincome.ai.
