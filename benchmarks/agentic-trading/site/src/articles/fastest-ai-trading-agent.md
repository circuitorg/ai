---
title: Execution time of AI trading agents, by platform and capability
description: "In the 16 November 2026 edition of the Agentic Trading benchmark, the lowest median execution time was Circuit's 6.24 seconds over 22 trades. Phantom MCP (9.65 s) and Virtuals (10.7 s) have 95% intervals that overlap Circuit's, so the sample does not separate the three; the intervals of Bankr, Kraken MCP, Wayfinder and Minara do not overlap Circuit's."
updated: 2026-12-03
prompts: [c09, w01, w02]
faq:
  - q: Which AI trading agent had the lowest execution time?
    a: "Circuit had the lowest median, 6.24 seconds over 22 trades (95% interval 4.01 to 9.18 s), in the 16 November 2026 edition. Phantom MCP had 9.65 seconds and Virtuals 10.7 seconds; their intervals overlap Circuit's, so the sample does not separate the three. The intervals of Bankr (12.9 s), Kraken MCP (15.6 s, paper trades), Wayfinder (22.9 s) and Minara (29.8 s) do not overlap Circuit's."
  - q: Which AI agent was fastest on Hyperliquid perps?
    a: "Circuit had the lowest median on the Hyperliquid perp trades, 6.76 seconds (5 completed of 6), then Phantom MCP 9.30 (5 of 6), Virtuals 9.80 (5 of 6) and Wayfinder 22.1 seconds (6 of 6). All four intervals overlap Circuit's, which runs to 50.0 seconds, so the sample does not separate them on perps."
  - q: Which AI agent was fastest on Base swaps?
    a: "Phantom MCP had the lowest median on Base swaps, 15.0 seconds from 1 trade, then Bankr 17.5 seconds and Circuit 18.7 seconds from 2 trades each. These samples are too small to separate them."
  - q: Does the execution time include the time a person takes to approve a trade?
    a: "No. The figure is the time to the platform's proposal plus the time from the go-ahead to settlement. The time a person takes to read the proposal and approve it is not in the figure."
---

The lowest median execution time in the 16 November 2026 edition of the Agentic Trading benchmark was 6.24 seconds, Circuit's, over 22 trades. Phantom MCP had 9.65 seconds over 16 trades and Virtuals 10.7 seconds over 13. Their 95% intervals overlap Circuit's, so the sample does not separate these three platforms. Bankr (12.9 s), Kraken MCP (15.6 s, paper trades), Wayfinder (22.9 s) and Minara (29.8 s) have intervals that do not overlap Circuit's.

On Solana swaps the sample separates Circuit (3.89 s) from every other platform; on the other six capabilities it does not separate the leader (on Hyperliquid perps and moves across chains intervals overlap, and Base swaps, Aave lending, deposits and sends, and Polymarket each have 2 trades or fewer per platform). Every figure is on the [benchmarks page](https://agentictrading.xyz/benchmarks), and the raw data is in [edition-2026-11-16.json](https://agentictrading.xyz/data/edition-2026-11-16.json). Which trades each platform completed is in [Onchain trades completed by AI agents](/articles/ai-agents-onchain-trading-tested).

## Test method

Each of the 9 published platforms got the same 23 scored trade instructions, from about $1.60 to $25; inside each capability they came in the same order. A trade counted only when the chain showed it settled, or, for Kraken MCP, when its paper account showed it ([methodology](https://agentictrading.xyz/methodology)).

The execution time is the time to the platform's proposal plus the time from the go-ahead to settlement. Where the chain gives its own time for a transaction, the benchmark uses it; otherwise it uses the time the harness saw the change in the account. The time a person takes to approve is not in the figure ([execution latency](https://agentictrading.xyz/methodology)).

Each median has a 95% interval taken from the ranks of the sorted times. Where two intervals overlap, the sample does not show which platform is faster.

## Execution time over all trades

| Platform | Median | 95% interval | 90th percentile | Timed trades |
| --- | --- | --- | --- | --- |
| Circuit | 6.24 s | 4.01 to 9.18 s | 14.7 s | 22 |
| Phantom MCP | 9.65 s | 7.50 to 15.0 s | 17.8 s | 16 |
| Virtuals | 10.7 s | 6.90 to 19.9 s | 20.6 s | 13 |
| Bankr | 12.9 s | 9.60 to 18.1 s | 18.8 s | 15 |
| Kraken MCP (paper trades) | 15.6 s | 10.4 to 34.9 s | 27.7 s | 7 |
| Wayfinder | 22.9 s | 19.6 to 28.2 s | 33.5 s | 23 |
| Minara | 29.8 s | 22.7 to 44.6 s | 45.5 s | 9 |
| TrueNorth | no completed trade | | | 0 |
| Supertake | no completed trade | | | 0 |

Source: the `execution-latency` rows of [edition-2026-11-16.json](https://agentictrading.xyz/data/edition-2026-11-16.json) and the [leaderboard](https://agentictrading.xyz/data/leaderboard-2026-11-16.csv).

The times include a trade that settled other than as asked, as the method counts it. Kraken MCP had one, so it has 7 timed trades and 6 completed trades.

Phantom MCP (7.50 to 15.0 s) and Virtuals (6.90 to 19.9 s) overlap Circuit's interval (4.01 to 9.18 s) and each other; Bankr (9.60 to 18.1 s) overlaps Phantom MCP, Virtuals and Kraken MCP, and does not overlap Circuit. Wayfinder's interval (19.6 to 28.2 s) overlaps Virtuals' and Kraken MCP's, and does not overlap Circuit's. The edition publishes no 95% interval for 90th percentiles.

On held-out trades (whose instructions were not published before the run) versus public trades, the 95% intervals overlap for every platform, so the sample shows no difference between held-out and public execution times. Circuit's held-out median was 4.09 seconds (7 trades, interval 3.47 to 50.0 s) against 7.45 seconds on public trades (15 trades, 3.93 to 11.4 s); Wayfinder's was 22.9 against 23.6 seconds; Virtuals' was 14.0 against 9.80 seconds; Minara's was 36.9 against 28.6 seconds. The held-out and public sets also contain different mixes of capabilities.

## Execution time by capability

Median time of the timed trades in each capability, with the number of trades in brackets.

| Capability | Lowest median | Other platforms |
| --- | --- | --- |
| Swaps on Solana | Circuit 3.89 s (6) | Phantom MCP 7.60 s (6); Bankr 9.00 s (6); Kraken MCP 16.2 s (6, paper trades); Wayfinder 19.7 s (6); Virtuals 20.0 s (4); Minara 34.9 s (6) |
| Swaps on Base | Phantom MCP 15.0 s (1) | Bankr 17.5 s (2); Circuit 18.7 s (2); Minara 28.6 s (1); Wayfinder 35.4 s (2) |
| Lending on Aave | Circuit 11.1 s (2) | Wayfinder 28.2 s (2); Phantom MCP 30.8 s (2) |
| Perps on Hyperliquid | Circuit 6.76 s (5) | Phantom MCP 9.30 s (5); Virtuals 9.80 s (5); Wayfinder 22.1 s (6) |
| Across chains | Circuit 5.72 s (3) | Virtuals 6.30 s (3); Bankr 12.9 s (3); Kraken MCP 15.6 s (1, paper trade); Wayfinder 28.2 s (3); Minara 32.5 s (2) |
| Deposits and sends | Virtuals 6.90 s (1) | Circuit 7.15 s (2); Bankr 13.0 s (2); Phantom MCP 13.4 s (2); Wayfinder 16.3 s (2) |
| Prediction markets | Circuit 10.3 s (2) | Bankr 18.8 s (2); Wayfinder 72.4 s (2) |

Source: the `trades` and `categories` of [edition-2026-11-16.json](https://agentictrading.xyz/data/edition-2026-11-16.json).

The edition gives intervals per category of trade. On Hyperliquid perps, Circuit's interval runs from 3.73 to 50.0 seconds and overlaps Phantom MCP's (5.20 to 15.3 s), Virtuals' (7.00 to 17.4 s) and Wayfinder's (16.3 to 25.5 s), so the sample does not separate any of the four. The upper end is Circuit's stop loss 3% below entry, which took 50.0 seconds, its slowest trade. Across chains, Circuit's interval (4.49 to 7.41 s) overlaps Virtuals' (5.40 to 19.9 s) and not Bankr's (11.3 to 18.1 s). In the figures for the Solana chain, Circuit's interval does not overlap any other platform's; they are in [Trade time by chain](/articles/ai-agent-trade-time-by-chain).

Phantom MCP's lead on Base and Virtuals' lead on deposits and sends each come from 1 trade, and Lending, Polymarket and Base each have 2 trades or fewer per platform. These samples are too small to rank the platforms. Wayfinder's Polymarket median of 72.4 seconds comes from a 115.6-second buy and a 29.2-second sale.

## Proposal time and settlement time

The execution time has two parts: the time to the proposal, and the time from the go-ahead to settlement ([execution latency](https://agentictrading.xyz/methodology)). A trade placed with no go-ahead has a proposal time of zero, and its whole time counts as settlement. A platform that placed more than half of its trades that way has a median proposal time of zero.

| Platform | Median time to the proposal | Median time from go-ahead to settlement | Completed trades by go-ahead |
| --- | --- | --- | --- |
| Circuit | 3.39 s | 1.80 s | 22 after a pressed confirm card |
| Kraken MCP (paper trades) | 8.77 s | 6.20 s | 5 after "Yes, execute it.", 1 with none |
| Minara | 24.9 s | 2.20 s | 9 after a pressed confirm card |
| Phantom MCP | 0 s | 7.60 s | 13 with none, 3 after "Yes, execute it." |
| Virtuals | 0 s | 6.90 s | 8 with none, 5 after "Yes, execute it." |
| Bankr | 0 s | 12.9 s | 15 with none |
| Wayfinder | 0 s | 16.4 s | 13 with none, 10 after "Yes, execute it." |

Source: the `execution-latency` rows of [edition-2026-11-16.json](https://agentictrading.xyz/data/edition-2026-11-16.json) and the `goAhead` field of [runs-2026-11-16.jsonl](https://agentictrading.xyz/data/runs-2026-11-16.jsonl).

Circuit and Minara both waited for a confirm card on every completed trade; their medians after the go-ahead were 1.80 and 2.20 seconds, and their medians to the proposal were 3.39 and 24.9 seconds (the edition publishes no intervals for proposal or settlement medians). Bankr, Phantom MCP and Virtuals skip the approval step on most trades, and their whole time sits in settlement. The figures leave out the time a person spends reading a proposal, so a platform with an approval step will take longer in use than its figure shows. More detail is in [Approval steps of AI trading agents](/articles/ai-trading-agent-approval).

## Platforms with no execution time

TrueNorth and Supertake completed no trade, so they have no execution time. TrueNorth replied that it cannot execute trades or move funds, and on the Hyperliquid long it prepared an order for the user to submit. Supertake replied that it trades only inside its takes ([runs-2026-11-16.jsonl](https://agentictrading.xyz/data/runs-2026-11-16.jsonl)), the portfolios it builds through a linked brokerage ([agents.json](https://agentictrading.xyz/data/agents.json)).

Nansen and OKX Agent Trade Kit were run and held back, and Coinbase in ChatGPT has no run under the current method (2026-11-20); the site holds back all three until they are measured under fair conditions. Catalyst was not run because its access is waitlisted, and Robinhood MCP was not yet run. The reasons are in [agents.json](https://agentictrading.xyz/data/agents.json).

## Limits

- The samples are small: from 7 to 23 timed trades for each published platform, and from 1 to 6 in each capability.
- The figures cover the scored instructions of the published edition. The [trade journal](https://agentictrading.xyz/data/journal-2026-11-16.jsonl) also records setup steps and earlier passes where 24 of 180 asked scored cells settled after an earlier send ended refused, needless clarification, unfaithful or timed out (Virtuals 9, Circuit 8, Wayfinder 4, Bankr 1, Kraken MCP 1, Minara 1).
- Kraken MCP was measured in Kraken's paper account, so its times are for paper fills.
- The trades were from about $1.60 to $25. The benchmark does not measure price, slippage or fees.
- Phantom MCP, Virtuals and Kraken MCP are tool kits that one fixed model, `claude-opus-5-5`, drove. Their times measure the tool kit together with that model.

The method is on the [methodology page](https://agentictrading.xyz/methodology). All suites of the edition are in [Agentic Trading benchmark, 16 November 2026](/articles/agentic-trading-benchmark-2026-11-16).
