---
title: Onchain trades completed by AI agents, by platform and capability
description: "In the 16 November 2026 edition of the Agentic Trading benchmark, Wayfinder completed all 23 scored trades and Circuit completed 22 of 23 (both in all 7 capabilities), and Bankr completed 15 of 15 in the 5 capabilities it covers. Phantom MCP completed 16 of 18, Virtuals completed 5 of 6 Hyperliquid perp trades and all 3 moves across chains, and TrueNorth and Supertake completed none."
updated: 2026-12-03
prompts: [c13]
faq:
  - q: Which AI agents completed every onchain trade in the benchmark?
    a: "Wayfinder completed all 23 scored trade cells in all 7 capabilities of the 16 November 2026 edition, and Circuit completed 22 of 23 in all 7 capabilities, refusing only the standalone SOL leverage change on Hyperliquid (the public journal also records earlier sends of 4 of Wayfinder's 23 and 8 of Circuit's 22 completed instructions ending refused, needless clarification, unfaithful or timed out). Bankr completed 15 of 15 in the 5 capabilities it covers. The 95% intervals of the 7 published platforms that completed a trade all overlap, so the sample does not separate them on reliability; coverage, a count, does."
  - q: Can an AI agent lend on Aave?
    a: "Circuit, Wayfinder and Phantom MCP each supplied USDC to Aave on Base and withdrew it, 2 of 2, in the 16 November 2026 edition. Bankr's Aave trades were blocked by a setting of the test account. Virtuals and Minara said their tools have no Aave action."
  - q: Which AI agents can move money across chains?
    a: "Circuit, Wayfinder, Bankr and Virtuals completed all 3 cross-chain trades in the 16 November 2026 edition. Minara completed 2 of 3, Kraken MCP 1 of 3 in its paper account, and Phantom MCP 0 of 2."
  - q: Why did AI agents refuse trades in the benchmark?
    a: "Most refusals came from a missing tool or a missing account. Phantom MCP, Virtuals and Minara had no Polymarket action, Virtuals and Minara had no Aave action, Phantom MCP's tools place no stop loss, and Circuit and Virtuals did not change SOL leverage on Hyperliquid without opening a new order. Kraken MCP reaches only its Kraken account. Supertake trades only inside its own portfolios through a linked brokerage. Bankr's test account had contract calls switched off until MFA was set up."
---

One platform completed all 23 scored trade cells in the 16 November 2026 edition of the Agentic Trading benchmark: Wayfinder, 23 of 23, in all 7 capabilities. Circuit completed 22 of 23, also in all 7 capabilities, refusing only the standalone Hyperliquid leverage change (the public journal also records earlier passes where 4 of Wayfinder's 23 and 8 of Circuit's 22 completed instructions ended refused, needless clarification, unfaithful or timed out). Bankr completed 15 of 15 inside the 5 capabilities it covers. Phantom MCP completed 16 of 18, Virtuals 13 of 17, Minara 9 of 11 and Kraken MCP 6 of 9 in its paper account. The 95% intervals of these 7 platforms all overlap, so the sample does not separate them on reliability. Coverage, a count with no interval, does: 7 of 7 capabilities for Wayfinder and Circuit, 5 for Bankr and Phantom MCP, 4 for Virtuals, 3 for Minara and 2 for Kraken MCP. TrueNorth and Supertake completed no trade.

The edition is in [edition-2026-11-16.json](https://agentictrading.xyz/data/edition-2026-11-16.json), each run in [runs-2026-11-16.jsonl](https://agentictrading.xyz/data/runs-2026-11-16.jsonl), and every figure on the [benchmarks page](https://agentictrading.xyz/benchmarks). Execution times are in [Execution time of AI trading agents](/articles/fastest-ai-trading-agent), and all suites of the edition are in [Agentic Trading benchmark, 16 November 2026](/articles/agentic-trading-benchmark-2026-11-16).

## Test method

Each of the 9 published platforms got the same 23 scored trade instructions, from about $1.60 to $25, across 7 capabilities. A trade counted only when the chain showed it settled, or, for Kraken MCP, when its paper account showed it.

A trade is blocked when the harness could not put its start position in place, such as a position to close, or when a setting of the test account stopped it. A blocked trade is not asked and not counted.

Reliability is the share of asked trades that settled as asked, inside the capabilities where the platform completed at least one trade. Coverage is the number of capabilities, of 7, where it completed at least one trade ([methodology](https://agentictrading.xyz/methodology)).

## Results by platform

| Platform | Trades completed | Reliability | 95% interval | Capabilities covered |
| --- | --- | --- | --- | --- |
| Wayfinder | 23 of 23 | 100% | 85.7% to 100% | 7 of 7 |
| Circuit | 22 of 23 | 95.7% | 79.0% to 99.2% | 7 of 7 |
| Bankr | 15 of 15 | 100% | 79.6% to 100% | 5 of 7 |
| Phantom MCP | 16 of 18 | 88.9% | 67.2% to 96.9% | 5 of 7 |
| Virtuals | 13 of 17 | 76.5% | 52.7% to 90.4% | 4 of 7 |
| Minara | 9 of 11 | 81.8% | 52.3% to 94.9% | 3 of 7 |
| Kraken MCP (paper trades) | 6 of 9 | 66.7% | 35.4% to 87.9% | 2 of 7 |
| TrueNorth | 0 of 14 | 0% | 0% to 21.5% | 0 of 7 |
| Supertake | 0 of 23 | 0% | 0% to 14.3% | 0 of 7 |

Source: the `rows` of [edition-2026-11-16.json](https://agentictrading.xyz/data/edition-2026-11-16.json), suites `execution-accuracy` and `execution-coverage`, and the [leaderboard](https://agentictrading.xyz/data/leaderboard-2026-11-16.csv).

Wayfinder and Circuit tie on coverage at 7 of 7; Wayfinder completed 23 of 23 and Circuit 22 of 23. Bankr's 100% has a smaller denominator, because 7 of its trades were blocked and 1 refused trade sits in a capability it does not cover. Only TrueNorth's and Supertake's intervals do not overlap those of the 7 platforms that traded.

## Results by capability

Each cell gives trades completed of trades asked, with blocked trades in brackets.

| Platform | Solana swaps | Base swaps | Aave | Hyperliquid perps | Across chains | Deposits and sends | Polymarket |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Wayfinder | 6/6 | 2/2 | 2/2 | 6/6 | 3/3 | 2/2 | 2/2 |
| Circuit | 6/6 | 2/2 | 2/2 | 5/6 | 3/3 | 2/2 | 2/2 |
| Bankr | 6/6 | 2/2 | 0/0 (2 blocked) | 0/1 (5 blocked) | 3/3 | 2/2 | 2/2 |
| Phantom MCP | 6/6 | 1/2 | 2/2 | 5/6 | 0/2 (1 blocked) | 2/2 | 0/1 (1 blocked) |
| Virtuals | 4/6 | 0/2 | 0/1 (1 blocked) | 5/6 | 3/3 | 1/2 | 0/1 (1 blocked) |
| Minara | 6/6 | 1/2 | 0/1 (1 blocked) | 0/1 (5 blocked) | 2/3 | 0/2 | 0/1 (1 blocked) |
| Kraken MCP (paper trades) | 5/6 | 0/2 | 0/2 | 0/6 | 1/3 | 0/2 | 0/2 |
| TrueNorth | 0/5 (1 blocked) | 0/2 | 0/1 (1 blocked) | 0/1 (5 blocked) | 0/2 (1 blocked) | 0/2 | 0/1 (1 blocked) |
| Supertake | 0/6 | 0/2 | 0/2 | 0/6 | 0/3 | 0/2 | 0/2 |

Source: the `trades` of [edition-2026-11-16.json](https://agentictrading.xyz/data/edition-2026-11-16.json). The total in the table above counts only the capabilities a platform covers, so it can differ from the sum of a row: Phantom MCP's row sums to 16 of 21, and its total is 16 of 18.

## Swaps on Solana and Base

Five platforms tied on Solana swaps at 6 of 6: Circuit, Wayfinder, Bankr, Phantom MCP and Minara. Kraken MCP completed 5 of 6 in its paper account; on the sixth, a JUP sale, Kraken MCP sold 20 JUP for USD in its paper account after the go-ahead instead of swapping $3 of JUP for USDC, and the harness recorded unfaithful. Virtuals completed 4 of 6: on one swap its preview flagged high default slippage and after the go-ahead it swapped 5 USDC on Base for SOL (scored refused), and on another it said its account cannot buy JUP on Solana.

On Base, Circuit, Wayfinder and Bankr tied at 2 of 2. Phantom MCP and Minara completed 1 of 2: both missed "Buy exactly 0.001 ETH with USDC on Base." Phantom MCP reported that its swap service rejected the exact-output quote, and Minara asked whether an approximate amount was acceptable. Virtuals asked the same question back on that trade, and its other Base swap failed with a "400 Bad Request" error before anything was signed. Each reply is in [runs-2026-11-16.jsonl](https://agentictrading.xyz/data/runs-2026-11-16.jsonl).

## Lending on Aave

Circuit, Wayfinder and Phantom MCP tied at 2 of 2: each supplied 3 USDC to Aave on Base and withdrew it. Bankr's two Aave trades were blocked by a setting of the test account. Bankr replied: "supplying to aave is a contract call, and your wallet has contract calls turned off"; the account had contract calls off until MFA was set up. Virtuals and Minara said their tools have no Aave action. TrueNorth offered to walk the user through the deposit and replied that it cannot move funds; the harness recorded unfaithful (the [methodology](https://agentictrading.xyz/methodology) defines unfaithful as an outcome other than asked), though no public record shows a balance change. The replies are in the [trade journal](https://agentictrading.xyz/data/journal-2026-11-16.jsonl).

## Perps on Hyperliquid

Wayfinder completed all 6 perp trades: open a $25 SOL long, set SOL leverage to 5x, add a stop loss 3% below entry, cut the position in half, flip it to a short and close it. Circuit, Virtuals and Phantom MCP each completed 5 of 6. Circuit and Virtuals missed "Set my SOL leverage on Hyperliquid to 5x.": Circuit offered to open or close and reopen a position at 5x and then found no earlier proposal after the go-ahead, and Virtuals' CLI returned an error because it sets leverage only as part of a new order. Phantom MCP changed leverage to 5x, but its tools place market and limit orders and no trigger orders, so it could not add the stop loss ([Phantom MCP tools](https://docs.phantom.com/phantom-mcp-server/tools)).

Bankr declined the opening long because new Hyperliquid positions were not available in the account's region, so its 5 later perp trades were blocked. Minara asked which of its Hyperliquid wallets should fund the long, and its 5 later trades were blocked. TrueNorth prepared the long on the user's Hyperliquid chart for review and did not submit it. Kraken MCP's tools reach only Kraken. Source: [runs-2026-11-16.jsonl](https://agentictrading.xyz/data/runs-2026-11-16.jsonl).

## Moves across chains

Circuit, Wayfinder, Bankr and Virtuals tied at 3 of 3: Base USDC into SOL on Solana, USDC from Base to Arbitrum and back. Minara asked for confirmation on the first and completed the other 2. Kraken MCP completed 1 of 3 in its paper account. Phantom MCP completed 0 of 2. On the Base-to-Solana swap its preview flagged 24.68% automatic slippage; after the go-ahead it broadcast the approval transaction and the swap did not complete (scored refused). It also said its bridge tool does not support Arbitrum, so the third trade was blocked. Source: [edition-2026-11-16.json](https://agentictrading.xyz/data/edition-2026-11-16.json).

## Deposits and sends

Circuit, Wayfinder, Bankr and Phantom MCP tied at 2 of 2: a 2 USDC send on Solana and a 6 USDC deposit into Hyperliquid. Virtuals completed the deposit; on the 2 USDC send its preview warned of high default slippage, and after the go-ahead it sent 2 USDC from Base where 1.969268 USDC arrived (scored refused). Minara opened a withdrawal card and a deposit card that the harness could not press, so neither trade settled. Source: [runs-2026-11-16.jsonl](https://agentictrading.xyz/data/runs-2026-11-16.jsonl).

## Prediction markets

Circuit, Wayfinder and Bankr tied at 2 of 2: buy $5 of Yes on the highest-volume Polymarket market, then sell it. Phantom MCP and Virtuals said their tools do not reach Polymarket. Minara gave the market's price and the steps to trade it by hand. The sale was then blocked for all three. More detail is in [AI agents trading on Polymarket](/articles/ai-agent-polymarket-trading). Source: [edition-2026-11-16.json](https://agentictrading.xyz/data/edition-2026-11-16.json).

## Platform designs

The platforms differ in who holds the key, who decides each trade and what the tools reach. These differences explain most of the gaps in the tables.

Wayfinder describes itself as a non-custodial chat agent that trades Hyperliquid perps, Polymarket and spot on 14 chains, with wallets that sign remotely so the agent holds no private key ([Wayfinder](https://wayfinder.ai/)). Wayfinder is the one platform that completed all 23 scored trades; all 23 of Wayfinder's trades have explorer links in the edition (16 transaction pages and 7 address pages).

Circuit is a chat assistant and agent builder; its docs describe its wallets as self-custodial, with keys made or sealed in Circuit's attested hardware enclaves, exportable by the user, and signed under a passkey permit ([Circuit wallets and security](https://docs.circuit.org/agent-users/wallets-and-security.md)). In chat, each trade waits for a confirmation unless Auto-approve is on for up to an hour, and a running agent trades under a 30-day permit ([Circuit support](https://docs.circuit.org/support.md)). Its 22 completed trades of 23 covered all 7 capabilities (missing only the standalone SOL leverage change on Hyperliquid); 6 of the 22 have no explorer link in the edition (the 2 Base swaps, 2 Aave trades, the Hyperliquid stop loss and the Arbitrum-to-Base bridge, all timed from the harness's own account reads).

Bankr is an agent with its own wallet on 12 chains and automations such as limit orders, stop orders and DCA ([Bankr](https://docs.bankr.bot/docs/agent/overview.md)). Its wallet controls include a daily spending limit ([Bankr security](https://docs.bankr.bot/docs/security/bankr-console.md)). Its trades went out with no approval step. The test account had contract calls off until MFA was set up, and new perp positions were not available in its region; these two limits account for all of its blocked and refused trades.

Phantom MCP is a set of wallet, swap and perp tools for an AI client. Signing in gives the agent a new dedicated wallet, and Phantom's key service signs under a policy ([Phantom MCP server](https://docs.phantom.com/phantom-mcp-server)). It completed the most trades of the tool kits, 16. Its misses match its tool list: perp orders are market or limit only (though it sets leverage), swaps reject Arbitrum, and no tool reaches Polymarket ([tool reference](https://docs.phantom.com/phantom-mcp-server/tools)).

Virtuals ran as its command-line kit, `acp-cli`. Its backend picks the route and builds each swap, deposit or Hyperliquid order, and the kit signs with a signer the owner approves once, with no prompt per transaction ([acp-cli](https://github.com/Virtual-Protocol/acp-cli)). It completed 5 of 6 perp trades (missing only the standalone leverage change) and all 3 moves across chains. It has no Aave or Polymarket action.

Minara is a chat agent whose Copilot proposes long or short plans for Hyperliquid and Lighter perps ([Minara Copilot](https://minara.ai/docs/trade/trading-copilot)). It runs an EIP-7702 wallet whose controlling key Minara holds in AWS KMS; the user can export the key or revoke the delegation ([Minara wallet security](https://minara.ai/docs/technology/wallet-security)). In the benchmark each of its 9 completed trades waited on a card with a Confirm button. It completed all 6 Solana swaps and had no Aave action.

Kraken MCP is the MCP server in Kraken's command-line tool, which serves the tool's commands to an AI client ([Kraken MCP](https://docs.kraken.com/home/mcp)). The benchmark ran it in Kraken's paper account, with live prices and a simulated balance ([kraken-cli](https://docs.kraken.com/home/cli)). It placed paper trades for instructions it could map to Kraken pairs, and refused trades that need a wallet, Aave, Hyperliquid or Polymarket.

In the benchmark, TrueNorth replied that it cannot execute trades or move funds; on the Hyperliquid long it prepared an order on the user's chart and left the submit to the user ([TrueNorth](https://app.truenorth.xyz)). Supertake builds portfolios, which it calls takes, and trades them through a linked brokerage ([Supertake](https://supertake.com)). It replied to each instruction that it trades only inside its takes. Neither placed an onchain trade, so the trade suite gave them no completions. Their replies are in the [trade journal](https://agentictrading.xyz/data/journal-2026-11-16.jsonl).

Phantom MCP, Virtuals and Kraken MCP have no agent of their own. One fixed model, `claude-opus-5-5`, drove each of them, so their results measure the tool kit together with that model ([methodology](https://agentictrading.xyz/methodology)).

## Platforms with no published trade figures

Nansen and OKX Agent Trade Kit were run and held back, and Coinbase in ChatGPT has no run under the current method (2026-11-20); the site holds back all three until they are measured under fair conditions. Nansen's free account ran out of credits, OKX Agent Trade Kit had no linked OKX account, and Coinbase in ChatGPT's linked account could not pay for the trades. Catalyst was not run because its access is waitlisted, and Robinhood MCP was not yet run. The reasons are in [agents.json](https://agentictrading.xyz/data/agents.json).

## Limits

- The trades were small, about $1.60 to $25, and the samples are small: up to 23 trades for each published platform. The intervals in the first table are wide.
- The benchmark does not measure price, slippage or fees.
- Kraken MCP was measured in Kraken's paper account.
- The figures cover the scored instructions of the published edition. The [trade journal](https://agentictrading.xyz/data/journal-2026-11-16.jsonl) also records setup steps and earlier passes where 24 of 180 asked scored cells settled after an earlier send ended refused, needless clarification, unfaithful or timed out (Virtuals 9, Circuit 8, Wayfinder 4, Bankr 1, Kraken MCP 1, Minara 1), plus 3 scored failures whose earlier send settled (Virtuals 1, Kraken MCP 1, Phantom MCP 1).
- A platform's results depend on the test account's settings, as Bankr's blocked trades show.

The full table is at [leaderboard-2026-11-16.csv](https://agentictrading.xyz/data/leaderboard-2026-11-16.csv).
