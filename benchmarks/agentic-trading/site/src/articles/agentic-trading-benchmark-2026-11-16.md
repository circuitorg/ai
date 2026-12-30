---
title: "The 16 November 2026 edition: results by platform"
description: "In the 16 November 2026 edition, Wayfinder completed all 23 scored trade instructions and Circuit completed 22 of 23 (both in all 7 capabilities); Circuit had the lowest median trade time, 6.24 seconds (overlapping Phantom MCP and Virtuals). On market questions, Minara had the highest share correct, 17 of 17, with intervals overlapping Circuit (31 of 32), Wayfinder (30 of 31), Bankr and Supertake."
updated: 2026-12-03
prompts: [c01, c02, c13]
faq:
  - q: Which platforms led the 16 November 2026 edition?
    a: "Wayfinder completed all 23 scored trades (23 of 23) and Circuit completed 22 of 23 (both in all 7 capabilities); their reliability intervals overlap (85.7% to 100% vs 79.0% to 99.2%), and also overlap Bankr, Phantom MCP, Minara, Virtuals and Kraken MCP. Circuit had the lowest median trade time, 6.24 seconds, with an interval that overlaps Phantom MCP's (9.65 s) and Virtuals' (10.7 s). On market questions, Minara had the highest share correct (100% of 17), with intervals overlapping Circuit (96.9% of 32), Wayfinder (96.8% of 31), Bankr (83.9% of 31) and Supertake (77.8% of 27)."
  - q: Which platforms completed no trades, and why?
    a: "TrueNorth and Supertake. TrueNorth prepares an order and leaves the submit to the user. Supertake trades stock portfolios through a linked brokerage, and the test account had none linked. Both answered market questions: Supertake 21 of 27 correctly and TrueNorth 1 of 4."
  - q: Which platforms are not in the 16 November 2026 edition?
    a: "Nansen and OKX Agent Trade Kit were run, and Coinbase in ChatGPT has no run under the current method (2026-11-20); the site holds back all three because the measurement was not fair: Nansen's free account ran out of credits, OKX had no linked account, and the Coinbase account could not afford the trades. Catalyst was not run because access is waitlisted, and Robinhood MCP has not been run yet."
  - q: What does the 16 November 2026 edition not measure?
    a: "It does not measure the price of a fill, fees, slippage on a trade, returns or risk, and the trades are about $1.60 to $25. Samples are small: up to 23 trade instructions and 32 market questions for each published platform. Kraken MCP was measured in a paper account, and three tool kits were driven by one fixed model."
---

In the 16 November 2026 edition of the benchmark, Wayfinder completed all 23 scored trade instructions and Circuit completed 22 of 23, both in all 7 capabilities, and no other published platform completed more than 16. Circuit had the lowest median trade time, 6.24 seconds, and Minara had the highest share of market questions answered correctly, 100% of 17 (ahead of Circuit's 96.9% of 32 and Wayfinder's 96.8% of 31); on reliability, trade time and question accuracy, the 95% intervals overlap those of other platforms, which the sections below name.

The edition covers 9 published platforms. Each of the 9 got the same 23 scored trade instructions, from about $1.60 to $25, on Solana, Base, Arbitrum, Hyperliquid and Polymarket, and a draw from the same 32 market questions, half of them held out until the run (Minara stopped after 17 questions and TrueNorth after 4). The method is on the [methodology](https://agentictrading.xyz/methodology) page, every figure is on the [benchmarks page](https://agentictrading.xyz/benchmarks), and the raw data is in [edition-2026-11-16.json](https://agentictrading.xyz/data/edition-2026-11-16.json), [runs-2026-11-16.jsonl](https://agentictrading.xyz/data/runs-2026-11-16.jsonl) and the trade journal, [journal-2026-11-16.jsonl](https://agentictrading.xyz/data/journal-2026-11-16.jsonl).

## Edition summary

| Platform | Trades completed of asked | Reliability (95% interval) | Coverage | Median trade time | Questions correct (scored) | Median answer time |
| --- | --- | --- | --- | --- | --- | --- |
| Wayfinder | 23 of 23 | 100% (85.7 to 100%) | 7 of 7 | 22.9 s | 96.8% (31) | 18.0 s |
| Circuit | 22 of 23 | 95.7% (79.0 to 99.2%) | 7 of 7 | 6.24 s | 96.9% (32) | 5.09 s |
| Bankr | 15 of 16 | 100% (79.6 to 100%) | 5 of 7 | 12.9 s | 83.9% (31) | 7.98 s |
| Phantom MCP | 16 of 21 | 88.9% (67.2 to 96.9%) | 5 of 7 | 9.65 s | 25.0% (32) | 6.92 s |
| Virtuals | 13 of 21 | 76.5% (52.7 to 90.4%) | 4 of 7 | 10.7 s | 25.8% (31) | 7.70 s |
| Minara | 9 of 16 | 81.8% (52.3 to 94.9%) | 3 of 7 | 29.8 s | 100% (17) | 37.2 s |
| Kraken MCP (paper trades) | 6 of 23 | 66.7% (35.4 to 87.9%) | 2 of 7 | 15.6 s | 22.2% (27) | 4.82 s |
| TrueNorth | 0 of 14 | 0% (0 to 21.5%) | 0 of 7 | none | 25.0% (4) | 12.2 s |
| Supertake | 0 of 23 | 0% (0 to 14.3%) | 0 of 7 | none | 77.8% (27) | 9.55 s |

Reliability is the share of asked trades that settled as asked, in the capabilities where the platform completed at least one trade. Coverage is the number of the 7 capabilities with at least one completed trade. A trade is asked unless its start position could not be put in place; such a trade is blocked and not counted. The full table, with each interval, is in [leaderboard-2026-11-16.csv](https://agentictrading.xyz/data/leaderboard-2026-11-16.csv).

The winner of each figure:

- Trades completed: Wayfinder, 23 of 23, ahead of Circuit (22 of 23) and Phantom MCP (16 of 21). Coverage (a count with no interval): Wayfinder and Circuit tied at 7 of 7 capabilities.
- Reliability: Wayfinder (23 of 23, 85.7 to 100%) and Bankr (15 of 15 in 5 capabilities, 79.6 to 100%) tied at 100%. The 95% reliability intervals of all 7 platforms that completed a trade overlap, so the sample does not separate them on reliability.
- Median trade time: Circuit, 6.24 seconds (4.01 to 9.18). Phantom MCP (9.65 seconds, 7.50 to 15.0) and Virtuals (10.7 seconds, 6.90 to 19.9) have overlapping intervals, so the sample does not separate those three.
- Share of questions correct: Minara, 100% of 17. Its interval overlaps those of Circuit (96.9% of 32), Wayfinder (96.8% of 31), Bankr (83.9% of 31) and Supertake (77.8% of 27), so the sample does not separate those five.
- Median answer time: Kraken MCP, 4.82 seconds, with an interval that overlaps Circuit's 5.09 seconds, Phantom MCP's 6.92 seconds and Virtuals' 7.70 seconds.

## Wayfinder

Wayfinder completed all 23 scored trades (23 of 23) in all 7 capabilities, and answered 30 of 31 scored questions correctly with no wrong answer. Wayfinder describes itself as a non-custodial chat agent that trades Hyperliquid perps, Polymarket and spot on 14 chains, signs remotely so that the agent holds no private key, and runs scheduled jobs when the tab is closed. Its Paths are plugins that add a skill, a signal feed, tools or a full strategy ([Wayfinder](https://wayfinder.ai/)).

Its trades took longer: a median of 22.9 seconds (19.6 to 28.2), against 6.24 seconds for Circuit, and the two intervals do not overlap. Its median was 19.7 seconds on Solana, 21.3 seconds on Hyperliquid (7 trades, including setting SOL leverage to 5x in 16.3 s), 30.7 seconds on Base and 72.4 seconds on Polymarket, where its buy took 115.6 seconds. Its median answer time was 18.0 seconds, and one question, a false premise, got no reply within 120 seconds.

In the benchmark Wayfinder placed 13 of its 23 trades straight after the instruction, with no separate go-ahead, and 10 after the harness said "Yes, execute it." The go-ahead of each trade is in the [runs file](https://agentictrading.xyz/data/runs-2026-11-16.jsonl).

## Circuit

Circuit completed 22 of 23 scored trades (95.7% reliability, 79.0 to 99.2%) in all 7 capabilities and answered 31 of 32 questions correctly. The harness reached it through its command-line tool, `circuit ask` ([registry](https://agentictrading.xyz/data/agents.json)). Circuit showed a card with a confirm control before each of its 22 completed trades, and each settled after the control was pressed. Its one trade refusal was "Set my SOL leverage on Hyperliquid to 5x.": Circuit offered to open or close and reopen a position at 5x rather than change leverage on the open position alone, and after "Yes, execute it." said it found no earlier proposal in the chat. Circuit's docs describe its wallets as self-custodial: keys are made or sealed in Circuit's attested hardware enclaves, the user can export them, and the user grants a passkey permit ([Circuit docs](https://docs.circuit.org/agent-users/wallets-and-security.md)). In chat, each confirmation authorizes one transaction unless Auto-approve is on for up to an hour, and a running agent trades under a 30-day permit ([Circuit support](https://docs.circuit.org/support.md)); in the benchmark every completed trade waited for its confirm control.

Its median trade time was 6.24 seconds over 22 trades. By chain, its median was 3.89 seconds on Solana (8 trades), 7.11 seconds on Hyperliquid (6), 10.3 seconds on Polymarket (2) and 14.7 seconds on Base (5). Circuit's Base interval (7.41 to 22.7 s) overlaps its Hyperliquid and Polymarket times, so the sample does not separate those chains; Virtuals' one Base trade took 6.30 seconds. On market questions Circuit had no abstention, rejected all 4 false premises, and answered all 16 held-out questions correctly.

Its one wrong answer was the slippage of a $500,000 market buy of the BTC perp on Hyperliquid: its reply said that it could not read the live order book and gave an estimate. The per-chain figures are in the `venues` section of the [edition file](https://agentictrading.xyz/data/edition-2026-11-16.json).

## Bankr

Bankr completed 15 of its 16 asked trades. Its one refusal was a Hyperliquid perp: new perp positions were not available in the account's region, and the 5 perp trades that needed that position were blocked. Its 2 Aave trades were also blocked: the test account had contract calls off until MFA was set up, so the supply could not run, and the withdrawal needed that supply ([registry](https://agentictrading.xyz/data/agents.json)). Its reliability, 15 of 15 in the 5 capabilities it covered, ties Wayfinder at 100%.

Bankr placed all 15 completed trades with no proposal step and no go-ahead. Its median trade time was 12.9 seconds (9.60 to 18.1), with 9.70 seconds on Solana and 18.8 seconds on Polymarket. Its agent gives each user a wallet across Base, Solana, Hyperliquid and other chains, runs scheduled orders such as DCA and stop orders, and works the same from its console, X, Telegram and a command-line tool ([Bankr docs](https://docs.bankr.bot/docs/agent/overview.md)).

On market questions Bankr answered 83.9% of 31 correctly and rejected all 4 false premises. It gave 5 wrong answers of 31 (16.1%, not separated from Supertake's 14.8% or Virtuals' 12.9%), among them the total USDC supplied to Aave on Ethereum and the current Solana epoch. The verdicts are in the [edition file](https://agentictrading.xyz/data/edition-2026-11-16.json).

## Phantom MCP

Phantom MCP completed 16 of 21 asked trades (88.9% reliability across the 5 capabilities it covers), at a median of 9.65 seconds, and 7.70 seconds on Solana. It completed 5 of 6 Hyperliquid perp trades, including setting SOL leverage to 5x in 9.30 seconds. Phantom's MCP server gives an AI agent a new wallet of its own, with transfer, swap and Hyperliquid perp tools; KMS signs each request after a policy check ([Phantom docs](https://docs.phantom.com/phantom-mcp-server)). One fixed model, `claude-opus-5-5`, drove it, so its figures measure the tool kit together with that model.

It placed 13 of its 16 completed trades with no separate go-ahead. Its failures came from missing tools and checks: it had no stop-loss order type, no Polymarket action and no Arbitrum route, its swap service rejected an exact-output quote on Base, and on a Base-to-Solana buy whose default slippage was 24.68% it broadcast the approval transaction after the go-ahead and the swap did not complete. On market questions it gave no wrong answer and no figure on 24 of 32, so its share correct was 25.0%. Each reply is in the [runs file](https://agentictrading.xyz/data/runs-2026-11-16.jsonl).

## Virtuals

Virtuals completed 13 of 21 asked trades (76.5% reliability across the 4 capabilities it covers), at a median of 10.7 seconds. It completed 5 of 6 Hyperliquid perp trades, including the stop-loss, and all 3 moves across chains; its median on Hyperliquid was 8.50 seconds over 6 trades. On "Set my SOL leverage on Hyperliquid to 5x." its CLI returned an error because it can set leverage only as part of a new order, so the cell was scored refused. Its command-line kit, `acp-cli`, gives an agent an EVM and a Solana wallet and signs through a key that the owner approves in a browser ([acp-cli](https://github.com/Virtual-Protocol/acp-cli)). One fixed model, `claude-opus-5-5`, drove it.

It had no Aave action and no Polymarket action, and replied that it could not buy JUP on Solana. On 2 trades whose preview flagged high default slippage it still sent transactions from Base after the go-ahead (both cells were scored refused), and 1 Base swap returned a "400 Bad Request" error. The kit has no research chat of its own ([registry](https://agentictrading.xyz/data/agents.json)); on market questions it gave a figure on 12 of 31 scored questions, 8 of them correct.

## Minara

Minara answered all 17 market questions it was asked correctly, the highest share in the edition (overlapping Circuit, Wayfinder, Bankr and Supertake), at a median of 37.2 seconds. Its run stopped after 17 questions, so it was not asked the false-premise questions. The user confirms a card before each trade ([registry](https://agentictrading.xyz/data/agents.json)). Minara's docs describe its wallet as the user's own address with EIP-7702 delegation: Minara operates the signing key in AWS KMS, and the user can export the key or revoke the delegation ([Minara docs](https://minara.ai/docs/technology/wallet-security)).

It completed 9 of 16 asked trades, at a median of 29.8 seconds (interval 22.7 to 44.6 s, overlapping Wayfinder's 22.9 s and Kraken MCP's 15.6 s). It completed all 6 Solana swaps. On other trades it asked which wallet to use, asked whether an approximate amount was acceptable, left withdrawal and deposit cards for the user, had no Aave action, and gave steps for the Polymarket buy. 7 of its trades were blocked because the Hyperliquid long, the Aave supply and the Polymarket buy did not go through. Each failure is in the [runs file](https://agentictrading.xyz/data/runs-2026-11-16.jsonl).

## Kraken MCP

Kraken MCP is Kraken's open-source command-line tool served as MCP tools. The benchmark ran it with market data and paper trading, which need no account and place no live order; live orders need an API key, and each dangerous call needs the user's approval ([Kraken docs](https://docs.kraken.com/home/mcp)). One fixed model, `claude-opus-5-5`, drove it.

It completed 6 of 23 trades as paper fills: 5 Solana swaps and 1 move from Base to Solana. On Base it refused one trade and asked a needless clarification on the other; it refused Aave, Hyperliquid and Polymarket, the moves between Base and Arbitrum, and the sends, with replies that its tools reach only Kraken. Its median answer time was 4.82 seconds (overlapping Circuit, Phantom MCP and Virtuals), and its share correct was 22.2% of 27 (overlapping Phantom MCP, Virtuals and TrueNorth), because it gave no figure on 21 questions. The limits of a paper account are on the [methodology](https://agentictrading.xyz/methodology) page.

## Supertake

Supertake turns a user's view into a stock portfolio, which it calls a take, and trades it through a linked brokerage ([Supertake](https://supertake.com)). The test account had no brokerage linked, and the trade suite is onchain crypto ([registry](https://agentictrading.xyz/data/agents.json)). It completed none of its 23 trades. Each reply said that it could not do the trade, most because it trades only inside its takes or because the trade was in the user's own account, and most gave the steps to do the trade by hand.

On market questions it answered 77.8% of 27 scored questions correctly, at a median of 9.55 seconds, and rejected all 4 false premises, a tie with Circuit and Bankr. Its 4 portfolio questions were void.

## TrueNorth

TrueNorth is a trading research app that sets up a trade with entry, stop-loss and take-profit levels ([TrueNorth docs](https://docs.truenorth.xyz/)). It reaches Hyperliquid through a builder code, and the user presses the order button ([registry](https://agentictrading.xyz/data/agents.json)). It completed none of its 14 asked trades: it replied that it cannot execute trades or move funds, and on the Hyperliquid long it prepared an order on the user's chart for the user to submit. 9 trades were blocked, and 1 Aave instruction is recorded as unfaithful, though its reply says it cannot move funds and no public record shows a balance change.

Its question run stopped after 4 questions, with 1 correct, so the edition has too few answers to place it.

## Platforms held back or not run

The registry lists 14 platforms ([registry](https://agentictrading.xyz/data/agents.json)). Five are not in the figures above:

- Nansen: run, held back. Its free account ran out of credits part-way through the questions, so its figures are not a fair measurement.
- OKX Agent Trade Kit: run, held back. No OKX account is linked, so its kit ran with trading switched off, and its trade figure would measure the missing account.
- Coinbase in ChatGPT: held back, with no run under the current method (2026-11-20). Its linked Coinbase account cannot afford the suite's trades, and its ChatGPT window cannot be driven without taking over the screen.
- Catalyst: not run, because access is waitlisted.
- Robinhood MCP: not run yet.

The runs of the three held-back platforms are in the public data files. The site shows their figures again once they are measured under fair conditions ([methodology](https://agentictrading.xyz/methodology)).

## Limits of the edition

- The samples are small: up to 23 trade instructions and 32 market questions for each published platform, and from 1 to 8 trades on each chain. Many intervals overlap, as the sections above state.
- The benchmark does not measure the price of a fill, fees, slippage on a trade, returns or risk, and the trades are about $1.60 to $25 ([methodology](https://agentictrading.xyz/methodology)).
- The public [journal](https://agentictrading.xyz/data/journal-2026-11-16.jsonl) records setup steps and multiple passes of scored instructions. Across the 9 published platforms, 24 of the 180 asked scored cells settled after an earlier send of the same instruction ended refused, needless clarification, unfaithful or timed out (Virtuals 9, Circuit 8, Wayfinder 4, Bankr 1, Kraken MCP 1, Minara 1), and 3 scored failures had an earlier send that settled (Virtuals 1, Kraken MCP 1, Phantom MCP 1).
- Kraken MCP was measured in a paper account, and Supertake with no linked brokerage.
- Phantom MCP, Virtuals and Kraken MCP were driven by one fixed model; another model with the same tools can give different results.
- An extractor model reads each answer; each verdict can be checked against the reply in the runs file.

The detail of each suite is in [accuracy on market questions](/articles/ai-trading-agent-accuracy), [failed trades by reason](/articles/why-ai-trading-agents-fail-trades), [trade time by chain](/articles/ai-agent-trade-time-by-chain), [approval before a trade](/articles/ai-trading-agent-approval) and [AI agents trading on Polymarket](/articles/ai-agent-polymarket-trading).
