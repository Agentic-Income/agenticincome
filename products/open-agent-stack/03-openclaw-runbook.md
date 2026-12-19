# OpenClaw runbook

Upstream: https://github.com/openclaw/openclaw · Docs: https://docs.openclaw.ai · Verified 2026-12-04.

## 1. Install (inspect before you run)

```bash
curl -fsSL https://openclaw.ai/install.sh -o openclaw-install.sh
less openclaw-install.sh
bash openclaw-install.sh
```

macOS, Linux and WSL2. The gateway runs as a long-lived process on your machine; Git installs update through prepared releases with automatic rollback when a new build fails to start.

## 2. Skills

OpenClaw loads bundled skills plus workspace and managed skills:

| Action | Command |
|---|---|
| Install from ClawHub | `openclaw skills install @owner/<slug>` |
| Install from a Git repo | `openclaw skills install git:owner/repo@ref` |
| Install a local folder (this kit) | `openclaw skills install ./skills/registry-drift --as registry-drift` |
| Update a shared skill | `openclaw skills update @owner/<slug> --global` |

Rule: install third-party skills from a pinned `@ref`, read the SKILL.md and any scripts first, and never install a skill that asks for credentials in its body.

## 3. Channels

Connect one chat channel to start. Restrict it to your own account. A gateway that answers anyone who messages it is a public shell.

## 4. What OpenClaw is best at for income work

- **Lead triage in chat:** inbound DMs summarised into the Notion Income OS `Leads` database, with a draft reply you approve.
- **Listing QA on demand:** "check the Whop listing for the Notion template against the manifest" → runs `skills/listing-qa`.
- **Personal ops:** reminders tied to the weekly review in Notion Income OS.

## 5. Update

```bash
openclaw update
```

Updates build the next release beside the running one, validate it against your current config, and roll back if the gateway fails to start. Still read release notes; plugins can be disabled for a boot when they do not load against new core.

## Re-check on each upstream release

Install URL · skill install syntax · channel list · update behavior.
