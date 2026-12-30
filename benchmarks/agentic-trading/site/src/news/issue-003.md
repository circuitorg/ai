---
title: "Agentic trading weekly, issue 3"
issue: 3
window: 2026-12-10 to 2026-12-16
dateline: "Issue 003 · 10 Dec to 16 Dec 2026"
---
Polymarket moved its prediction-market exchange to the rebuilt NEX engine on 14 Dec, and its own tests put p99 order placement about 200 times faster. Coinbase opened 57 stock perps to US traders on 15 Dec. Ledger traced a private-key exposure in eight apps to a random-number bug in its OS.

| Platform / Protocol | Development | Primary Source / Impact |
| --- | --- | --- |
| Polymarket | [NEX exchange live, 14 Dec](#item-polymarket-nex-exchange) | [Polymarket release](https://chainwire.org/2026/12/14/polymarket-launches-nex-a-rebuilt-exchange-that-places-orders-about-200x-faster/). In tests, p99 order placement fell from 1,392 ms to 6.8 ms. |
| Coinbase | [57 US stock perps, 15 Dec](#item-coinbase-listed-57-perpetual) | [Coinbase blog](https://www.coinbase.com/blog/stock-perps-are-now-live-in-the-us). Access runs through futures commission merchants. |
| SEC | [Lending pool statement, 16 Dec](#item-sec-staff-division-corporation) | [SEC statement](https://www.sec.gov/newsroom/speeches-statements/corpfin-statement-onchain-lending-pools-121626). Staff view covers pools where no one is authorised to materially affect returns. |
| Ledger | [Nonce bug report, 15 Dec](#item-ledger-published-technical-report) | [Ledger report](https://www.ledger.com/blog-os-randomness-signatures-technical-report). Addresses that signed pre-fix stay exposed; for Taproot, only on app versions before 2.6.0. |
| Hylo | [Earn Pool exploit, 11 Dec](#item-hylo-which-issues-hyusd) | [Hylo report](https://x.com/hylo_so/status/2131576253475946896). About 9.86 million hyUSD was lost. |

## Lead: Polymarket NEX exchange

In Polymarket's own [test figures](https://chainwire.org/2026/12/14/polymarket-launches-nex-a-rebuilt-exchange-that-places-orders-about-200x-faster/) for NEX, live since 14 Dec, p99 order placement fell from 1,392 ms to 6.8 ms. P99 cancels, which set how fast a market-making agent pulls a quote, fell from 716 ms to 3.9 ms. By the same figures, price-feed latency fell from between 45 and 90 ms to 0.1 ms. Polymarket's DeFi engineering VP [said](https://x.com/devjoshstevens/status/2125604044055933225) the order tests ran NEX over its invite-only AWS PrivateLink connection and the old engine over the public internet.

NEX serves the [same CLOB API routes](https://docs.polymarket.com/nex/start-trading). Its [matching engine](https://docs.polymarket.com/nex/whats-different) answers without waiting for an onchain transaction. Polymarket's Python [v1.2.3](https://github.com/Polymarket/py-clob-client-v2/releases/tag/v1.2.3) and TypeScript [v1.3.2](https://github.com/Polymarket/clob-client-v2/releases/tag/v1.3.2) clients of 14 Dec stop polling for settlement hashes, so agents reconcile through trade IDs and the user feed.

Trading paused for 14 minutes on [14 Dec](https://status.polymarket.com/cmxn7o5gb043n13mujq8nxrta), briefly on [15 Dec](https://status.polymarket.com/cmxom9noa07u513quonvi4qgq) and for 30 minutes on [16 Dec](https://status.polymarket.com/cmxpz2xmo01h71aml92t1f4gl), after 3 to 5 hours' notice.

LO:TECH, a market-making firm, published figures on 16 Dec, [comparing](https://lo.tech/news/polymarket-nex-engine-bitcoin-spreads) 00:00 to 10:00 UTC on 15 Dec with 1 Dec in five-minute Bitcoin contracts priced 10 to 90 cents. The average spread narrowed from 1.53 to 1.01 cents, and depth within 1.5 cents of the mid rose from $1,033 to $3,096. Book updates rose from about 470 to 1,360 a second, about three times the messages for an agent reading the feed.

## Platforms

- Coinbase said on [X](https://x.com/coinbase/status/2132542983790551102) on 14 Dec that options are live on Coinbase for Agents, with an AI agent trading calls and puts within user-set limits. Its [agent docs](https://docs.cdp.coinbase.com/coinbase-for-agents/skill) limit options to eligible non-US Global Derivatives accounts, and the options workflow covers "contract discovery and position reads, not order placement".
- Valory published the [Olas Trader v0.44.0-rc1](https://github.com/valory-xyz/trader/releases/tag/v0.44.0-rc1) release candidate on 16 Dec, adding paper trading to its Polystrat Polymarket agent. With `PAPER_TRADING` on, the agent walks the live asks for the trade size to price an average fill, debits a separate paper budget and posts no order ([PR #1138](https://github.com/valory-xyz/trader/pull/1138)).
- Bankr synced its skill documentation on 13 Dec ([commit](https://github.com/BankrBot/skills/commit/d40afdf01ab77d716c5e7e7dc1b5620067123dd1)), which for the first time states that a signature has no USD value, so the wallet's daily and per-transaction limits do not cover it. Builders relying on Bankr's USD caps need a separate control for signatures.

## Benchmarks and data

- [SwingState](https://arxiv.org/abs/2612.17741), published 10 Dec, had seven language models forecast 506 races in the 2026 US midterms over five weeks. Polymarket prices beat every agent on average Brier loss across the five weeks, even after agents saw them. Where agents had stopped searching, one more search cut Brier loss by 0.92 points on a 0 to 100 scale.
- The [VIC-HTN paper](https://arxiv.org/abs/2612.21640) of 14 Dec limits the language model to parsing a DeFi request; deterministic code fills in and checks each transaction field. On its RIVET benchmark (4,300 replay-verified episodes), argument correctness across nine parsers rose 9.6 to 35.1 percentage points over each model's best LLM-only baseline. It executed 0 of 396 infeasible requests and, at planning, refused none of 396 feasible controls.
- CertiK's [Hack3D 2026 report](https://www.certik.com/certik-report/hack3d/certik-hack3d-2026-report) of 15 Dec counts $9.62 billion in gross Web3 losses over 850 incidents from 1 Jan to 14 Dec, 149.3% more than all of 2025's $3.86 billion. It advises checking a withdrawal's recipient and amount against the customer's instruction before signing.
- agentictrading.xyz published no new edition between 10 Dec and 16 Dec, so the [16 Nov edition](https://agentictrading.xyz/benchmarks) ([data](https://agentictrading.xyz/data/edition-2026-11-16.json)) stands.

## Releases: venues, protocols and SDKs

- Kalshi announced API changes from 11 to 16 Dec for its 17 Dec release ([changelog](https://docs.kalshi.com/changelog)). Margin exit triggers take a per-leg slippage cap in dollars or basis points. [Order groups](https://docs.kalshi.com/getting_started/order_groups), which cancel resting orders once fills in a rolling 15-second window pass a limit, take per-market multipliers of 0 to 10,000 on prediction markets. The lookback for settled markets, candlesticks, trades, fills and settled positions will shrink gradually from 60 to 35 days, so backfills lose up to 25 days.
- OKX put Simple Binary Encoding order entry and private order and fill streams live on 16 Dec ([API changelog](https://www.okx.com/docs-v5/log_en/)); the fill stream needs VIP4 or above. The binary WebSocket services place, amend and cancel up to 20 orders per batch, support only cash and cross modes, and share a limit of 500 connection requests per 5 minutes per IP.
- Coinbase listed 57 perpetual futures on large US-listed stocks and ETFs for US traders on 15 Dec ([post](https://www.coinbase.com/blog/stock-perps-are-now-live-in-the-us)). They trade 24/5, settle funding twice a day and each represent 0.01 of the share price. Access runs through futures commission merchants; the post does not say whether Coinbase's APIs reach the contracts.
- Kraken changed futures order status on 10 Dec so that a fired trigger whose order was refused reads `REJECTED` with the reason instead of `TRIGGER_PLACED` ([changelog](https://docs.kraken.com/exchange/changelog)). On 11 Dec Kraken said [Maker Protection](https://docs.kraken.com/exchange/guides/futures/maker-protection), which holds liquidity-taking orders 20 ms at launch and at most 100 ms, reaches 17 more futures markets on 17 Dec.

## Regulators

- SEC staff in the Division of Corporation Finance said on 16 Dec ([statement](https://www.sec.gov/newsroom/speeches-statements/corpfin-statement-onchain-lending-pools-121626)) that permissionless lending of non-security crypto assets through covered onchain pools does not involve the offer and sale of securities. A pool qualifies only if no one is authorised to take actions that materially affect its returns, such as changing interest-rate parameters, listed assets or loan-to-value ratios. The statement is a staff view without legal force.
- Kalshi filed a [rule change](https://www.sec.gov/rules-regulations/self-regulatory-organization-rulemaking/sr-kalshiex-2026-05) on 8 Dec for ordinary dividends on its perpetual security futures, which the SEC published on 14 Dec ([notice](https://www.sec.gov/files/rules/sro/kalshiex/2026/34-107164.pdf)). Kalshi plans to implement it on 22 Dec, for ex-dates from a day it will announce. Before then, such dividends pass between longs and shorts through the funding rate. From then, the settlement price drops by the dividend per share, and Kalshi credits longs and debits shorts in cash.

## Incidents and reliability

- Ledger published a [technical report](https://www.ledger.com/blog-os-randomness-signatures-technical-report) on 15 Dec tracing its 11 Dec Taproot alert to its OS. Its `cx_bn_rng()` call returned values whose 6 lowest bits were always `000001`, which eight apps used as Schnorr nonces: Bitcoin Taproot, Kaspa, Qtum, Acre, Babylon Vault, Core, Hashi and Solar. Addresses that signed before the 11 Dec fix stay exposed, for Taproot only with Bitcoin app versions before 2.6.0, and Ledger asks affected users to move funds.
- Hylo, which issues the [hyUSD stablecoin](https://docs.hylo.so/introduction), lost about 9.86 million hyUSD from its Earn Pool from 22:16 UTC on 11 Dec, per its [preliminary report](https://x.com/hylo_so/status/2131576253475946896). The attacker's 11 flash-loan transactions exploited a [gap of about 13%](https://x.com/hylo_so/status/2131576255602397295) between hyloSOL's live and stored exchange rates. The [second transaction](https://explorer.solana.com/tx/2WqFMpXzFYpkFyEaimmNz9ZCEhwP5swWQWt63Zs3ftkbvud6BM8XQehZ3a6yVjTrXCD3Vhi4ipgR39QcQQmjtXsk) opened the gap with a 25,000 SOL donation to the stake pool, as [Rekt](https://rekt.news/hylo-rekt) reported.
