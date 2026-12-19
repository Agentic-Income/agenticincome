# OpenClaw stack — created {{date}}

Full runbook: `docs/03-openclaw-runbook.md` in the kit.

## 1. Install (inspect first)
```bash
./install.sh                              # downloads, prints SHA-256; read openclaw-install.sh
EXPECTED_SHA256=<hash> ./install.sh --run
```

## 2. Skills from this folder
```bash
./install-skills.sh
```
Third-party skills: vet first with `node <kit>/bin/oas.mjs scan <skill-folder>`, then install from a pinned `@ref`.

## 3. One channel, one owner
Restrict the channel to `CHANNEL_ALLOWED_USER_ID`. A gateway that answers anyone is a public shell.

## 4. Baseline
```bash
node <kit>/bin/oas.mjs baseline --root . --check
```
