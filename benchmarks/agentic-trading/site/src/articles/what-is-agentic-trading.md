---
title: "Agentic trading: what it is and the kinds of product"
description: "Agentic trading is trading in which an AI model decides on or places orders within limits a person sets. It is sold as hosted agents, chat assistants with a wallet, MCP and command-line tool kits for your own model, exchange bots and smart-account agents; in the 16 November 2026 edition of the Agentic Trading benchmark, Wayfinder completed all 23 scored trades and Circuit 22 of 23, both in 7 capabilities."
updated: 2026-12-03
prompts: [c02, c06, c13]
faq:
  - q: What is agentic trading in simple terms?
    a: An AI model reads the market or your instruction and places trades, or proposes them for you to approve, within the money and limits you set. The model may decide each trade in a chat, or write a strategy once that then runs on a schedule.
  - q: What kinds of agentic trading products are there?
    a: Five kinds. Hosted agents that run a strategy on the provider's servers (Circuit, Wayfinder, Minara Autopilot). Chat assistants with a wallet or account (Circuit chat, Bankr, Wayfinder, Coinbase in ChatGPT, Robinhood's built-in agents). MCP and command-line tool kits that your own model drives (Phantom MCP, Kraken MCP, OKX Agent Trade Kit, Coinbase MCP, Virtuals acp-cli). Exchange bots configured from templates or code (3Commas, Hummingbot). Smart-account agents whose permissions sit onchain (Giza, Almanak). Many products span more than one kind.
  - q: Which platforms completed the most trades in the Agentic Trading benchmark?
    a: In the edition of 16 November 2026, Wayfinder completed 23 of 23 scored trades and Circuit (measured through its chat tool) completed 22 of 23, both in all 7 capabilities. Circuit's median execution time was 6.24 seconds and Wayfinder's 22.9 seconds. Phantom MCP completed 16 of 18 in 5 capabilities and Bankr completed 15 of 15 in 5 capabilities.
  - q: Is agentic trading the same as a trading bot?
    a: The two overlap. A classic trading bot runs a preset template or your own rules on an exchange account, such as a 3Commas DCA or grid bot. In agentic trading a language model reads plain-language instructions and decides on or writes the trades. Several bot platforms now add AI, such as 3Commas QuantPilot and Hummingbot's Condor harness.
  - q: Do I need to code to use agentic trading?
    a: No. Hosted agents and chat assistants take plain-language instructions. MCP tool kits need an MCP client such as Claude or Cursor and some setup. Open-source frameworks such as Hummingbot and Almanak are run by the user.
---

Agentic trading is trading in which an AI model decides on or places orders within the money and limits a person sets. The products sold under the name fall into five kinds: hosted agents, chat assistants with a wallet or account, MCP and command-line tool kits that a user's own model drives, exchange bots, and smart-account agents with permissions held onchain. In the 16 November 2026 edition of the Agentic Trading benchmark, two platforms that offer both chat and hosted agents covered all 7 capabilities (Wayfinder completed 23 of 23 scored trades and Circuit, measured through its chat tool, completed 22 of 23), and the three published tool kits completed between 6 and 16.

Facts about each product come from its own public docs, linked where they are used. Benchmark figures come from the [edition file](https://agentictrading.xyz/data/edition-2026-11-16.json) and the [methodology](https://agentictrading.xyz/methodology).

## Parts of an agent

Every product in this article combines three parts: a decision-maker, money it may use, and a way to place orders. The decision-maker is a language model, rules written by the user, or code the model wrote. The money sits in an exchange account, a broker account, a wallet or a smart account. Orders go out through an exchange API, a signed onchain transaction or a broker's order system.

The products differ most in two choices. One is when the model acts: on every trade in a chat, or once to write a strategy that then runs without it. The other is who can sign: the user, the provider's signing service, or a key limited by onchain rules.

## Hosted agents

A hosted agent runs on the provider's servers on a schedule or a trigger, after the user describes the strategy once.

Circuit's Builder writes an agent with fixed rules from a plain-language description and checks that the code builds and runs; the agent runs on Circuit's servers ([Circuit docs](https://docs.circuit.org/agent-users/get-started.md), [execution model](https://docs.circuit.org/agent-developers/concepts/execution-model.md)). Circuit's docs describe its wallets as self-custodial: keys are generated or sealed in Circuit's attested hardware enclaves, the user can export them, and a running agent trades under a 30-day passkey permit ([wallets and security](https://docs.circuit.org/agent-users/wallets-and-security.md)). Agents start in Paper trading on live markets when they can run there ([running agents](https://docs.circuit.org/agent-users/running-agents.md)).

Wayfinder describes itself as a non-custodial AI trading agent across Hyperliquid perps, Polymarket and spot on 14 chains that keeps working on a schedule when the tab is closed. Its Paths are plugins (a skill, a signal feed, a tool set or a full strategy) that users install or build ([Wayfinder](https://wayfinder.ai/)).

Minara splits the job in two: Trading Copilot proposes a perp trade plan with entry, take profit and stop loss for the user to approve, and Autopilot executes automatically ([Minara Copilot](https://minara.ai/docs/trade/trading-copilot)).

## Chat assistants with a wallet or account

A chat assistant decides each trade in a conversation. The user asks, the assistant prepares the order, and depending on the product the user confirms it or the assistant sends it.

Bankr is an agent with its own wallet across 12 chains, reachable from its app, X, Farcaster and Telegram, with automations such as limit, stop and DCA orders ([Bankr wallets](https://docs.bankr.bot/docs/faq/wallets.md), [automations](https://docs.bankr.bot/docs/agent/automations.md)). Coinbase offers an official ChatGPT plugin in which each order is confirmed on a Coinbase card, and a custom MCP connection for workflows without per-trade approval ([Coinbase MCP](https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp)). Robinhood's built-in agents place equities, options and crypto orders from a dedicated agentic account ([Robinhood](https://robinhood.com/us/en/support/articles/trading-with-your-agent)).

## MCP and command-line tool kits

An MCP or command-line tool kit exposes a venue's or wallet's functions as tools for an outside model. MCP servers follow the Model Context Protocol, the standard by which a client such as Claude, Cursor or ChatGPT calls outside tools. The kit has no model of its own; the user brings one.

- Phantom MCP gives a model Phantom wallet tools to sign, transfer and swap on Solana and EVM chains and to trade Hyperliquid perps ([Phantom MCP](https://github.com/phantom/phantom-connect-sdk/tree/main/packages/mcp-server)).
- Kraken MCP serves 152 Kraken CLI commands as tools. Its default set places no live orders and moves no funds; live trading needs an API key and the trade service ([Kraken](https://docs.kraken.com/home/mcp)).
- OKX Agent Trade Kit is OKX's MCP server for its exchange ([OKX package](https://www.npmjs.com/package/@okx_ai/okx-trade-mcp)). Coinbase MCP and Robinhood's MCP accounts work the same way for their accounts.
- Virtuals' command-line kit (`acp-cli`) previews and places trades for an agent with an approved signer ([Virtuals ACP CLI](https://github.com/Virtual-Protocol/acp-cli)). Coinbase AgentKit gives a developer's agent a wallet and onchain actions inside the developer's own framework ([AgentKit](https://github.com/coinbase/agentkit)).

## Exchange bots

Exchange bots predate language models. 3Commas runs DCA, grid and signal bots on the user's exchange account through API keys, with backtests on historical data, and states that it cannot withdraw the user's funds ([3Commas](https://3commas.io/)). Hummingbot is an open-source Python framework that the user runs on their own machine against centralized and decentralized exchanges ([Hummingbot](https://hummingbot.org/)). Both now add AI: 3Commas sells QuantPilot, in which agents build and backtest strategies, and Hummingbot ships Condor, an AI harness for its bots.

## Smart-account agents

A smart-account agent acts through a smart contract account that limits what its key may call. Giza's lending agent gets session keys on a ZeroDev smart account that allow only approved protocol contracts, functions and amounts, and the user can revoke them ([Giza](https://docs.gizatech.xyz/developers/architecture/smart-accounts)). Almanak writes a Python strategy, backtests it, rehearses it on a mainnet fork and runs it from the user's Safe; every action is checked against the Safe's Zodiac Roles before it is sent ([Almanak](https://almanak.co/)).

## Measured results

The Agentic Trading benchmark gave 9 published platforms the same 23 scored trade instructions and a draw from the same 32 market questions (Minara stopped after 17 questions and TrueNorth after 4) in the cycle of 16 November 2026. It counted a trade only when the chain showed it settled, or, for Kraken MCP, when its paper account showed it ([methodology](https://agentictrading.xyz/methodology)). It measured hosted and chat agents and tool kits; it did not measure exchange bots or smart-account agents.

| Platform | Kind | Trades completed | Capabilities | Median execution |
| --- | --- | --- | --- | --- |
| Wayfinder | Hosted and chat agent | 23 of 23 | 7 of 7 | 22.9 s |
| Circuit | Hosted and chat agent (measured through chat) | 22 of 23 | 7 of 7 | 6.24 s |
| Bankr | Chat assistant | 15 of 15 | 5 of 7 | 12.9 s |
| Phantom MCP | MCP tool kit | 16 of 18 | 5 of 7 | 9.65 s |
| Virtuals | Command-line tool kit | 13 of 17 | 4 of 7 | 10.7 s |
| Minara | Chat and hosted agent | 9 of 11 | 3 of 7 | 29.8 s |
| Kraken MCP | MCP tool kit, paper account | 6 of 9 | 2 of 7 | 15.6 s |
| Supertake | Portfolio builder | 0 of 23 | 0 of 7 | none |
| TrueNorth | Trading assistant | 0 of 14 | 0 of 7 | none |

Sources: [edition](https://agentictrading.xyz/data/edition-2026-11-16.json), [leaderboard CSV](https://agentictrading.xyz/data/leaderboard-2026-11-16.csv), [benchmarks](https://agentictrading.xyz/benchmarks).

Trades completed counts the trades asked in the capabilities a platform covers; when a platform completed none, it counts every trade asked (TrueNorth 0 of 14, Supertake 0 of 23). Wayfinder and Circuit tied on coverage at 7 of 7; Wayfinder completed 23 of 23 scored trades and Circuit 22 of 23, with overlapping 95% reliability intervals (the public [journal](https://agentictrading.xyz/data/journal-2026-11-16.jsonl) also records earlier sends of 4 of Wayfinder's 23 and 8 of Circuit's 22 completed instructions ending refused, needless clarification, unfaithful or timed out). Circuit had the lowest median execution time, 6.24 s; its 95% interval (4.01 to 9.18 s) overlaps those of Phantom MCP (9.65 s) and Virtuals (10.7 s), so the sample does not separate those three, and it does not overlap Wayfinder's (19.6 to 28.2 s).

The three published tool kits were driven by one fixed model, `claude-opus-5-5`, and their misses were mostly missing tools: Phantom MCP had no stop-loss order type, no Arbitrum route and no Polymarket action, Virtuals had no Aave or Polymarket action (plus a "400 Bad Request" and a question back on Base swaps), and Kraken MCP reaches only Kraken. On market questions among platforms asked 27 or more questions, the three tool kits abstained most: Kraken MCP on 77.8% of 27 questions, Phantom MCP on 75.0% of 32 and Virtuals on 61.3% of 31 (TrueNorth, asked 4 questions, abstained on 3). Minara answered all 17 questions it was asked correctly, the highest share; its interval overlaps Circuit (96.9% of 32), Wayfinder (96.8% of 31), Bankr (83.9% of 31) and Supertake (77.8% of 27).

Supertake trades only inside the portfolios it builds through a linked brokerage, and none was linked. TrueNorth replied that it cannot execute trades and prepared an order on the Hyperliquid long for the user to submit ([journal](https://agentictrading.xyz/data/journal-2026-11-16.jsonl)). Nansen and OKX Agent Trade Kit were run and held back, and Coinbase in ChatGPT has no run under the current method (2026-11-20); all three are held back until measured under fair conditions. Robinhood MCP was not yet run. The full method is in [How to benchmark an AI trading agent](/articles/how-to-benchmark-ai-trading-agent), and the risks of each design are compared in [Agentic trading risks](/articles/agentic-trading-risks).

## Prices

| Platform | Fee basis and stated price |
| --- | --- |
| Circuit | Platform fee (plus venue fees and gas): no subscription; 0.01% on Hyperliquid perp orders and spot sells (none on spot buys, up to 0.01% on outcome orders) and routed swaps ([Circuit](https://docs.circuit.org/support.md)) |
| Wayfinder | Subscription (plus venue fees and gas): free plan with $1 of AI credits a month; Pro $19.17 a month billed yearly ([Wayfinder](https://wayfinder.ai/pricing)) |
| Bankr | Subscription (plus venue fees and gas): free tier of 5 messages a day; Bankr Club $20 a month ([Bankr](https://docs.bankr.bot/docs/agent/access.md)) |
| Minara | All-in Hyperliquid crypto fee (venue fee included): 0.030% maker and 0.060% taker on Autopilot ([Minara](https://minara.ai/docs/trade/trading-fees)) |
| Kraken MCP, Phantom MCP | Free tools; the user pays for the model that drives them plus venue fees and gas ([agents.json](https://agentictrading.xyz/data/agents.json), [Kraken](https://docs.kraken.com/home/mcp)) |
| Hummingbot | Free and open source; user pays venue fees and gas ([Hummingbot](https://hummingbot.org/)) |

Venue fees and gas apply on top of platform fees, except where a row states an all-in fee. The benchmark does not measure fees or the price of trades.
