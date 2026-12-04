# Cost and model routing

Prices from `vault/supply-chain.json` (official pricing pages, retrieved 2026-10-25). List prices per million tokens; re-check the source before budgeting.

| Tier | Example models (input / output per MTok) | Route these jobs here |
|---|---|---|
| Bulk | Claude Haiku 5.5 ($0.10 / $0.50) · GPT-6 Luna ($0.10 / $0.50) · gpt-oss-120b on Groq ($0.15 / $0.60) | Classification, extraction, fee-page diffing, lead triage first pass |
| Working | Claude Sonnet 5.5 ($2 / $10) · GPT-6.1 Sol ($2 in, $10 out) | Drafting listings, weekly brief sections, comparison drafts |
| Judgment | Claude Opus 5.5 ($4 / $20) · Fable 5.1 ($10 / $50) · GPT-6 Astra ($10 / $50) | Final claims review, strategy memos, anything a customer will read unedited |

Sources: https://platform.claude.com/docs/en/about-claude/pricing · https://developers.openai.com/api/docs/pricing · https://console.groq.com/docs/models

## Routers

- OpenRouter: 5.5% fee on credit purchases (Standard); BYOK free up to $25,000 of list-price inference per month, 5% after. https://openrouter.ai/pricing
- Vercel AI Gateway: no markup on tokens. https://vercel.com/docs/ai-gateway/pricing

## Worksheet

```
job:                     weekly brief
runs per month:          4
input tokens per run:    ______   (sources + last issue)
output tokens per run:   ______
model:                   ______   (tier above)
cost per run:            (in/1e6 × input price) + (out/1e6 × output price) = ______
monthly cost:            runs × cost per run = ______
price of the product it feeds: ______
inference as % of price: ______   (flag if > 10%)
```

Rule: inference is a cost line inside a product priced per outcome, never the product itself. If a job's cost per run exceeds 10% of what one buyer pays per month, move it down a tier or cache its inputs.
