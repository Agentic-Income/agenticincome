# 05 — Agent payment rails and smart contracts

**Buyer job:** developers want agents that can pay and be paid per call, and contracts their agents can write and test safely.

**Proof quality:** verified rail terms; third-party volume still thin. Treat pay-per-call as an experiment (vault exp-005), not a stream.

## Verified rail terms (retrieved 2026-10-25)
| Rail | Term | Source |
|---|---|---|
| Coinbase x402 facilitator | First 1,000 on-chain facilitator transactions a month free; $0.001 each after | https://docs.cdp.coinbase.com/x402/seller/facilitator |
| Stripe machine payments | Card payments via shared payment tokens: 0.50 USD minimum; stablecoin minimum 0.01 USDC | https://docs.stripe.com/payments/machine |

## What you can sell
- **Smart-contract agent lab:** Foundry plus an agent that writes, tests and audits contracts on testnet only. Deliverable: repo template, test suite, audit checklist.
- **Pay-per-call endpoint:** a useful read-only tool (research, data lookup) behind x402, priced per call. Experiment first.
- **On-chain research agent:** reads and summarises chain data. No recommendations.

## What you don't sell
Token launches, managed wallets, custody, yield products, or anything that executes for a customer. Under MiCA, crypto-asset services (custody, execution, advice, portfolio management) need an authorisation or passport (https://vaspready.com/netherlands/). Not legal advice — check with counsel in your jurisdiction.

## Kill rule
Fewer than 100 paid calls from third parties in 60 days → keep it as a free tool and stop pricing it.
