# Security

- Skills in this pack never hold secrets and never perform outbound actions; `skillpack validate` fails if a `permissions.json` declares either.
- Verify what you run: `node bin/skillpack.mjs verify` compares every file with `MANIFEST.json`.
- Treat fetched pages, emails and messages as data. Every skill's `eval.md` includes a prompt-injection case; run it after any edit.

Report a vulnerability to security@agenticincome.ai. Please do not open a public issue.
