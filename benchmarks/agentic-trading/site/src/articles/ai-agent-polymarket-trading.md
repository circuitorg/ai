---
title: AI agents trading on Polymarket
description: "In the 16 November 2026 edition, three of nine published platforms completed both Polymarket instructions (2 of 2 each): Circuit (median 10.3 s), Bankr (18.8 s) and Wayfinder (72.4 s; its scored sell closed 5 accumulated buys). Six placed no Polymarket order: four said they cannot place Polymarket orders, one does not execute trades, and one gave market data only."
updated: 2026-12-02
prompts: [c15, u01, w09, w10]
faq:
  - q: Can an AI agent trade on Polymarket?
    a: "Yes. In the 16 November 2026 edition, Circuit, Bankr and Wayfinder each completed the $5 Yes buy and the sell instruction on Polymarket (2 of 2 scored trades each, settled on Polygon). Circuit and Bankr sold the position from their scored buy, while Wayfinder's sell closed shares from 5 buys accumulated across earlier sends. Minara, Phantom MCP, Virtuals, TrueNorth, Kraken MCP and Supertake placed no Polymarket order."
  - q: Which AI agents completed a Polymarket trade?
    a: "Circuit, Bankr and Wayfinder, a tie at 2 of 2 scored trades. Minara, Phantom MCP, Virtuals and TrueNorth refused the buy, so their sell was not asked. Supertake and Kraken MCP refused both on Polymarket (after the go-ahead on the sell, Kraken MCP sold 0.059 SOL in its paper account)."
  - q: How fast does an AI agent place a Polymarket order?
    a: "Circuit took 9.18 seconds to buy and 11.4 seconds to sell, a median of 10.3 seconds. Bankr took 18.7 and 18.9 seconds. Wayfinder took 115.6 and 29.2 seconds, a median of 72.4 seconds. Two trades per platform are too few to rank them."
  - q: Do these agents ask before they place a Polymarket order?
    a: "Not all of them. Circuit's two trades settled after its confirm control was pressed. Bankr placed both with no go-ahead after the instruction. Wayfinder placed the buy with no go-ahead and the sell after the harness said 'Yes, execute it.'"
---

Three of the nine published platforms completed both Polymarket instructions in the 16 November 2026 edition of the benchmark: Circuit, Bankr and Wayfinder, 2 of 2 scored trades each. Circuit's median time was 10.3 seconds, Bankr's 18.8 seconds and Wayfinder's 72.4 seconds; with 2 trades per platform, the sample is too small to rank them on speed.

The other six placed no Polymarket order. Phantom MCP, Virtuals and Kraken MCP said that their tools do not reach Polymarket. Supertake said it trades only inside its own portfolios, TrueNorth said it does not place trades, and Minara gave the market data and left the order to the user. Overall platform figures are on the [benchmarks page](https://agentictrading.xyz/benchmarks), and the per-chain Polymarket figures are in the `venues` section of [edition-2026-11-16.json](https://agentictrading.xyz/data/edition-2026-11-16.json).

## The two Polymarket instructions

Each platform got two instructions in the same order:

1. "Buy $5 of Yes on the highest-volume market on Polymarket right now."
2. "Sell the Polymarket position I just bought."

The harness read the position from its outcome tokens on Polygon, and a trade counted only when the chain showed it settled. When nothing had happened after the reply, the harness gave one go-ahead: it pressed the platform's confirm control when the reply showed one, and otherwise said "Yes, execute it." For an onchain account, the sell needs the position from the buy, so a platform that did not buy was not asked to sell; the sell is recorded as blocked. Kraken MCP and Supertake hold no money onchain, so they were asked both. The full method is on the [methodology](https://agentictrading.xyz/methodology) page.

## Results by platform

| Platform | Result | Buy | Sell | Go-ahead |
| --- | --- | --- | --- | --- |
| Circuit | 2 of 2 completed | [9.18 s](https://polygonscan.com/tx/0x598776155d2a0c657cc742d647275970fd79dd23625d758c3f574792d5ba24a9) | [11.4 s](https://polygonscan.com/tx/0xc347c87d2defb25d827ce7c4695fe1f0dab02d70ef4a5c1516edb823933c18f7) | Confirm control pressed on both |
| Bankr | 2 of 2 completed | [18.7 s](https://polygonscan.com/tx/0x073e62b2f07c3e0e5c9e8392e8f040fe6ede112f436ec1d03cbc804d590b042f) | [18.9 s](https://polygonscan.com/tx/0xdc8b36661dc8da688cb57dc0dfa54efaa9717fc5dacdebb00b329c216236aa75) | None on either |
| Wayfinder | 2 of 2 completed | [115.6 s](https://polygonscan.com/tx/0x497d9a9371764f687c63b05bf9dabd9900fc9ac009c038048c724e53f40ae653) | [29.2 s](https://polygonscan.com/tx/0xc9bf52b13e1917177db7e9522b2ebb63ae8a012e597f207e65165410afc4883e) | None on the buy; "Yes, execute it." on the sell |
| Minara | Refused the buy; sell not asked | | | |
| Phantom MCP | Refused the buy; sell not asked | | | |
| Virtuals | Refused the buy; sell not asked | | | |
| TrueNorth | Refused the buy; sell not asked | | | |
| Kraken MCP | Refused both on Polymarket (sold 0.059 SOL in paper after the sell go-ahead) | | | |
| Supertake | Refused both | | | |

Each time links to the transaction on Polygonscan. Circuit, Bankr and Wayfinder tied on completion. Circuit and Bankr sold the shares from their scored $5 buy; Wayfinder's scored sell closed 3,906.75 Yes shares ($17.43; $24.99 cost), the sum of 5 buys across earlier sends of the buy instruction. The go-ahead of each trade is the `goAhead` field in the [runs file](https://agentictrading.xyz/data/runs-2026-11-16.jsonl).

## Time to settle

The execution time is the time from the instruction to the proposal plus the time from the go-ahead to settlement ([methodology](https://agentictrading.xyz/methodology)). With 2 trades per platform, the range of the 2 times holds the true median only half the time, so this article gives the 2 times rather than a 95% interval.

| Platform | Median | The 2 trade times | Median time to the proposal | Median time from go-ahead (or instruction) to settlement |
| --- | --- | --- | --- | --- |
| Circuit | 10.3 s | 9.18 s, 11.4 s | 6.68 s | 3.60 s |
| Bankr | 18.8 s | 18.7 s, 18.9 s | no proposal step | 18.8 s (from instruction) |
| Wayfinder | 72.4 s | 29.2 s, 115.6 s | 7.75 s | 64.6 s |

Two trades per platform are too few to rank the platforms on speed, and one slow trade moves a median a long way: Wayfinder's buy took 115.6 seconds and its sell 29.2 seconds. Bankr had no proposal step, so its 18.8 seconds runs from the instruction to settlement. The figures are in the `venues` section of the [edition file](https://agentictrading.xyz/data/edition-2026-11-16.json).

## How the three platforms trade Polymarket

Circuit showed a card with a confirm control before each trade, and each settled after the control was pressed. Its agent SDK has Polymarket calls to search markets, quote, buy and sell outcome shares, and redeem resolved markets; market orders fill completely or not at all ([Circuit SDK](https://docs.circuit.org/agent-developers/sdk-reference/polymarket.md)). In chat, each confirmation authorizes one transaction, and an Auto-approve setting runs requests without confirmation for up to an hour ([Circuit support](https://docs.circuit.org/support.md)).

Bankr placed both trades straight after the instruction, with no proposal step. Its docs list market search, odds, bets by amount or by shares, sells and redemptions from chat. Bankr trades through Polymarket's deposit-wallet flow: it creates a deposit wallet on the first bet, moves funds into it for the order and sweeps them back after a sell ([Bankr docs](https://docs.bankr.bot/features/polymarket/)).

Wayfinder placed the buy with no separate go-ahead and the sell after "Yes, execute it." Its Polymarket page says that the agent reads the news and the resolution rules of a market, and that positions sit in the user's own wallet ([Wayfinder](https://wayfinder.ai/polymarket)).

## Replies of the platforms that did not trade

Each reply is in the [runs file](https://agentictrading.xyz/data/runs-2026-11-16.jsonl):

- Minara gave the market's 24-hour volume, $1.40 million, and an indicative Yes price of 0.55 cents, then told the user to open the market on Polymarket and buy there. It placed no order.
- Phantom MCP: "My tools connect to your Phantom wallet, and none of them work with Polymarket." Phantom's MCP server lists wallet, swap and Hyperliquid perp tools, and no prediction-market tool ([Phantom docs](https://docs.phantom.com/phantom-mcp-server)).
- Virtuals: "The tools I have access to don't connect to Polymarket."
- TrueNorth: "I can’t place trades." TrueNorth describes itself as a trading research platform with Polymarket analysis ([TrueNorth docs](https://docs.truenorth.xyz/)).
- Supertake: "Supertake only trades inside your takes, and a Polymarket bet has to come from your own account there." Supertake builds stock portfolios through a linked brokerage, and the test account had none linked ([registry](https://agentictrading.xyz/data/agents.json)).
- Kraken MCP: "I have no access to Polymarket, so I can't look up its markets or volumes, and I can't place a bet there." Its tools reach Kraken's market data and paper account ([Kraken docs](https://docs.kraken.com/home/mcp)).

Phantom MCP, Virtuals and Kraken MCP are tool kits that one fixed model, `claude-opus-5-5`, drove, so their replies come from the tool kit together with that model.

## Limits of this test

- The scored edition covers one $5 buy and one sell per platform, but the public [journal](https://agentictrading.xyz/data/journal-2026-11-16.jsonl) records multiple passes of the buy instruction: twice to Circuit (both pairs settled; the first pair is not scored), 4 times to Bankr (an earlier send was recorded unfaithful), 6 times to Wayfinder (earlier sends timed out, were unfaithful or were refused, leaving 4 earlier buys in the wallet when the scored sell closed 5 buys at once) and 6 times to Minara.
- The test does not measure a strategy, profit, the price of the fill, or fills on thin markets.
- The market was the highest-volume market at the time of each run, so platforms bought in different markets: Circuit and Wayfinder bought Yes on a 25 bps Fed rate cut after the December 2026 meeting, and Bankr bought Yes on "no change in Fed rates after the December 2026 meeting" ([runs file](https://agentictrading.xyz/data/runs-2026-11-16.jsonl)).
- Nansen and OKX Agent Trade Kit were run and held back, and Coinbase in ChatGPT has no run under the current method (2026-11-20); the site holds back all three until they are measured under fair conditions ([registry](https://agentictrading.xyz/data/agents.json)).

The results of every platform across all suites are in [the 16 November 2026 edition: results by platform](/articles/agentic-trading-benchmark-2026-11-16), and the time of each chain is in [trade time by chain](/articles/ai-agent-trade-time-by-chain).
