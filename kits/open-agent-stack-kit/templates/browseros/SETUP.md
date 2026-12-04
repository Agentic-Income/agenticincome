# BrowserOS neo setup — created {{date}}

Full runbook: `docs/04-browseros-neo-runbook.md` in the kit.

1. Download BrowserOS neo from https://www.browseros.com/download/ and click **Connect** to register it with your agent over MCP.
2. Create a dedicated profile following `profile-policy.md`. Record the profile name in `baseline.json` under `browser-profile-isolation`.
3. Start with the read-tier prompts in `prompts/`. Every prompt states its tier; escalate per task, never in standing config.
4. After any draft- or act-tier session, keep the replay ID next to the change.
