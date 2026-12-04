# 01 — Agent-as-a-Service

**Buyer job:** a business owner wants one workflow (lead triage, content repurposing, reporting) running reliably in their own accounts, without hiring.

**Proof quality of the market:** platform data — Whop Trends shows done-for-you service builds as its fastest-growing tracked industry over the research window, and AI-agency programs at $1.35M across 38 sellers in the 30 days to 2026-12-02, down 45.7% (https://whop.com/trends/). Read that as: the course market is saturating; the build market is not.

## Offer shape
- Fixed scope, one workflow, ten working days, in the client's own repo and accounts.
- Deliverables: scope brief, implementation on an isolated branch, tests, preview, handoff checklist.
- Price anchor: $2,500–5,000 per scoped build (research-pass proposal). Retainer optional, never required.

## Unit economics (template)
```
price                         P
payment fee (Polar 5% + $0.50 / Stripe 2.9% + $0.30)   F
inference + tools during build                          C  (see open-agent-stack/06)
your hours × your floor rate                            H
gross margin = (P − F − C − H) / P
```
Fee sources: https://polar.sh/docs/merchant-of-record/fees · https://stripe.com/us/pricing

## 30-day plan
- Week 1: pick one workflow you have run for yourself. Write the scope page.
- Week 2: 15 qualified conversations. Offer a paid scope call.
- Week 3: deliver one build; record the handoff.
- Week 4: write the case with the client's permission; numbers only from their dashboard, labelled.

## Labor floor (estimate)
8–15 h/week while selling; 25–40 h per build.

## Failure modes
- Selling "AI agents" instead of a workflow. Fix: name the workflow in the headline.
- Custody creep: holding client keys or payment accounts. Fix: client owns every account; you get scoped access that expires.
- Unbounded maintenance. Fix: the handoff checklist plus a priced retainer, both optional.

## Kill rule
No paid scope call after 15 qualified conversations.
