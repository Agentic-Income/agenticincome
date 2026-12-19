# Open Agent Stack Kit

Run self-hosted agents for the work around a small digital-product business on hardware you control, with approval gates that stop them from acting for you unsupervised. Covers [Hermes Agent](https://github.com/NousResearch/hermes-agent), [OpenClaw](https://github.com/openclaw/openclaw) and [BrowserOS neo](https://www.browseros.com). Upstream behaviour verified 2026-12-04.

The kit contains no upstream source code. It is configuration, tooling, runbooks and skills we wrote. You bring your own model keys.

## Ten minutes to a hardened stack

Node 20 or newer, nothing else to install.

```bash
node bin/oas.mjs doctor                              # what is installed, what is missing
node bin/oas.mjs init hermes --dir ./stack --backend docker
cd stack && cat SETUP.md                             # inspect-first install, config, schedules
node ../bin/oas.mjs baseline --root . --check        # 12 security controls; must pass before any channel
```

`init` also takes `openclaw` and `browseros`. Hermes refuses a `local` backend, because that hands the agent your own shell.

## What is in the box

| Path | What it does |
|---|---|
| `bin/oas.mjs` | `doctor`, `init`, `baseline`, `scan`, `kill`, `skills` |
| `templates/hermes` | Download-read-run installers for Linux, macOS and Windows with SHA-256 pinning, `.env.example`, setup checklist, four cron prompts that end at a draft |
| `templates/openclaw` | The same inspect-first installer, a local skill registration script, channel lockdown steps |
| `templates/browseros` | Agent browser profile policy and read-tier prompts for listing parity, competitor shelf scans and fee page re-checks |
| `baseline/controls.json` | The twelve controls. Four are checked automatically from your files (no pipe-to-shell installs, no keys in prompts or skills, no payment secrets, no skill with outbound actions); the other eight need your written evidence |
| `skills/` | The six hardened skills, also sold alone as the Hardened Skill Pack. Install with `node bin/oas.mjs skills install --target hermes` (or `claude`, `codex`, `openclaw`) |
| `docs/` | Decision matrix, three runtime runbooks, the security baseline, cost and model routing, kill and rollback, schedule recipes |

## Vet a third-party skill before installing it

```bash
node bin/oas.mjs scan ./downloaded-skill
```

It fails on pipe-to-shell installers, credentials written into files, and payment, wallet or exchange secrets, and it warns when a skill asks for a key in its instructions or makes network calls from a script. Public skill registries have carried credential-stealing skills, see https://snyk.io/articles/clawdhub-malicious-campaign-ai-agent-skills/ (reported 2026).

## Stop everything

```bash
node bin/oas.mjs kill
```

## Operating principle

The agent drafts, checks and prepares. A person approves anything that leaves the building: a customer email, a published page, a price change, a payment. Every skill and every schedule ends at a draft.

## Not included

Hosted infrastructure, model credits or subscriptions. Any autonomous trading, spending or sending capability.

## Prefer a managed option?

If you would rather not run agents yourself, a hosted assistant with a narrow tool list (for example Claude or ChatGPT with only read-only connectors) covers drafting and research with less setup. This kit is for people who want the runtime on their own machine.

## Updates and license

Pull from this repository; tagged releases also attach a zip. Personal commercial license, see `LICENSE.md`. Support: hello@agenticincome.ai.
