# Stack decision matrix

Verified 2026-12-04 against each project's README and docs. Re-check before buying hardware.

## The four runtimes

| | Hermes Agent | OpenClaw | BrowserOS neo | Coding harness (Claude Code / Codex) |
|---|---|---|---|---|
| **What it is** | Self-improving agent from Nous Research with a built-in learning loop: writes skills from experience, curated memory, cross-session search | Personal assistant that runs on your devices and answers in your chat apps through a gateway | A browser your existing agents drive over MCP, signed in as you, sessions replayable | Repo-scoped agent for code, content and data work |
| **Where it runs** | Laptop, $5 VPS, GPU box, or serverless backends (Modal, Daytona) that hibernate when idle | macOS, Linux, WSL2; gateway process on your machine | Desktop app on macOS, Windows, Linux | Your terminal, IDE or a cloud sandbox |
| **Talks to you via** | TUI, desktop app, Telegram, Discord, Slack, WhatsApp, Signal from one gateway | Your chat apps via the gateway | It doesn't — your agent talks to it | Terminal / IDE / web |
| **Models** | Any: Nous Portal, OpenRouter, OpenAI, Anthropic, local endpoints; switch with `hermes model` | Any supported provider | Uses the calling agent's model | Vendor model |
| **Scheduling** | Built-in cron, natural-language jobs, delivery to any connected platform | Via its automation/skills layer | n/a | External (CI, cron, trigger services) |
| **Skills** | agentskills.io-compatible SKILL.md, plus autonomous skill creation | ClawHub registry, git and local skill installs (`openclaw skills install`) | n/a | SKILL.md (Claude Code), AGENTS.md |
| **License** | MIT | Open source (check repo) | AGPL-3.0 | Commercial |

## Pick by job

| Job | Pick | Why |
|---|---|---|
| A weekly research brief delivered to Telegram every Monday | **Hermes Agent** | Native cron + delivery + memory of last week's brief |
| An assistant that triages leads and drafts replies in your existing chats | **OpenClaw** | Gateway-first design, lives where your conversations already are |
| Checking your Whop / Gumroad dashboards, competitor listings, logged-in research | **BrowserOS neo** driven by your harness | Uses your sessions without exporting cookies or passwords to a cloud agent |
| Building product files, pages, tests, PRs | **Coding harness** | Repo isolation, diffs, review |
| Everything at once | **Don't** | One runtime per job; connect them through files and approvals, not through each other |

## The combination we run

Coding harness builds and reviews in the repo → Hermes runs scheduled research and drafts into a folder → BrowserOS neo is the only thing allowed to touch logged-in web sessions, and only when a human starts the task → a human approves anything outbound.

## Disqualifiers

- You need guaranteed uptime for customers: none of these are SLA products. Use a managed service for customer-facing paths.
- You cannot keep a machine patched weekly: self-hosting an agent with shell access is a liability without updates.
