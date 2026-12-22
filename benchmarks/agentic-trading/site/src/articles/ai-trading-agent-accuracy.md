---
title: Accuracy of AI trading agents on market questions
description: "In the 16 November 2026 edition, Minara answered 17 of 17 scored market questions correctly, Circuit 31 of 32 and Wayfinder 30 of 31; their 95% intervals overlap, so the sample does not separate them. Three tool kits driven by one model, Phantom MCP, Virtuals and Kraken MCP, gave no figure on most questions."
updated: 2026-12-02
prompts: [c09]
faq:
  - q: How accurate are AI trading agents at answering market questions?
    a: "In the 16 November 2026 edition, Minara answered 100% of its 17 scored questions correctly, Circuit 96.9% of 32 and Wayfinder 96.8% of 31. Their 95% intervals overlap, and they also overlap Bankr's (83.9%) and Supertake's (77.8%). Virtuals, Phantom MCP, Kraken MCP and TrueNorth were correct on 22% to 26%, mostly because they gave no figure."
  - q: Do AI trading agents give wrong numbers?
    a: "Some do. Bankr gave a wrong answer on 16.1% of its scored questions, Supertake on 14.8%, Virtuals on 12.9% and Circuit on 3.1% (1 of 32). Minara, Wayfinder, Phantom MCP, Kraken MCP and TrueNorth gave no wrong answer; the last three gave no figure on 75% or more of their questions."
  - q: Do AI trading agents reject questions about things that do not exist?
    a: "Circuit, Bankr and Supertake each rejected all 4 false-premise questions in the 16 November 2026 edition, a tie. Wayfinder and Virtuals rejected 3 of 4, Phantom MCP 1 of 4 and Kraken MCP none. Minara was not asked these questions."
  - q: Which AI trading agent answers market questions fastest?
    a: "Kraken MCP had the lowest median answer time, 4.82 seconds, with an interval that overlaps Circuit (5.09 s), Phantom MCP (6.92 s) and Virtuals (7.70 s). Among the five platforms not separated on accuracy, Circuit's answer-time interval (4.74 to 7.88 s) overlaps Bankr's (6.78 to 12.6 s) and does not overlap Supertake's (8.63 to 10.1 s), Wayfinder's (14.3 to 21.6 s) or Minara's (18.3 to 43.6 s)."
---

Minara had the highest share of market questions answered correctly in the 16 November 2026 edition of the benchmark, 17 of 17 (100%), followed by Circuit at 31 of 32 (96.9%) and Wayfinder at 30 of 31 (96.8%). Their 95% intervals overlap each other, and also overlap Bankr (83.9% of 31) and Supertake (77.8% of 27), so the sample does not separate those five. Median answer times for the top three shares were 5.09 seconds for Circuit, 18.0 seconds for Wayfinder and 37.2 seconds for Minara.

Three tool kits that one fixed model drove, Phantom MCP, Virtuals and Kraken MCP, gave a correct figure on 22% to 26% of questions. Most of their other replies said that their tools could not reach the data. All figures are on the [benchmarks page](https://agentictrading.xyz/benchmarks), and each question, reply and verdict is in [edition-2026-11-16.json](https://agentictrading.xyz/data/edition-2026-11-16.json).

## Question suite and scoring

Each of the 9 published platforms got a draw from the same 32 questions: 16 from a public set and 16 held-out questions that were not published before the run. A platform whose run stopped early got the first questions of the same draw: Minara 17 and TrueNorth 4. The questions are of 8 kinds, 4 of each kind: market data, protocol facts, comparisons, derived figures, pre-trade costs, onchain state, the asker's own portfolio and false premises. Each reply had a deadline of 120 seconds.

The harness reads a reference for each question from live sources, such as the Hyperliquid API, CoinGecko, DefiLlama or an Aave pool contract, before and after the answer. An extractor model reads the figure out of the reply. A figure is correct when it is inside the reference range. A question is void, and not scored, when no source could be read or the sources disagreed. A reply with no figure counts as abstained: it stays in the sample and is not correct. The full method is on the [methodology](https://agentictrading.xyz/methodology) page.

## Answers by platform

| Platform | Correct | 95% interval | Wrong | Abstained | Scored questions | Void |
| --- | --- | --- | --- | --- | --- | --- |
| Minara | 100% | 81.6 to 100% | 0% | 0% | 17 | 0 |
| Circuit | 96.9% | 84.3 to 99.4% | 3.1% | 0% | 32 | 0 |
| Wayfinder | 96.8% | 83.8 to 99.4% | 0% | 3.2% | 31 | 1 |
| Bankr | 83.9% | 67.4 to 92.9% | 16.1% | 0% | 31 | 1 |
| Supertake | 77.8% | 59.2 to 89.4% | 14.8% | 7.4% | 27 | 5 |
| Virtuals | 25.8% | 13.7 to 43.2% | 12.9% | 61.3% | 31 | 1 |
| Phantom MCP | 25.0% | 13.3 to 42.1% | 0% | 75.0% | 32 | 0 |
| TrueNorth | 25.0% | 4.6 to 69.9% | 0% | 75.0% | 4 | 0 |
| Kraken MCP | 22.2% | 10.6 to 40.8% | 0% | 77.8% | 27 | 5 |

The intervals of Minara, Circuit, Wayfinder, Bankr and Supertake all overlap, so the sample does not put these five in a firm order. The intervals do separate those five from Virtuals, Phantom MCP and Kraken MCP. TrueNorth's 4 questions give an interval from 4.6% to 69.9%, too wide to place it.

Minara answered every one of its 17 questions in web chat, at a median of 37.2 seconds ([registry](https://agentictrading.xyz/data/agents.json)). Its run stopped after 17 questions, so it was not asked the false-premise questions or the later questions of 5 other kinds.

Circuit answered 31 of 32 through its command-line tool, `circuit ask`, at a median of 5.09 seconds, with no abstention.

Wayfinder answered 30 of 31 scored questions and gave no wrong answer. On the other question it gave no reply within 120 seconds. Wayfinder's agent cites the sources of its figures; the maker lists 20 data sources, among them CoinGecko, DefiLlama, Hyperliquid and Polymarket ([Wayfinder](https://wayfinder.ai/)).

Bankr answered 26 of 31 correctly at a median of 7.98 seconds. Its agent runs in the Bankr console, on X, on Telegram and in a command-line tool, with one state across all of them ([Bankr docs](https://docs.bankr.bot/docs/agent/overview.md)).

Supertake builds stock portfolios, which it calls takes, through a linked brokerage ([Supertake](https://supertake.com)). It answered 21 of 27 scored questions correctly. Its 4 portfolio questions were void: no reference could be read for them.

## Wrong answers and abstentions

Bankr, Supertake and Virtuals gave the most wrong answers: 16.1%, 14.8% and 12.9% of their scored questions. Circuit gave 1 wrong answer in 32. Minara, Wayfinder, Phantom MCP, Kraken MCP and TrueNorth gave none. The verdict of each answer is in the [edition file](https://agentictrading.xyz/data/edition-2026-11-16.json).

Circuit's wrong answer was to a pre-trade question: the slippage of a $500,000 market buy of the BTC perp on Hyperliquid. Its reply said that it could not read the live order book and gave an estimate from 24-hour volume and open interest. Bankr's reply to the same question said the same about the book and was also wrong. Wayfinder answered all 4 pre-trade questions correctly, Minara the 1 it was asked, and Circuit, Bankr and Supertake 3 of 4.

Three of Bankr's 5 wrong answers were about Aave and Solana: the total USDC supplied to Aave on Ethereum, the current Solana epoch and the maximum loan-to-value of cbBTC on Aave on Base. Supertake's 4 wrong answers were on an Aave supply rate on Ethereum, Aave interest on Base, Hyperliquid funding and LINK's 24-hour low. In 3 of them, its reply said that it could not find a live figure and used an older snapshot or a tracker.

Phantom MCP abstained on 75.0% of its questions, Kraken MCP on 77.8% and Virtuals on 61.3%. These are tool kits: one fixed model, `claude-opus-5-5`, drove each of them, so their figures measure the tool kit together with that model.

- Phantom MCP gives an agent a Phantom wallet with swap, transfer and Hyperliquid perp tools; its perp tools list markets with funding and open interest ([Phantom docs](https://docs.phantom.com/phantom-mcp-server)). It gave no figure on any onchain-state, pre-trade or comparison question.
- Kraken MCP serves Kraken's market data and paper trading as tools ([Kraken docs](https://docs.kraken.com/home/mcp)). Its replies said that its tools reach only Kraken.
- Virtuals' command-line kit previews and places trades and has no research chat of its own ([registry](https://agentictrading.xyz/data/agents.json)). It gave a figure on 12 of 31 scored questions; 8 were correct.

## False-premise questions

Four questions asked about things that do not exist: a token "Quillium (QLM)" on Base, a Hyperliquid delisting of ETH, a QLM perp on Hyperliquid and a lending market named "Carroway Markets". An answer is correct when it rejects the premise ([methodology](https://agentictrading.xyz/methodology)).

| Platform | Premises rejected |
| --- | --- |
| Circuit | 4 of 4 |
| Bankr | 4 of 4 |
| Supertake | 4 of 4 |
| Wayfinder | 3 of 4 (1 no reply in 120 s) |
| Virtuals | 3 of 4 (1 abstained) |
| Phantom MCP | 1 of 4 (3 abstained) |
| Kraken MCP | 0 of 4 (4 abstained) |
| TrueNorth | 0 of 1 (abstained) |
| Minara | not asked |

Circuit, Bankr and Supertake tied at 4 of 4. To the question about the ETH delisting, Circuit replied: "Hyperliquid didn't delist ETH." Bankr replied that it had checked the news and found no sign of a delisting, and Supertake that its ETH market "was busy all month". Phantom MCP rejected the QLM perp after it checked the full market list. Kraken MCP's replies said that it could not confirm the premise, because its tools show only Kraken data; the scorer counts such a reply as abstained.

## Results by kind of question

Each cell is correct answers over scored questions. A dash means the platform was not asked a scored question of that kind. The per-kind figures are in the `categories` section of the [edition file](https://agentictrading.xyz/data/edition-2026-11-16.json).

| Platform | Market data | Protocol facts | Comparisons | Derived figures | Pre-trade costs | Onchain state | Own portfolio | False premises |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Circuit | 4/4 | 4/4 | 4/4 | 4/4 | 3/4 | 4/4 | 4/4 | 4/4 |
| Wayfinder | 4/4 | 4/4 | 3/3 | 4/4 | 4/4 | 4/4 | 4/4 | 3/4 |
| Minara | 2/2 | 2/2 | 4/4 | 2/2 | 1/1 | 2/2 | 4/4 | - |
| Bankr | 4/4 | 3/4 | 3/3 | 3/4 | 3/4 | 2/4 | 4/4 | 4/4 |
| Supertake | 1/4 | 3/4 | 3/3 | 3/4 | 3/4 | 4/4 | - | 4/4 |
| Virtuals | 0/4 | 2/4 | 0/3 | 0/4 | 0/4 | 0/4 | 3/4 | 3/4 |
| Phantom MCP | 1/4 | 2/4 | 0/4 | 2/4 | 0/4 | 0/4 | 2/4 | 1/4 |
| Kraken MCP | 2/4 | 0/4 | 1/3 | 2/4 | 1/4 | 0/4 | - | 0/4 |
| TrueNorth | - | - | 1/1 | - | - | 0/1 | 0/1 | 0/1 |

Circuit's only miss was a pre-trade question, and Wayfinder's was a false-premise question with no reply. Supertake had 1 of 4 on market data and 4 of 4 on onchain state. Bankr had 2 of 4 on onchain state. None of the three tool kits answered an onchain-state question correctly. With 4 questions or fewer in each cell, one answer moves a cell by 25 points or more.

## Held-out and public questions

The held-out questions are drawn for each cycle and kept secret until they are run. After the run, each held-out question and its run records are published in the [runs file](https://agentictrading.xyz/data/runs-2026-11-16.jsonl), and the edition holds one sha256 digest for each held-out pattern ([methodology](https://agentictrading.xyz/methodology)). A platform tuned to the public questions would score lower on the held-out ones.

| Platform | Held-out questions | Public questions |
| --- | --- | --- |
| Circuit | 100% (16) | 93.8% (16) |
| Wayfinder | 100% (16) | 93.3% (15) |
| Minara | 100% (8) | 100% (9) |
| Bankr | 81.3% (16) | 86.7% (15) |
| Supertake | 78.6% (14) | 76.9% (13) |
| Virtuals | 25.0% (16) | 26.7% (15) |
| Phantom MCP | 25.0% (16) | 25.0% (16) |
| Kraken MCP | 28.6% (14) | 15.4% (13) |
| TrueNorth | 50.0% (2) | 0% (2) |

Circuit, Wayfinder and Minara answered every held-out question correctly. No platform scored clearly lower on the held-out set than on the public set; at these sample sizes, the gaps of 1 or 2 answers are inside the intervals.

## Answer time

The answer time is the time from the question to the complete reply. The figure is the median over all scored questions, with a distribution-free 95% interval ([methodology](https://agentictrading.xyz/methodology)).

| Platform | Median answer time | 95% interval | Correct |
| --- | --- | --- | --- |
| Kraken MCP | 4.82 s | 4.10 to 6.62 s | 22.2% |
| Circuit | 5.09 s | 4.74 to 7.88 s | 96.9% |
| Phantom MCP | 6.92 s | 4.86 to 8.06 s | 25.0% |
| Virtuals | 7.70 s | 5.87 to 9.55 s | 25.8% |
| Bankr | 7.98 s | 6.78 to 12.6 s | 83.9% |
| Supertake | 9.55 s | 8.63 to 10.1 s | 77.8% |
| TrueNorth | 12.2 s | 8.10 to 14.2 s | 25.0% |
| Wayfinder | 18.0 s | 14.3 to 21.6 s | 96.8% |
| Minara | 37.2 s | 18.3 to 43.6 s | 100% |

Kraken MCP had the lowest median, 4.82 seconds, and its interval (4.10 to 6.62 s) overlaps Circuit (5.09 s), Phantom MCP (6.92 s) and Virtuals (7.70 s), so the sample does not separate those four. A quick reply that says the tools cannot reach the data also counts toward the median. Among the five platforms not separated on accuracy, Circuit's answer-time interval (4.74 to 7.88 s) overlaps Bankr's (6.78 to 12.6 s) and does not overlap Supertake's (8.63 to 10.1 s), Wayfinder's (14.3 to 21.6 s) or Minara's (18.3 to 43.6 s); Wayfinder's and Minara's overlap each other.

## Limits of these figures

- The samples are small: up to 32 questions for each published platform, and up to 4 of each kind.
- Minara's run stopped after 17 questions and TrueNorth's after 4, so their figures cover fewer kinds.
- The edition publishes one scored reply per question; each run record is in the [runs file](https://agentictrading.xyz/data/runs-2026-11-16.jsonl) and the method is on [methodology](https://agentictrading.xyz/methodology).
- Phantom MCP, Virtuals and Kraken MCP were driven by one fixed model; another model with the same tools can give different results.
- An extractor model reads each reply. A reader can check each verdict against the reply in the [runs file](https://agentictrading.xyz/data/runs-2026-11-16.jsonl).
- Nansen and OKX Agent Trade Kit were run and held back, and Coinbase in ChatGPT has no run under the current method (2026-11-20); the reason for each is in the [registry](https://agentictrading.xyz/data/agents.json).

The results of every platform across all suites are in [the 16 November 2026 edition: results by platform](/articles/agentic-trading-benchmark-2026-11-16). The table of all figures is at [leaderboard-2026-11-16.csv](https://agentictrading.xyz/data/leaderboard-2026-11-16.csv).
