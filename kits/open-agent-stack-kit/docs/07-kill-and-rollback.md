# Kill and rollback

## Stop everything (under one minute)

1. Stop the gateway / agent processes (`systemctl stop`, `docker stop`, or quit the desktop app).
2. Revoke the channel token (Telegram bot, Discord app) at the platform — this cuts inbound even if a process survives.
3. Rotate any API key the agent held. Provider dashboards first, then the runtime config.
4. Sign the BrowserOS neo profile out of every account.

## Roll back

- Hermes: reinstall the last known-good release; restore `~/.hermes` from your nightly backup (see `08-schedule-recipes.md`, recipe 4).
- OpenClaw: updates already keep the previous release and roll back on a failed start; to force it, reinstall the prior tag.
- Skills: your kit skills live in git. `git diff` against the agent-modified copies; restore what you did not approve.

## Audit (same day)

- Read the last 48 hours of agent transcripts and BrowserOS neo replays.
- List every outbound action. Each must map to a human approval. Any that doesn't is the incident.
- Write three lines in your Notion Income OS `Decisions` log: what happened, what changed, which control failed.
