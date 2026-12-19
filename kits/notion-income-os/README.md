# Notion Income OS

One Notion workspace that runs every income stream, experiment, offer and payer term, with a kill rule on every stream and a receipt on every result. Eight related databases, four formulas, and a one-command provisioner so you skip the 45-minute manual build.

Works on the Notion free plan and up.

## Option A: one command (about two minutes)

1. In Notion, create an empty page called **Income OS**.
2. Create an internal integration at https://www.notion.so/profile/integrations, copy its secret, and share the **Income OS** page with it (page menu → Connections).
3. Copy the page ID from its URL (the 32 characters at the end).

```bash
export NOTION_TOKEN=secret_...            # PowerShell: $env:NOTION_TOKEN="secret_..."
node bin/notion-os.mjs validate
node bin/notion-os.mjs provision --parent <page-id>              # with the illustrative EXAMPLE rows
node bin/notion-os.mjs provision --parent <page-id> --no-examples
```

It creates Streams, Offers, Experiments, Payers, Fee Calculator, Leads, Decisions and Weekly Reviews, with the relations to Streams, the select options, number formats and the formulas (`Days to kill review`, `Kill review due`, `Re-verify by`, `Re-verify overdue`, `Net per sale`). The Notion API cannot create linked dashboard views, so add those by hand from `docs/01-build-guide.md` step 5 (five minutes).

The token is read from the environment only. It is never written to disk or logged. Revoke the integration when you are done if you won't re-run the script.

## Option B: import by hand

Follow `docs/01-build-guide.md`: import each file in `csv/`, set property types from `docs/02-property-spec.md`, add relations and formulas.

## Make it yours

- Edit `csv/*.csv` with your own rows, then run `node bin/notion-os.mjs validate`. It checks every select value, date, number and URL against `schema/income-os.json` before anything reaches Notion.
- Add a property in `schema/income-os.json` and a matching CSV column; `plan` shows what will be created.

Rows marked `EXAMPLE` are structure, not results. `docs/04-filled-example.md` walks one stream from idea to keep-or-kill, labelled illustrative.

## Prefer not to use Notion?

The CSVs open in any spreadsheet, and the same structure works in Airtable or a plain Google Sheet. The property spec in `docs/02-property-spec.md` is the portable part.

## License

Personal commercial license, see `LICENSE.md`. Do not resell the template. Support: hello@agenticincome.ai.
