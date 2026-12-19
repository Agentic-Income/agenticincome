# Agentic Income Skills Sampler

Three free agent skills for checking your own storefront work before it ships. Each one ends at a draft you approve; none sends, publishes, spends or holds a key.

| Skill | Job | Run it without an agent |
|---|---|---|
| `claims-gate` | Review customer-facing copy for regulated claims, unsourced numbers and filler | `node bin/skillpack.mjs claims page.md` |
| `listing-qa` | Check a Whop, Gumroad or Notion listing against your product manifest | `node bin/skillpack.mjs listing --manifest m.json --sku id --listing l.md` |
| `registry-drift` | Find affiliate or payer terms past their re-verification date | `node bin/skillpack.mjs drift programs.json --window 60` |

Every skill ships with `permissions.json` (what it reads, writes and may contact; secrets and outbound actions are always empty) and `eval.md` (cases including a prompt-injection case). `MANIFEST.json` holds the SHA-256 of every file.

## Install

Node 20 or newer, nothing else.

```bash
git clone https://github.com/Agentic-Income/agentic-income-skills-sampler
cd agentic-income-skills-sampler
node bin/skillpack.mjs validate && node bin/skillpack.mjs verify
node bin/skillpack.mjs install --target claude   # or codex | hermes | openclaw
```

## Use it in CI

```yaml
- run: node bin/skillpack.mjs claims content/**/*.md
```

`claims` and `listing` exit with 1 on a failure.

## The full pack

The Hardened Skill Pack adds `comparison-draft`, `weekly-brief` and `lead-triage`. It is sold on the Agentic Income Whop store, and it is also included in the Open Agent Stack Kit: https://agenticincome.ai/kits/hardened-skill-pack

Prefer building your own? The [agentskills.io specification](https://agentskills.io/specification) and [Anthropic's public skills repository](https://github.com/anthropics/skills) are good free starting points.

MIT licensed.
