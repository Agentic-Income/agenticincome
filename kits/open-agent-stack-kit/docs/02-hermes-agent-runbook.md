# Hermes Agent runbook

Upstream: https://github.com/NousResearch/hermes-agent · Docs: https://hermes-agent.nousresearch.com · License: MIT · Verified 2026-12-04.

## 1. Install (inspect before you run)

Upstream offers a one-line `curl … | bash`. Do not pipe a remote script into a shell on a box that will hold API keys. Download, read, then run:

```bash
curl -fsSL https://hermes-agent.nousresearch.com/install.sh -o hermes-install.sh
less hermes-install.sh          # read it: what it downloads, where it writes
bash hermes-install.sh
source ~/.bashrc                # or ~/.zshrc
hermes doctor
```

Windows (native): download `https://hermes-agent.nousresearch.com/install.ps1`, read it, then run it in PowerShell. Native installs live under `%LOCALAPPDATA%\hermes`; Linux, macOS and WSL2 under `~/.hermes`. Android uses the Termux APT repository, not this script.

## 2. Configure

```bash
hermes setup        # full wizard
hermes model        # choose provider + model; no code changes to switch later
hermes tools        # enable only the tools the job needs
hermes config get   # print current values
```

Two provider paths:

- **Bring your own keys.** One key per backend (model, search, TTS, browser). Most control, most bookkeeping.
- **Nous Portal** (`hermes setup --portal`). One subscription covering models plus a tool gateway (search, image, TTS, cloud browser). Check what's wired with `hermes portal info`. Per-backend, so you can still BYOK selectively.

Decision rule: start on Portal if you want a running agent tonight; move high-volume backends to BYOK once `06-cost-and-model-routing.md` shows the cheaper route.

## 3. Pick a terminal backend before giving it shell access

Hermes ships local, Docker, SSH, Modal, Daytona and Vercel Sandbox backends. For income workflows:

| Backend | Use when |
|---|---|
| Docker | Default. The agent's shell is a container, not your laptop |
| Modal / Daytona | You want it always reachable but nearly free while idle (environment hibernates) |
| SSH to a dedicated VPS | You want a separate box with nothing else on it |
| Local | Only for read-only research skills; never with messaging connected |

## 4. First run

```bash
hermes
```

Ask it to load `skills/registry-drift/SKILL.md` from this kit (or install it with `node bin/oas.mjs skills install --target hermes`) and run it against your own payer list. Read the output. Fix the skill, not the output.

## 5. Connect one messaging channel

```bash
hermes gateway
```

Connect exactly one platform (Telegram is simplest). Restrict it to your own user ID. Apply `05-security-baseline.md` controls 4–7 first.

## 6. Schedule

Hermes's cron takes natural language and delivers to any connected platform. Paste a recipe from `08-schedule-recipes.md` verbatim — each one ends at "deliver the draft to me", never "send" or "publish".

## 7. The learning loop — keep it honest

Hermes creates and refines skills after complex tasks and persists memory with periodic nudges. That is the point of it, and it is also drift. Monthly:

- List the skills it created; delete any you would not have written.
- Read its memory of you; remove anything stale or wrong.
- Diff your kit skills against the versions it modified; keep changes deliberately.

## 8. Update

```bash
hermes update && hermes doctor
```

Weekly. Read the changelog first. Upstream moves fast (thousands of commits a month); pin to a release before a week where you cannot babysit it.

## Migrating from OpenClaw

Hermes documents an OpenClaw migration path in its README. Run it on a copy of your OpenClaw workspace, never the live one.

## Re-check on each upstream release

Install URLs · command names in sections 2 and 5 · supported backends · Portal tool list.
