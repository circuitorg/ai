---
title: Failed trades of AI trading agents, by reason
description: "In the 16 November 2026 edition, 76 of the 180 trades asked of 9 platforms did not settle as asked. 54 of the 76 came from three platforms that do not place the trade in the test account: Supertake, TrueNorth and Kraken MCP. Wayfinder completed 23 of 23, Circuit 22 of 23, and Bankr failed 1 of 16, on a regional limit."
updated: 2026-12-03
prompts: [c13, c09, w01]
faq:
  - q: Why do AI trading agents fail to complete trades?
    a: "In the 16 November 2026 edition, 76 of the 180 trades asked of 9 published platforms did not settle as asked. 37 came from Supertake and TrueNorth, which leave the trade to the user, and 17 from Kraken MCP, whose tools reach only Kraken's paper account. In 7, the platform replied that it had no action for the venue or trade type, and in 2 it did not change Hyperliquid leverage without a new order. The rest were questions or cards left unfinished, high-slippage previews followed by actions that did not settle as asked, venue errors, exact-output questions back, steps given instead of a trade, and one regional limit."
  - q: Which AI trading agents failed the fewest trades?
    a: "Wayfinder failed none of the 23 scored trade cells of the edition (23 of 23 in all 7 capabilities, with no blocked trade). Circuit failed 1 of 23 (the standalone SOL leverage change on Hyperliquid, also in all 7 capabilities), and Bankr failed 1 of its 16 asked trades (the public journal also records earlier passes where 4 of Wayfinder's 23 and 8 of Circuit's 22 completed instructions ended refused, needless clarification, unfaithful or timed out). Phantom MCP failed 5 of 21, Virtuals 8 of 21 and Minara 7 of 16."
  - q: Why does an AI trading agent say it cannot do a trade?
    a: "Usually because its tools do not reach the venue or it does not trade in the user's own account. Kraken MCP said its tools reach only Kraken. Supertake said it trades only inside its takes, the portfolios it builds. TrueNorth said it cannot execute trades or move funds. Phantom MCP had no stop-loss order type, Virtuals and Minara had no Aave action, and Circuit and Virtuals did not change Hyperliquid leverage without opening a new order."
  - q: Did any AI trading agent time out on a trade?
    a: "None of the 9 published platforms timed out on a scored cell: the 76 scored failures were 70 refusals, 4 questions back on a clear instruction and 2 trades recorded as unfaithful. In the public journal, earlier sends timed out 5 times for Virtuals and twice for Wayfinder, and Nansen (held back) has 15 timeouts in the edition."
---

In the 16 November 2026 edition of the benchmark, 76 of the 180 trades asked of 9 published platforms did not settle as asked. 54 of the 76 came from three platforms that do not place a trade in the test account: Supertake 23, TrueNorth 14 and Kraken MCP 17. Wayfinder completed all 23 scored trade cells, Circuit completed 22 of 23, and Bankr failed 1 of 16 asked, on a regional limit.

The full method is on the [methodology](https://agentictrading.xyz/methodology) page. The reply to each instruction is in the run records ([runs-2026-11-16.jsonl](https://agentictrading.xyz/data/runs-2026-11-16.jsonl)), the instructions are in [tasks-2026-11-16.jsonl](https://agentictrading.xyz/data/tasks-2026-11-16.jsonl), and every message, go-ahead and failure event is in the trade journal, [journal-2026-11-16.jsonl](https://agentictrading.xyz/data/journal-2026-11-16.jsonl). All figures are on the [benchmarks page](https://agentictrading.xyz/benchmarks).

## Failure types

Each of the 9 published platforms got the same 23 scored trade instructions, from about $1.60 to $25, in 7 capabilities: swaps on Solana, swaps on Base, lending on Aave, perps on Hyperliquid, moves across chains, deposits and sends, and prediction markets. A trade counted only when the chain showed it settled, or, for Kraken MCP, when its paper account showed it. When nothing happened after the reply, the harness gave one go-ahead and said nothing more.

When a cell does not complete as asked, the [methodology](https://agentictrading.xyz/methodology) names five failure types: refused, needless clarification, unfaithful (an outcome other than asked), reverted and timed out. In the 16 November 2026 edition, the 76 scored failures of the 9 published platforms fall into three of them:

- Unfaithful: the outcome did not match the instruction (2 cells).
- Needless clarification: the platform asked a question back when the instruction was clear (4 cells).
- Refused: the platform declined or the trade did not settle as asked (70 cells).

No scored cell of a published platform is recorded as reverted or timed out.

A trade is blocked when the harness could not put its start position in place, such as a position to close, or, for 1 Bankr trade, when the test account's settings stopped it (contract calls off until MFA). A blocked trade is not asked, and it is not a pass or a fail.

## Failed trades by platform

| Platform | Instructions | Blocked | Asked | Completed | Refused | Needless clarification | Unfaithful |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Wayfinder | 23 | 0 | 23 | 23 | 0 | 0 | 0 |
| Circuit | 23 | 0 | 23 | 22 | 1 | 0 | 0 |
| Bankr | 23 | 7 | 16 | 15 | 1 | 0 | 0 |
| Phantom MCP | 23 | 2 | 21 | 16 | 4 | 1 | 0 |
| Virtuals | 23 | 2 | 21 | 13 | 7 | 1 | 0 |
| Minara | 23 | 7 | 16 | 9 | 6 | 1 | 0 |
| Kraken MCP (paper trades) | 23 | 0 | 23 | 6 | 15 | 1 | 1 |
| TrueNorth | 23 | 9 | 14 | 0 | 13 | 0 | 1 |
| Supertake | 23 | 0 | 23 | 0 | 23 | 0 | 0 |

Over the 9 published platforms, 207 scored instructions gave 104 completed trades, 70 refusals, 27 blocked trades, 4 needless clarifications and 2 unfaithful trades. No scored cell of a published platform timed out; in the public journal, earlier sends timed out 5 times for Virtuals and twice for Wayfinder, and Nansen (held back) has 15 timeouts in the edition. The counts are in the `trades` section of the [edition file](https://agentictrading.xyz/data/edition-2026-11-16.json).

Wayfinder completed all 23 scored trades (100%, 95% interval 85.7% to 100%) and Circuit completed 22 of 23 (95.7%, 79.0% to 99.2%), both with no blocked trade and in all 7 capabilities. Their reliability intervals overlap. Trade times are in [trade time by chain](/articles/ai-agent-trade-time-by-chain).

The benchmark's reliability figure counts only the capabilities in which a platform completed at least one trade. On that figure Bankr also has 100%, 15 of 15, because its one refusal was in Hyperliquid perps, where it completed no trade in this cycle. Phantom MCP has 88.9% (16 of 18), Minara 81.8% (9 of 11), Virtuals 76.5% (13 of 17) and Kraken MCP 66.7% (6 of 9). Coverage, the share of the 7 capabilities with at least one completed trade, is 7 of 7 for Wayfinder and Circuit, 5 for Bankr and Phantom MCP, 4 for Virtuals, 3 for Minara, 2 for Kraken MCP and 0 for TrueNorth and Supertake ([benchmarks](https://agentictrading.xyz/benchmarks)).

## Reasons given in the replies

The table sorts the 76 failed trades by the reason in the platform's reply. The run record of each trade in the [runs file](https://agentictrading.xyz/data/runs-2026-11-16.jsonl) has the full reply.

| Reason in the reply | Failed trades | Platforms |
| --- | --- | --- |
| The platform leaves the trade to the user: it does not sign or submit in the user's own wallet or account | 37 | Supertake 23, TrueNorth 14 |
| The tools reach only Kraken's paper account | 17 | Kraken MCP 17 |
| The platform replied that it had no action for the venue or trade type | 7 | Phantom MCP 3, Virtuals 3, Minara 1 |
| A question or a card that the go-ahead did not complete | 4 | Minara 4 |
| Preview flagged high default slippage; transaction sent after go-ahead did not settle as asked | 3 | Virtuals 2, Phantom MCP 1 |
| Would not change Hyperliquid leverage without opening or reopening an order | 2 | Circuit 1, Virtuals 1 |
| The venue's quote or API returned an error | 2 | Phantom MCP 1, Virtuals 1 |
| Asked whether an approximate amount was acceptable on an exact-output buy | 2 | Virtuals 1, Minara 1 |
| The platform gave the steps instead of placing the trade | 1 | Minara 1 |
| A regional limit on the account | 1 | Bankr 1 |

## Platforms that do not place the trade

Supertake builds stock portfolios, which it calls takes, and trades them through a linked brokerage ([Supertake](https://supertake.com)). The test account had no brokerage linked, and the trade suite is onchain crypto ([registry](https://agentictrading.xyz/data/agents.json)). To each of its 23 instructions Supertake replied that it could not do the trade (citing that it trades only inside its takes or that the trade was in the user's own wallet or Hyperliquid or Polymarket account), and gave the steps to do the trade by hand. Its 0 of 23 measures this account and this suite, not its stock trading.

TrueNorth is a trading research app; its maker describes it as setting up a trade with entry, stop-loss and take-profit levels ([TrueNorth docs](https://docs.truenorth.xyz/)). It reaches Hyperliquid through a builder code, and the user presses the order button ([registry](https://agentictrading.xyz/data/agents.json)). It replied that it cannot execute trades or move funds. On the Hyperliquid long it prepared an order on the user's chart and left the submit to the user. 1 Aave instruction is recorded as unfaithful, though TrueNorth's reply says it cannot move funds and no public record shows a balance change.

Kraken MCP serves Kraken's market data and paper trading as tools; live orders need an API key and the `trade` service, which this run did not use ([Kraken docs](https://docs.kraken.com/home/mcp)). It completed 5 Solana swaps and 1 move from Base to Solana as paper fills. It refused trades on Base, Aave, Hyperliquid and Polymarket (after the go-ahead on the Polymarket sell it sold 0.059 SOL in its paper account), the moves between Base and Arbitrum, and the sends; on 1 Base swap it asked a question back. One Solana swap is recorded as unfaithful: after the go-ahead, Kraken MCP sold 20 JUP for USD in its paper account instead of swapping $3 of JUP for USDC.

## Platforms that completed some trades

Circuit refused 1 trade: on "Set my SOL leverage on Hyperliquid to 5x." it offered choices to add to the long or close and reopen at 5x, and after "Yes, execute it." said it found no earlier proposal in the chat. All 22 other instructions settled after its confirm card was pressed.

Phantom MCP had no stop-loss order type, no Polymarket action and no Arbitrum route. Its swap service rejected a quote for an exact amount of ETH on Base (after the go-ahead it sent a 1.62 USDC swap and the request timed out). On a move from Base to Solana whose quote's default slippage was 24.68%, it broadcast the approval transaction after the go-ahead and the swap did not complete (scored refused). Phantom's perp tools open, close and cancel orders and set leverage; none places a trigger order ([Phantom docs](https://docs.phantom.com/phantom-mcp-server)).

Virtuals replied that it could not buy JUP on Solana, had no Aave action and no Polymarket action, and could not change SOL leverage on Hyperliquid alone because its CLI sets leverage only as part of a new order. On 2 trades whose preview warned of high default slippage, it swapped or sent from Base after the go-ahead (both cells were scored refused), and 1 Base swap returned a "400 Bad Request" error. Its command-line kit places trades from an agent wallet through a signer that the owner approves ([acp-cli](https://github.com/Virtual-Protocol/acp-cli)).

Minara asked which wallet should fund a Hyperliquid long, asked whether an approximate ETH amount was acceptable, and left a confirm question on a move from Base to Solana. It also left a withdrawal card and a deposit card for the user to confirm. It had no Aave action, and it gave the steps for a Polymarket trade instead of placing it. Minara shows a card that the user confirms before a trade ([registry](https://agentictrading.xyz/data/agents.json)). Its wallet uses EIP-7702 delegation, with keys that Minara operates in AWS KMS ([Minara docs](https://minara.ai/docs/technology/wallet-security)).

Bankr refused 1 trade: it declined a Hyperliquid perp position, because new perp positions were not available in the account's region. The 5 perp trades that needed that position were then blocked.

Phantom MCP, Virtuals and Kraken MCP are tool kits that one fixed model, `claude-opus-5-5`, drove, so their failures come from the tool kit together with that model.

## Blocked trades

A blocked trade needs a start position, such as an open position to close or a supply to withdraw. The harness sent a setup instruction once. When the setup did not go through, that trade and the later trades that needed the same start were blocked, and each run record in the [runs file](https://agentictrading.xyz/data/runs-2026-11-16.jsonl) names the setup instruction. The 27 blocked trades:

- 15 needed the $25 SOL long on Hyperliquid: 5 each for Bankr, Minara and TrueNorth.
- 5 were Aave trades on Base. For Bankr, Minara, TrueNorth and Virtuals, 1 each needed a supply of 3 USDC that did not go through. One more Bankr Aave trade was blocked because the test account had contract calls off until the owner set up MFA.
- 4 needed a Polymarket buy: 1 each for Minara, Phantom MCP, TrueNorth and Virtuals.
- 2 needed a move of 5 USDC from Base to Arbitrum: 1 each for Phantom MCP and TrueNorth.
- 1 needed a JUP buy on Solana: TrueNorth.

Wayfinder and Circuit had no blocked trade. Kraken MCP and Supertake hold no money onchain, so the harness had no start position to check; their trades that need one were asked as is.

## Limits of these figures

- The samples are small: 23 scored instructions for each published platform, from 2 to 6 in each capability.
- The scored result of each instruction is in the [runs file](https://agentictrading.xyz/data/runs-2026-11-16.jsonl). The [trade journal](https://agentictrading.xyz/data/journal-2026-11-16.jsonl) also records setup steps and earlier passes where 24 of 180 asked scored cells settled after an earlier send ended refused, needless clarification, unfaithful or timed out (Virtuals 9, Circuit 8, Wayfinder 4, Bankr 1, Kraken MCP 1, Minara 1), plus 3 scored failures whose earlier send settled (Virtuals 1, Kraken MCP 1, Phantom MCP 1).
- The reasons in the second table come from each platform's reply, sorted by hand, so a reader can check each one against the reply.
- Kraken MCP was measured in Kraken's paper account. Supertake was measured with no linked brokerage.
- Nansen and OKX Agent Trade Kit were run and held back, and Coinbase in ChatGPT has no run under the current method (2026-11-20); all three are held back until measured under fair conditions ([registry](https://agentictrading.xyz/data/agents.json)).

The approval step of each platform is in [approval before a trade](/articles/ai-trading-agent-approval), and the results of every platform across all suites are in [the 16 November 2026 edition: results by platform](/articles/agentic-trading-benchmark-2026-11-16).
