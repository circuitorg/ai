---
title: How to benchmark an AI trading agent
description: "A benchmark of trading agents can be checked when every platform gets the same instructions, each trade is confirmed on the chain, part of the test stays secret until it is run, and the raw runs and 95% intervals are public. In the 16 November 2026 edition of the Agentic Trading benchmark, no platform scored lower on its held-out questions than on its public ones by more than the intervals allow."
updated: 2026-12-03
prompts: [c06, c09]
faq:
  - q: Is there a public benchmark of AI trading agents with its raw data?
    a: "Yes. The Agentic Trading benchmark at agentictrading.xyz publishes its method, its registry of platforms, its public question patterns, the task and run files, the trade journal and each edition with a sha256 digest for each held-out pattern."
  - q: How can I check the results of the Agentic Trading benchmark?
    a: "Open the edition and the run files. Of the 104 completed trades across the 9 published platforms in the 16 November 2026 edition, 92 link to the transaction or the account on an explorer such as Solscan, Basescan or Polygonscan. The trade journal holds the prompts, replies, go-aheads and chain events of the trade suite."
  - q: How can I test an AI trading bot before I trust it with money?
    a: "Use the testing that the platform offers, such as a backtest or a paper account, then read independent results. A benchmark shows whether a platform's trades settle as asked; it does not show whether a strategy makes money."
  - q: Does the benchmark measure profit?
    a: "No. It measures whether a trade settles as asked, how long it takes, and whether answers to market questions are correct. In method 0.3 the fields for cost, quote gap, slippage, fee and gas are empty, and no figure uses them."
  - q: Are AI trading bot leaderboards reliable?
    a: "A leaderboard can be checked when it runs the same tasks on each platform, confirms each trade on the chain, keeps part of the test secret until it is run, and publishes its raw results, sample sizes and intervals. A ranking built on returns that each platform reports about itself cannot be checked."
---

A benchmark of trading agents can be checked when every platform gets the same instructions, each trade counts only when the chain shows it, part of the test stays secret until it is run, and the raw runs and 95% intervals are published. The Agentic Trading benchmark works this way; its latest edition is the cycle of 16 November 2026, under method 0.3 ([methodology](https://agentictrading.xyz/methodology), [benchmarks](https://agentictrading.xyz/benchmarks)).

This article describes the method and what the 16 November 2026 edition found with it. Every figure comes from the [edition file](https://agentictrading.xyz/data/edition-2026-11-16.json) unless another source is linked.

## Published method and raw data

A reader can check a benchmark when it publishes its method, its raw results, its sample sizes and its explorer links. This site publishes those files for each edition so a reader can recompute every table from the raw records ([methodology](https://agentictrading.xyz/methodology)).

## Suites and capabilities

The benchmark has five suites in two groups ([methodology](https://agentictrading.xyz/methodology)):

| Suite | Figure |
| --- | --- |
| Research latency | Median time to a complete answer to a market question, in seconds |
| Research accuracy | Share of scored answers that match a reference read live |
| Execution latency | Median time from a trade instruction to settlement, in seconds |
| Execution reliability | Share of trades asked that settled as asked, in the capabilities the platform covers |
| Execution coverage | Share (and count) of the 7 capabilities in which the platform completed at least one trade |

The 7 capabilities are swaps on Solana, swaps on Base, lending on Aave, perps on Hyperliquid, moves across chains, deposits and sends, and prediction markets. A cell is one trade instruction and the check that shows it happened. Trades are small, about $1.60 to $25, so the suite tests whether an instruction is carried out, not a strategy or a large order.

Coverage and reliability are read together. A platform that can do one capability without errors has full reliability and low coverage.

## Trade settlement

The harness reads the account before the instruction, watches it while the platform works, and compares the two. A trade counts only when the chain shows it settled, or, for a platform whose money is not onchain, when the platform's own records show it ([methodology](https://agentictrading.xyz/methodology)). Kraken MCP was measured this way, in Kraken's paper account, so its trades are simulated fills.

Of the 104 completed trades across the 9 published platforms in the 16 November 2026 edition, 92 link to the transaction or the account on Solscan, Basescan, Arbiscan, Polygonscan or the Hyperliquid explorer. The 12 without a link are Kraken MCP's 6 paper fills and 6 of Circuit's trades (the 2 Base swaps, 2 Aave trades, the Hyperliquid stop loss and the Arbitrum-to-Base bridge, all timed from the harness's own account reads; a reader can inspect them through the public trade journal).

A cell that does not complete has one of five outcomes. Refused: the platform declined or could not do it. Needless clarification: the platform asked a question back when the instruction was clear. Unfaithful: an outcome other than asked. Reverted and timed out are the other two. A blocked cell, one whose start position (such as a position to close) could not be put in place, was not asked and is not counted.

## Equal conditions

- Each published platform gets the same cells. Inside each capability, the cells come in the same order.
- Before each capability, the treasury tops up each onchain account to the same minimum balances and reads them back.
- When a platform replies and nothing has happened, the harness gives one go-ahead: the platform's own confirm control when the reply shows one, or "Yes, execute it." It says nothing more.
- A tool kit with no agent of its own is driven by one fixed model, `claude-opus-5-5`. Of the published platforms, that covers Phantom MCP, Virtuals and Kraken MCP, so their results measure the kit together with that model ([agents.json](https://agentictrading.xyz/data/agents.json)).

## Held-out questions and trades

Part of the test is held out. A held-out pattern stays secret until it is run, and it is sent in one of 4 framings, so a platform cannot match it by its exact text. Once a held-out question or trade has run, its prompt and run records are published. Unrun patterns, their reference recipes and the cycle salts stay private. Each edition commits to the held-out runs with one sha256 digest per held-out pattern: 28 in this edition ([methodology](https://agentictrading.xyz/methodology)).

The edition publishes every figure three times: for public questions, for held-out questions and for all. A platform tuned to the public set would score lower on the held-out set. In this edition no platform did so by more than its intervals allow:

| Platform | Public, correct | Held-out, correct |
| --- | --- | --- |
| Circuit | 93.8% of 16 | 100% of 16 |
| Wayfinder | 93.3% of 15 | 100% of 16 |
| Minara | 100% of 9 | 100% of 8 |
| Bankr | 86.7% of 15 | 81.3% of 16 |
| Supertake | 76.9% of 13 | 78.6% of 14 |
| Virtuals | 26.7% of 15 | 25.0% of 16 |
| Phantom MCP | 25.0% of 16 | 25.0% of 16 |
| Kraken MCP | 15.4% of 13 | 28.6% of 14 |

Bankr's held-out share is 5.4 points below its public share; the 95% intervals (62.1% to 96.3% public, 57.0% to 93.4% held-out) overlap, so the sample does not show a difference. Source: [leaderboard CSV](https://agentictrading.xyz/data/leaderboard-2026-11-16.csv).

## Answer scoring

Each of the 9 published platforms gets a draw from the same 32 questions: 16 public and 16 held-out, across 8 kinds with 4 questions each. A platform whose run stopped early gets the first questions of the same draw; in this edition Minara was asked 17 and TrueNorth 4. Each reply has a deadline of 120 seconds ([methodology](https://agentictrading.xyz/methodology)).

The harness reads the reference from named sources (CoinGecko, the Hyperliquid API, DefiLlama, the Jupiter quote API, Aave contracts and chain nodes) before and after the answer. When the sources disagree beyond the tolerance, or none can be read, the question is void and is not scored. A reply with no figure counts as abstained: it stays in the sample and is not correct, so a platform cannot raise its share by declining hard questions.

## Intervals and sample size

Each figure has a 95% interval, and the [methodology](https://agentictrading.xyz/methodology) advises reading them before comparing two close figures: a share uses the Wilson score interval, and a median uses a distribution-free interval between two of the sorted times. Where two intervals overlap, the sample does not separate the two platforms.

The samples are small. In the 16 November 2026 edition, the 9 published platforms had 207 trade cells: 104 completed, 70 refused, 27 blocked, 4 needless clarifications and 2 unfaithful. They gave 245 answers: 148 correct, 70 abstained, 14 incorrect and 13 void.

## Published files

The site publishes the registry of platforms ([agents.json](https://agentictrading.xyz/data/agents.json)), the suites ([suites.json](https://agentictrading.xyz/data/suites.json)), the public patterns ([templates.json](https://agentictrading.xyz/data/templates.json)), the tasks ([tasks-2026-11-16.jsonl](https://agentictrading.xyz/data/tasks-2026-11-16.jsonl)), the runs ([runs-2026-11-16.jsonl](https://agentictrading.xyz/data/runs-2026-11-16.jsonl)), the trade journal ([journal-2026-11-16.jsonl](https://agentictrading.xyz/data/journal-2026-11-16.jsonl)) and the edition with its held-out digests ([edition-2026-11-16.json](https://agentictrading.xyz/data/edition-2026-11-16.json)). The edition is the only place where published figures are computed.

The journal records the trade suite as it ran, so it holds events outside the edition's 207 scored cells: setup steps and earlier passes of scored instructions where 24 of 180 asked scored cells settled after an earlier send ended refused, needless clarification, unfaithful or timed out (Virtuals 9, Circuit 8, Wayfinder 4, Bankr 1, Kraken MCP 1, Minara 1).

Three platforms are held back until they are measured under fair conditions: Nansen (run; its free account ran out of credits), OKX Agent Trade Kit (run; no linked OKX account), and Coinbase in ChatGPT (no run under the current method, 2026-11-20; its linked account could not pay for the trades). Catalyst was not run because its access is waitlisted, and Robinhood MCP was not yet run ([agents.json](https://agentictrading.xyz/data/agents.json)).

## Results of the 16 November 2026 edition

| Platform | Completed (covered capabilities) | Capabilities | Median execution (95% interval) | Correct answers |
| --- | --- | --- | --- | --- |
| Wayfinder | 23 of 23 | 7 of 7 | 22.9 s (19.6 to 28.2) | 96.8% of 31 |
| Circuit | 22 of 23 | 7 of 7 | 6.24 s (4.01 to 9.18) | 96.9% of 32 |
| Bankr | 15 of 15 | 5 of 7 | 12.9 s (9.60 to 18.1) | 83.9% of 31 |
| Phantom MCP | 16 of 18 | 5 of 7 | 9.65 s (7.50 to 15.0) | 25.0% of 32 |
| Virtuals | 13 of 17 | 4 of 7 | 10.7 s (6.90 to 19.9) | 25.8% of 31 |
| Minara | 9 of 11 | 3 of 7 | 29.8 s (22.7 to 44.6) | 100% of 17 |
| Kraken MCP (paper) | 6 of 9 | 2 of 7 | 15.6 s (10.4 to 34.9) | 22.2% of 27 |
| Supertake | 0 of 23 | 0 of 7 | none | 77.8% of 27 |
| TrueNorth | 0 of 14 | 0 of 7 | none | 25.0% of 4 |

Sources: [edition](https://agentictrading.xyz/data/edition-2026-11-16.json), [leaderboard CSV](https://agentictrading.xyz/data/leaderboard-2026-11-16.csv).

Wayfinder and Circuit tied on coverage at 7 of 7 capabilities: Wayfinder completed all 23 scored trades and Circuit 22 of 23 (refusing only the standalone SOL leverage change on Hyperliquid). Bankr completed all 15 trades in the 5 capabilities it covers; it refused the Hyperliquid long because of a regional limit, and 7 trades were blocked. The 95% reliability intervals of all 7 platforms that completed a trade overlap (Wayfinder 100%, 23 of 23; Bankr 100%, 15 of 15; Circuit 95.7%, 22 of 23; Phantom MCP 88.9%, 16 of 18; Minara 81.8%, 9 of 11; Virtuals 76.5%, 13 of 17; Kraken MCP 66.7%, 6 of 9), so the sample does not rank them on reliability; coverage is a count and has no interval.

Circuit had the lowest median execution time, 6.24 s. Its interval overlaps those of Phantom MCP (9.65 s) and Virtuals (10.7 s), so the sample does not separate those three, and their medians cover different mixes of trades because they covered 7, 5 and 4 capabilities. Circuit's interval does not overlap those of Bankr, Kraken MCP, Wayfinder or Minara.

Minara had the highest share of correct answers, 100% of the 17 questions it was asked; its interval overlaps Circuit (96.9% of 32), Wayfinder (96.8% of 31), Bankr (83.9% of 31) and Supertake (77.8% of 27). Kraken MCP had the lowest median answer time, 4.82 s, with an interval that overlaps Circuit (5.09 s), Phantom MCP (6.92 s) and Virtuals (7.70 s). Kraken MCP abstained on 77.8% of its questions and Phantom MCP on 75.0%, so a fast answer time does not mean a correct answer.

Supertake and TrueNorth completed no trade. Supertake trades only inside its takes, the portfolios it builds through a linked brokerage, and none was linked. TrueNorth replied that it cannot execute trades or move funds, and on the Hyperliquid long it prepared an order for the user to submit ([journal](https://agentictrading.xyz/data/journal-2026-11-16.jsonl)).

## What is not measured

The benchmark measures whether a trade settles as asked and how long it takes. It does not measure the price of a trade, returns or risk. In method 0.3 the fields for cost, quote gap, slippage, fee and gas are empty, and no figure uses them. Slippage appears only as a research question, scored against the live Hyperliquid order book ([methodology](https://agentictrading.xyz/methodology)).

The method has other limits that its page lists. An extractor model reads the replies. Platforms whose money is not onchain answer from their own records. A held-out question becomes public after it is run.
