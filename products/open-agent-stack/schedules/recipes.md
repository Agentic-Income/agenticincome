# Scheduled job recipes

Paste each prompt into Hermes's cron (natural language) or your scheduler. Every recipe ends at a delivered draft. None sends, publishes or pays.

## 1. Weekly brief — Mondays 07:00
> Every Monday at 07:00, run the weekly-brief skill, then run `pnpm weekly:report` in the agenticincome repo with the signals file you wrote. Deliver the generated issue file path and the list of any signals you discarded for lack of a source to me on Telegram. Do not publish.

## 2. Monthly term re-verification — 1st of the month 08:00
> On the first day of each month at 08:00, run the registry-drift skill against data/programs.json with a 60-day window. Deliver the draft report to me. Do not edit the registry.

## 3. Listing parity audit — Fridays 16:00
> Every Friday at 16:00, ask me to start a BrowserOS neo read-only session, then run listing-qa for every SKU whose Whop status is listed. Deliver the pass/fail table. Do not edit listings.

## 4. Nightly backup — 02:00
> Every night at 02:00, archive the agent's config, memory and skills directories (excluding secrets files) to the backup location and keep 14 days. Deliver a one-line success or failure note.

## Human gate on every recipe
If a recipe output proposes a change, the change is made by a person, in the tool, after reading the draft.
