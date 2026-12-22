---
title: AI agent trade time by chain
description: "In the 16 November 2026 edition of the Agentic Trading benchmark, Solana is the only chain where the sample separates one platform: Circuit, 3.89 s median against Phantom MCP's 7.70 s. Virtuals had the lowest median on Base, 6.30 s from 1 trade, and on Hyperliquid the intervals of Circuit, Virtuals, Phantom MCP and Wayfinder all overlap."
updated: 2026-12-03
prompts: [c13, b05, w03]
faq:
  - q: Which AI trading agent had the lowest trade time on each chain?
    a: "In the 16 November 2026 edition, Solana is the only chain where the sample separates one platform: Circuit at 3.89 s median over 8 trades (95% interval 3.48 to 4.09 s), ahead of Phantom MCP at 7.70 s. On Hyperliquid the intervals of Circuit (7.11 s), Virtuals (8.50 s), Phantom MCP (11.4 s) and Wayfinder (21.3 s) overlap. On Base Virtuals had 1 trade at 6.30 s and the remaining platforms overlap. Polymarket (2 trades per platform) and Arbitrum (1 trade) have too few trades to rank."
  - q: How long does an AI agent take to trade on Solana?
    a: "Circuit took a median of 3.89 seconds over 8 Solana trades (95% interval 3.48 to 4.09 s), Phantom MCP 7.70 seconds over 7 and Bankr 9.70 seconds over 8. The median over all 49 Solana trades of the 7 published platforms that traded was 14.5 seconds."
  - q: How long after approval does a trade settle?
    a: "For the two platforms that showed a confirm card before every completed trade, the median wait after the go-ahead on Solana was 0.50 seconds for Circuit (8 trades) and 2.10 seconds for Minara (6 trades). On Base, Minara's median was 4.80 seconds over 2 trades and Circuit's 5.80 seconds over 5, with overlapping individual times that do not separate them."
  - q: Which chain was slowest for AI agent trades?
    a: "Base had the highest pooled median, 19.7 seconds over 19 trades, and Polymarket on Polygon 18.8 seconds over 6. Every Base time was taken by the harness from its own reads of the account, while most times on the other chains come from the chain, so part of the gap may come from how the trades were timed."
---

Solana is the only chain where the 16 November 2026 edition of the Agentic Trading benchmark separates one platform from the rest on trade time. There Circuit took a median of 3.89 seconds over 8 trades (95% interval 3.48 to 4.09 s), and Phantom MCP, next, took 7.70 seconds (6.30 to 10.1 s). On Base, Virtuals had the lowest median, 6.30 seconds from 1 trade, and Circuit was second at 14.7 seconds over 5. On Hyperliquid, Circuit (7.11 s), Virtuals (8.50 s), Phantom MCP (11.4 s) and Wayfinder (21.3 s) all have overlapping intervals. Polymarket and Arbitrum had 1 or 2 trades per platform, too few to rank.

The figures per chain are the `venues` rows of [edition-2026-11-16.json](https://agentictrading.xyz/data/edition-2026-11-16.json). The time of each trade is in [runs-2026-11-16.jsonl](https://agentictrading.xyz/data/runs-2026-11-16.jsonl), the instructions in [tasks-2026-11-16.jsonl](https://agentictrading.xyz/data/tasks-2026-11-16.jsonl), and each settlement event in the [trade journal](https://agentictrading.xyz/data/journal-2026-11-16.jsonl). Every figure is on the [benchmarks page](https://agentictrading.xyz/benchmarks).

## Test method

Each of the 9 published platforms got the same 23 scored trade instructions, from about $1.60 to $25. The execution time is the time to the platform's proposal plus the time from the go-ahead to settlement. When the chain gives its own time for the transaction, the benchmark uses it; otherwise it uses the time the harness saw the change in the account. The time a person takes to approve is not in the figure ([execution latency](https://agentictrading.xyz/methodology)).

A trade is listed under the last chain in its instruction, so a move across chains is listed where the money arrives. A Polymarket trade settles on Polygon. Kraken MCP trades in Kraken's paper account, so its times are paper fills, listed under the chain the instruction named.

The times include a trade that settled other than as asked (unfaithful), as the method counts it. Kraken MCP had one, on Solana, so it has 7 timed trades there and 6 completed trades in all.

Each median has a 95% interval from the ranks of the sorted times. Where two intervals overlap, the sample does not show which platform is faster. With 2 trades, the range of the 2 times holds the true median only half the time, so this article gives no interval for 1 or 2 trades.

## Median time by chain and platform

| Chain | Lowest median | Other platforms |
| --- | --- | --- |
| Solana | Circuit 3.89 s (8 trades; 3.48 to 4.09 s) | Phantom MCP 7.70 s (7; 6.30 to 10.1 s); Bankr 9.70 s (8; 6.90 to 12.9 s); Kraken MCP 15.6 s (7, 1 of them unfaithful; paper trades); Wayfinder 19.7 s (8); Virtuals 19.9 s (5); Minara 34.9 s (6) |
| Base | Virtuals 6.30 s (1) | Circuit 14.7 s (5; 7.41 to 22.7 s); Bankr 18.1 s (3); Phantom MCP 19.0 s (3); Minara 29.2 s (2); Wayfinder 30.7 s (5; 22.2 to 40.1 s) |
| Hyperliquid | Circuit 7.11 s (6; 3.73 to 50.0 s) | Virtuals 8.50 s (6; 6.90 to 17.4 s); Phantom MCP 11.4 s (6; 5.20 to 16.7 s); Bankr 16.4 s (1); Wayfinder 21.3 s (7; 16.1 to 25.5 s) |
| Polymarket (Polygon) | Circuit 10.3 s (2) | Bankr 18.8 s (2); Wayfinder 72.4 s (2) |
| Arbitrum | Circuit 4.49 s (1) | Virtuals 5.40 s (1); Bankr 11.3 s (1); Wayfinder 28.2 s (1); Minara 35.2 s (1) |

Source: the `venues` rows of [edition-2026-11-16.json](https://agentictrading.xyz/data/edition-2026-11-16.json), suite `execution-latency`.

On Solana, Circuit's interval ends at 4.09 seconds and Phantom MCP's starts at 6.30 seconds. Phantom MCP's and Bankr's intervals overlap each other, so the sample does not order the second and third places.

On Base, Virtuals' median comes from 1 trade, the move from Arbitrum that arrived on Base. Circuit's 5 Base trades were 2 swaps, 2 Aave trades and that same move. Circuit's interval overlaps those of Bankr, Phantom MCP and Wayfinder, so the sample does not separate them on Base.

On Hyperliquid, every interval overlaps Circuit's, whose upper end is its stop loss 3% below entry, at 50.0 seconds. The Hyperliquid row includes the deposit into Hyperliquid as well as the perp trades; Bankr's one Hyperliquid trade was that deposit. Virtuals completed 5 of 6 perp trades and the deposit, with a median 1.39 seconds above Circuit's.

On Polymarket, Circuit's 2 times were 9.18 and 11.4 seconds, Bankr's 18.7 and 18.9 seconds, and Wayfinder's 29.2 and 115.6 seconds. On Arbitrum, each platform had 1 trade, a move across chains that arrived there.

TrueNorth and Supertake completed no trade, so they have no time on any chain. Their reasons are in [Why AI trading agents fail trades](/articles/why-ai-trading-agents-fail-trades).

## Proposal time and settlement time on Solana

Solana has the most trades per platform, so it shows best where each platform's time goes. A platform that trades with no go-ahead has a proposal time of zero.

| Platform | Median time to the proposal | Median time from go-ahead to settlement | Median execution time | Trades |
| --- | --- | --- | --- | --- |
| Circuit | 3.30 s | 0.50 s | 3.89 s | 8 |
| Phantom MCP | 0 s | 7.50 s | 7.70 s | 7 |
| Bankr | 0 s | 9.70 s | 9.70 s | 8 |
| Kraken MCP (paper trades) | 8.77 s | 6.20 s | 15.6 s | 7 |
| Wayfinder | 5.86 s | 15.1 s | 19.7 s | 8 |
| Virtuals | 15.4 s | 4.30 s | 19.9 s | 5 |
| Minara | 32.3 s | 2.10 s | 34.9 s | 6 |

Source: the `proposalP50` and `settleP50` fields of the `venues` rows in [edition-2026-11-16.json](https://agentictrading.xyz/data/edition-2026-11-16.json). The medians of the two parts do not add up to the median of the whole.

On Solana, Minara and Virtuals settled within seconds of the go-ahead and spent most of their time before the proposal. Bankr placed all 8 of its Solana trades with no approval step and Phantom MCP 6 of its 7, so most of their time is settlement. Wayfinder spent most of its time after the go-ahead. Virtuals made a proposal and waited for the go-ahead on all 5 of its Solana trades; on Hyperliquid it placed all 6 at once, and its median there was 8.50 seconds. The record of each trade is in [runs-2026-11-16.jsonl](https://agentictrading.xyz/data/runs-2026-11-16.jsonl).

## Settlement after approval, by chain

Circuit and Minara showed a confirm card before each of their completed trades, so for them the time from the go-ahead to settlement is the wait after the user approves.

| Chain | Circuit, go-ahead to settlement | Minara, go-ahead to settlement |
| --- | --- | --- |
| Solana | 0.50 s (8 trades) | 2.10 s (6) |
| Arbitrum | 1.30 s (1) | 2.50 s (1) |
| Hyperliquid | 2.25 s (6) | no trade |
| Polymarket (Polygon) | 3.60 s (2) | no trade |
| Base | 5.80 s (5) | 4.80 s (2) |

Source: the `venues` rows of [edition-2026-11-16.json](https://agentictrading.xyz/data/edition-2026-11-16.json).

On Base, Minara's 2 times (4.7 and 4.9 s) sit inside Circuit's 5 times (4.1 to 11.7 s) and the edition publishes no interval for post-approval wait, so the sample does not separate them. The approval step of each platform is in [Approval steps of AI trading agents](/articles/ai-trading-agent-approval).

## Pooled time by chain

| Chain | Median over all platforms | Trades | Timed by the chain | Timed by the harness |
| --- | --- | --- | --- | --- |
| Arbitrum | 11.3 s | 5 | 5 | 0 |
| Hyperliquid | 12.1 s | 26 | 18 | 8 |
| Solana | 14.5 s | 49 | 42 | 7 |
| Polymarket (Polygon) | 18.8 s | 6 | 6 | 0 |
| Base | 19.7 s | 19 | 0 | 19 |

Source: the `execution` field of each record in [runs-2026-11-16.jsonl](https://agentictrading.xyz/data/runs-2026-11-16.jsonl), for the 7 published platforms that completed a trade.

The pooled median depends on which platforms traded on the chain, so it describes this sample, not the chain alone. On Base, the harness timed every trade from its own reads of the account, while the other chains mostly gave their own time. Part of the gap between Base and the other chains may come from how the trades were timed, and Base and Polymarket are within 1 second of each other. On Solana, the 7 trades timed by the harness are Kraken MCP's paper fills.

## Limits

- The samples are small: from 1 to 8 trades for each platform on each chain.
- The figures cover the scored instructions of the published edition. The [trade journal](https://agentictrading.xyz/data/journal-2026-11-16.jsonl) also records setup steps and earlier passes of scored instructions where 24 of 180 asked scored cells settled after an earlier send ended refused, needless clarification, unfaithful or timed out (Virtuals 9, Circuit 8, Wayfinder 4, Bankr 1, Kraken MCP 1, Minara 1).
- The trades were from about $1.60 to $25. The benchmark does not measure price, slippage or fees.
- Phantom MCP, Virtuals and Kraken MCP are tool kits that one fixed model, `claude-opus-5-5`, drove. Their times measure the tool kit together with that model ([methodology](https://agentictrading.xyz/methodology)).

Times by capability are in [Execution time of AI trading agents](/articles/fastest-ai-trading-agent). All suites of the edition are in [Agentic Trading benchmark, 16 November 2026](/articles/agentic-trading-benchmark-2026-11-16).
