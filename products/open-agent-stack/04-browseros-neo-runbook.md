# BrowserOS neo runbook

Upstream: https://www.browseros.com · https://github.com/browseros-ai/BrowserOS · License: AGPL-3.0 · Verified 2026-12-04.

BrowserOS neo is a separate browser built for agents: your existing agent (Claude Code, Codex, Cursor, Cowork and others) drives it over MCP, using sessions you are already signed in to, locally, with every session replayable. The original BrowserOS is the browser you drive yourself with agents built in. This runbook is about neo.

## Why it belongs in an income stack

Most of the dashboards that matter — Whop, Gumroad, Notion, affiliate portals, Stripe — have no API you can get, or no API for the thing you need. The usual workaround is exporting cookies or passwords to a cloud agent. neo removes that: the logins stay in a local browser profile, and the agent asks the browser to act.

## 1. Install

Download from https://www.browseros.com/download/ for your OS. Click **Connect** to register it as an MCP server with your agent.

## 2. Use a dedicated profile

Create a browser profile that holds only the accounts the agent may touch (for example: Whop creator dashboard, Gumroad, competitor research). Never your primary email, bank or exchange.

## 3. Permission tiers

| Tier | Agent may | Example |
|---|---|---|
| Read | open, read, screenshot | "Read my Whop products page and list each product's price and status" |
| Draft | type into forms without submitting | "Fill the Gumroad listing from listings/notion-income-os.md, do not publish" |
| Act | submit | Only with you watching, one action per instruction |

Default to Read. Escalate per task, in the prompt, never in standing config.

## 4. Replay is your audit log

After any Draft or Act session, open the replay and confirm what was typed and clicked. Keep the replay ID next to the change in your log.

## 5. Recipes

- **Listing parity check:** read every live Whop listing and compare price, title and status to `products/storefronts/manifest.json`; output a diff.
- **Competitor shelf scan:** read the top Whop and Gumroad listings for a query, record price, format and claims into the market sheet; flag income claims.
- **Fee page re-check:** open the Whop and Gumroad fee pages and compare with `channelFees` in the manifest.

## Re-check on each upstream release

Connect flow · supported agents · profile handling · replay availability.
