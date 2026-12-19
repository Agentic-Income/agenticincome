# Income Stream Playbooks

Six income streams written as operating plans instead of pitches: the buyer job, unit economics with sourced fees, a 30-day build plan, the honest labor floor, the failure modes, and the rule that tells you to stop. No income figures, no screenshots, no testimonials. The payment-rails and trading chapters are education and risk mapping, not financial advice and not signals.

## Read

| File | Stream |
|---|---|
| `docs/00-index.md` | Proof grades and how to use the set |
| `docs/00-stream-scorecard.md` | Score any stream before you start |
| `docs/01-agent-as-a-service.md` | Scoped agent builds for businesses |
| `docs/02-digital-product-line.md` | Kits, templates and packs on Whop, Gumroad, Notion and Polar |
| `docs/03-disclosed-affiliate-publication.md` | Comparison pages with disclosed, verified payer routes |
| `docs/04-open-source-to-paid-edition.md` | MIT or AGPL source with a paid packaged edition |
| `docs/05-agent-payment-rails-and-smart-contracts.md` | x402, machine payments and testnet contract labs |
| `docs/06-trading-automation-risk-map.md` | What you can and cannot build and sell |
| `docs/SOURCES.md` | Every source with its retrieval date |

## Use the tools

Node 20 or newer, nothing to install.

```bash
node bin/streams.mjs new my-stream.json          # blank scorecard: write the kill rule first
node bin/streams.mjs score my-stream.json        # under 12 don't start, 12-17 start with the kill rule, 18+ start
node bin/streams.mjs fees --price 29             # net per sale on Whop, Gumroad, Polar and Notion
node bin/streams.mjs fees --price 49 --affiliate 0.4
```

A scorecard without a kill rule that contains a number scores 0, as the chapter says. Fee rows in `data/fees.json` carry their source URL and the date the fee sentence was last read; re-check before you set a price.

## Free alternatives

The fee pages linked in `data/fees.json` and each platform's own seller documentation are free. These chapters add the comparison, the labor floor and the stop rule on top.

## License

Personal commercial license, see `LICENSE.md`. Support: hello@agenticincome.ai.
