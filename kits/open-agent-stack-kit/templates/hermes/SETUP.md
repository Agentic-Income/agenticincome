# Hermes Agent stack — created {{date}}

Backend: **{{backend}}**. Full runbook: `docs/02-hermes-agent-runbook.md` in the kit.

## 1. Install (inspect first)
```bash
./install.sh          # downloads and prints the SHA-256; read hermes-install.sh
EXPECTED_SHA256=<hash> ./install.sh --run
hermes doctor
```
Windows: `.\install.ps1`, read the file, then `.\install.ps1 -Run`.

## 2. Configure
```bash
hermes setup        # or: hermes setup --portal
hermes model
hermes tools        # enable only what the job needs
```
Set the terminal backend to **{{backend}}** before enabling shell tools.

## 3. Skills
```bash
node <kit>/bin/oas.mjs skills install --target hermes
```

## 4. Baseline before any channel
Fill `baseline.json` (status + evidence per manual control), then:
```bash
node <kit>/bin/oas.mjs baseline --root . --check
```
It must print 12 of 12 before you run `hermes gateway`.

## 5. Schedules
Paste prompts from `cron/` into Hermes's cron one at a time, after a clean manual run of the skill.
