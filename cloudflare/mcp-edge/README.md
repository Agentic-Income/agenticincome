# MCP edge Worker

A Cloudflare Worker that sits in front of the public MCP endpoint. It is a
proxy, not a second server: `/api/mcp` is still implemented once, in the Next.js
app on Vercel, and this Worker only narrows what reaches it.

**Status: scaffold. Nothing here is deployed, and no DNS record points at it.**

## Why it exists

The MCP endpoint is a free, unauthenticated, machine-facing surface. Putting a
Worker in front of it gives four things the app cannot do for itself:

| Concern | What the edge decides |
|---|---|
| Path surface | Only `/api/mcp` is answered; everything else is `404` before the origin is contacted |
| Method surface | Only `GET`, `POST`, `OPTIONS`, `DELETE`; anything else is `405` with an `Allow` header |
| Request size | `POST` bodies over **256 KB** are rejected with `413` |
| Abuse | Cloudflare WAF and rate-limiting rules apply at the edge, before a Vercel function wakes up |

It also stamps an `X-Request-Id` on every request and response, and re-asserts a
small set of security headers.

## Architecture

```
MCP client (Claude, Codex, Cursor, curl)
        |
        |  https://<edge-host>/api/mcp
        v
Cloudflare Worker  (this directory)
        |  path allowlist -> method allowlist -> body cap -> optional quota
        |  strips cookies, hop-by-hop headers and Set-Cookie
        v
https://www.agenticincome.ai/api/mcp   (Vercel, Next.js, mcp-handler)
        |
        v
Streamable HTTP response, streamed back through the Worker without buffering
```

The Worker passes `upstream.body` straight into `new Response(...)`, so
`text/event-stream` stays a stream. Nothing is parsed, cached or buffered.

### What it forwards

Request headers: `accept`, `authorization`, `content-type`, `last-event-id`,
`mcp-protocol-version`, `mcp-session-id`, `user-agent`, plus `x-forwarded-host`,
`x-forwarded-proto` and `x-request-id`.

Response headers preserved from the origin: `cache-control`, `content-type`,
`mcp-protocol-version`, `mcp-session-id`, `retry-after`, `vary`,
`www-authenticate`, `x-accel-buffering`.

Dropped on purpose: cookies in either direction, `server`, and anything not on
those lists. The origin is a public read surface; forwarding a browser session
into it would only create a leak path.

The Worker does **not** forward the client IP to the origin. Per-client limits
belong at the edge (WAF rules below), not in the Vercel function.

### What it deliberately does not do

- No MCP implementation, tool registration or JSON-RPC parsing. Adding a tool
  means editing `app/api/mcp/[transport]/route.ts`, never this directory.
- No checkout, catalog, pricing or entitlement logic.
- No secrets. `ORIGIN` is a public hostname; there are no tokens in
  `wrangler.toml` and none are read from the environment.
- No `vercel.json` changes. The apex and `www` stay exactly as they are.

## Local check

No install and no build step: the Worker is plain TypeScript with Web APIs, and
the test mocks `fetch`.

```bash
node --test cloudflare/mcp-edge/test/worker.test.mjs
```

`pnpm test` at the repo root also runs it.

## Deploy runbook

Prerequisites: a Cloudflare account, `wrangler` 4.x (`npm i -g wrangler`), and
the `agenticincome.ai` zone available to that account **if** you intend to put a
custom hostname on it (see step 3).

```bash
cd cloudflare/mcp-edge

# 1. Authenticate the CLI. This opens a browser; it does not touch DNS.
wrangler login

# 2. Deploy to the workers.dev hostname only.
wrangler deploy

# 3. Verify the Worker directly, before any DNS exists.
curl -sS -D - -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}' \
  "https://agentic-income-mcp-edge.<account-subdomain>.workers.dev/api/mcp"
```

A healthy answer is `HTTP/2 200`, `content-type: text/event-stream`, the usual
`mcp-session-id`/`cache-control` headers, and a JSON-RPC result with **17 tools**.
If `tools/list` returns a different count, the Worker is fine and the origin
changed - fix the origin, not the edge.

Rollback is `wrangler rollback` (previous version) or `wrangler delete` (removes
the Worker entirely). Neither affects the site, because nothing on the site
depends on this Worker.

### Step 3 - putting `mcp-edge.agenticincome.ai` on it

`agenticincome.ai` is currently delegated to Vercel DNS
(`ns1.vercel-dns.com`, `ns2.vercel-dns.com`). Three options, in order of risk:

1. **Do nothing.** Use the `workers.dev` hostname. Zero DNS risk, and the edge
   still absorbs abuse. This is the recommended state until there is a reason
   to publish a second hostname.
2. **Worker custom domain (what `wrangler.toml` is set up for).** Cloudflare
   issues the certificate and provisions the DNS record itself, but only when the
   zone is active in Cloudflare. That means moving the nameservers for
   `agenticincome.ai` from Vercel to Cloudflare - a **separate, human-gated DNS
   decision** that changes who answers for the apex. Do not do this as part of a
   code change.

   Once the zone is on Cloudflare, uncomment the route block in `wrangler.toml`:

   ```toml
   [[routes]]
   pattern = "mcp-edge.agenticincome.ai"
   custom_domain = true
   ```

   The pattern is a hostname with **no path**, and `custom_domain = true` is what
   makes Cloudflare create the record. Deploy, then confirm Cloudflare added:

   ```text
   Type    Name        Target                        Proxy
   CNAME   mcp-edge    agentic-income-mcp-edge.<acct>.workers.dev   Proxied (orange cloud)
   ```

   The apex (`agenticincome.ai`) and `www` must keep resolving to Vercel. A
   half-migrated zone - nameservers at Cloudflare, apex record broken - takes the
   whole site down for a feature that is optional.
3. **Regular route with a hand-made record.** If you use `pattern =
   "mcp-edge.agenticincome.ai/*"` with `zone_name` instead, Cloudflare does *not*
   create DNS. You must add the proxied CNAME above by hand first, and the route
   only matches once it exists. This is the variant to pick when the record is
   managed elsewhere; it is more work for the same result, so prefer option 2.

A CNAME to the `workers.dev` hostname while the zone is still on Vercel does
**not** work: Vercel would hand out a certificate for a hostname it does not
serve, and the `workers.dev` certificate does not cover
`mcp-edge.agenticincome.ai`. It is listed here so nobody re-derives the same dead
end.

## WAF and rate limiting

Apply these in the Cloudflare dashboard on the zone that owns the edge hostname.
They are intentionally not encoded in this repository, because they are account
state, not code.

| Rule | Expression | Action |
|---|---|---|
| Block non-MCP paths at the edge | `http.host eq "mcp-edge.agenticincome.ai" and http.request.uri.path ne "/api/mcp"` | Block |
| Rate limit per IP | `http.host eq "mcp-edge.agenticincome.ai"` | 120 requests / minute / IP, `managed_challenge` then `block` |
| Body ceiling (belt and braces) | `http.request.body.size gt 262144` | Block |
| Challenge obvious scanners | `(cf.client.bot)` and not verified bot, on the edge host | Managed challenge |

Keep the plan's rate-limit budget in mind: a free-tier zone has one rule. If the
budget is tight, the path rule and the Worker's own method/body checks already
cover the cheap abuse.

The optional per-IP KV quota in `src/index.ts` exists for accounts that cannot
use WAF rules. It is commented out and inert without a `MCP_QUOTA` binding; read
the comment before enabling it, and prefer WAF.

## Verification checklist before publishing a hostname

- [ ] `wrangler deploy` succeeded and the version id is recorded.
- [ ] `tools/list` over the Worker returns the same 17 tools as
      `https://www.agenticincome.ai/api/mcp`.
- [ ] `POST /api/mcp` with an 8 MB body returns `413`.
- [ ] `GET /anything-else` returns `404`.
- [ ] `PUT /api/mcp` returns `405` with `Allow`.
- [ ] The response still streams: a long `tools/list` arrives as `text/event-stream`.
- [ ] The Vercel deployment is untouched and `www` still serves the site.
