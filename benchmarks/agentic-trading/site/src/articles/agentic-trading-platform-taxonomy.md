---
title: "Crypto trading bots and AI trading agents: architecture, custody, and execution matrix"
description: "An architectural and empirical comparison of 28 crypto trading bots, open-source frameworks, smart-account agents, MCP tool kits, and hosted AI trading agents across custody, venues, interfaces, testing tools, and the 16 November 2026 execution benchmark."
updated: 2026-12-11
prompts: [c01, c02, c06, c09, x01, x02, x03]
faq:
  - q: How do AI trading agents differ from rule-based crypto trading bots?
    a: Rule-based bots such as 3Commas, Pionex, Cryptohopper, Coinrule, Bitsgap, WunderTrading, and Gainium execute fixed grid, DCA, or signal rules on exchange accounts through API keys. Open-source frameworks such as Freqtrade, Hummingbot, Jesse, OctoBot, and NautilusTrader run user-written code on a local machine or server. AI trading agents such as Wayfinder, Circuit, Bankr, Minara, and MCP tool kits add a language model that interprets natural-language instructions or compiles strategies into code and executes trades across onchain and exchange venues.
  - q: Which platforms were measured on real trades in the 16 November 2026 benchmark?
    a: Nine published platforms were given the same 23 scored onchain trade instructions across 7 capabilities. Inside the capabilities each platform covered, Wayfinder completed 23 of 23 trades (median 22.9 s), Circuit completed 22 of 23 (median 6.24 s), Phantom MCP completed 16 of 18 across 5 capabilities (median 9.65 s), Bankr completed 15 of 15 across 5 capabilities (median 12.9 s), Virtuals completed 13 of 17 across 4 capabilities (median 10.7 s), Minara completed 9 of 11 across 3 capabilities (median 29.8 s), Kraken MCP completed 6 of 9 paper trades across 2 capabilities (median 15.6 s), and TrueNorth and Supertake completed 0.
  - q: Which crypto trading bots are open source and self-hosted?
    a: Freqtrade, Hummingbot, Jesse, OctoBot, NautilusTrader, and ElizaOS publish open-source code that users run on their own hardware or servers. Users hold their own exchange API keys or wallet private keys and pay only venue fees, server costs, and any external model API charges.
  - q: Which platforms let users keep funds in onchain smart accounts with contract-enforced limits?
    a: Almanak runs strategies through a user Safe checked by Zodiac Roles, Giza executes through ZeroDev smart-account session keys limited to approved contracts and amounts, and DeFi Saver automates non-custodial position management through smart wallets and protocol recipes.
  - q: Do MCP trading kits include an AI model?
    a: No. Model Context Protocol (MCP) and CLI tool kits such as Coinbase MCP, Kraken MCP, OKX Agent Trade Kit, Phantom MCP, Robinhood MCP, and Virtuals acp-cli expose venue or wallet actions as tools. The user connects an external model such as Claude or ChatGPT to drive them.
---

Automated crypto trading tools split into five architectures: cloud exchange bots, self-hosted open-source frameworks, smart-account automation protocols, MCP and command-line tool kits, and hosted AI trading agents. The 16 November 2026 edition of the [Agentic Trading benchmark](https://agentictrading.xyz/benchmarks) measured 9 published AI agent platforms and tool kits on 23 scored trade instructions and 32 market questions, while traditional exchange bots, self-hosted frameworks, and smart-account protocols are compared here by documented custody, venues, strategy interface, testing tools, and fee structure.

Every measured number comes from the committed [16 November 2026 edition](https://agentictrading.xyz/data/edition-2026-11-16.json) and [trade journal](https://agentictrading.xyz/data/journal-2026-11-16.jsonl). Facts about unmeasured platforms come from their public documentation and source repositories, linked below and maintained in individual [platform dossiers](/platforms).

## Five architectures at a glance

| Architecture | Representative platforms | Custody and signing | Primary venues | How strategies are defined |
| --- | --- | --- | --- | --- |
| Cloud exchange bots | 3Commas, Bitsgap, Coinrule, Cryptohopper, Gainium, Pionex, WunderTrading | Exchange holds funds; bot trades via restricted API keys (or native exchange account on Pionex) | Centralized spot and futures exchanges (Binance, Bybit, Coinbase, Kraken, OKX, KuCoin) | Web templates (DCA, grid, signal, TradingView webhooks) and no-code rule builders |
| Open-source self-hosted frameworks | ElizaOS, Freqtrade, Hummingbot, Jesse, NautilusTrader, OctoBot | User holds exchange API keys or local wallet keys on own machine or VPS | Centralized exchanges and supported DEX connectors | Python, Rust, or TypeScript strategy code and config files |
| Smart-account automation | Almanak, DeFi Saver, Giza | User smart account or Safe; onchain permissions and session keys restrict calls | EVM DeFi lending, yield, vault, and DEX protocols | Onchain recipes, strategy templates, or sandboxed Python |
| MCP and CLI tool kits | Coinbase MCP, Kraken MCP, OKX Agent Trade Kit, Phantom MCP, Robinhood MCP, Virtuals acp-cli | Exchange API, OAuth grant, KMS wallet, or browser-approved agent signer | Provider's exchange, brokerage, or supported chains | External AI model calls exposed tools over MCP or CLI |
| Hosted AI trading agents | Bankr, Circuit, Minara, Supertake, TrueNorth, Wayfinder | Provider-operated wallet (Privy, AWS KMS, enclave, or remote signer) or linked brokerage | Multi-chain DEX swaps, Hyperliquid perps, Polymarket, lending, or equities | Natural-language chat instructions, scheduled jobs, or model-generated code |

## Measured AI agents and tool kits (16 November 2026 edition)

In cycle `2026-11-16`, each of the 9 published platforms received the same 23 scored onchain trade instructions ($1.60 to $25) across 7 capabilities (Solana swaps, Base swaps, cross-chain moves, Aave lending, Hyperliquid perps, Polymarket prediction markets, and transfers) plus up to 32 market questions. The table lists platforms alphabetically.

| Platform | Architecture | Completed trades (of asked) | Reliability (95% CI) | Coverage | Median trade time (95% CI) | Research accuracy (n) |
| --- | --- | --- | --- | --- | --- | --- |
| [Bankr](/platforms/bankr) | Hosted chat agent | 15 of 16 | 100.0% (79.6 to 100%) | 5 of 7 | 12.9 s (9.60 to 18.1 s) | 83.9% (31) |
| [Circuit](/platforms/circuit) | Hosted agent and chat (CLI) | 22 of 23 | 95.7% (79.0 to 99.2%) | 7 of 7 | 6.24 s (4.01 to 9.18 s) | 96.9% (32) |
| [Kraken MCP](/platforms/kraken-mcp) | MCP tool kit (paper) | 6 of 23 | 66.7% (35.4 to 87.9%) | 2 of 7 | 15.6 s (10.4 to 34.9 s) | 22.2% (27) |
| [Minara](/platforms/minara) | Hosted agent and chat | 9 of 16 | 81.8% (52.3 to 94.9%) | 3 of 7 | 29.8 s (22.7 to 44.6 s) | 100.0% (17) |
| [Phantom MCP](/platforms/phantom-mcp) | MCP tool kit | 16 of 21 | 88.9% (67.2 to 96.9%) | 5 of 7 | 9.65 s (7.50 to 15.0 s) | 25.0% (32) |
| [Supertake](/platforms/supertake) | Hosted portfolio builder | 0 of 23 | 0.0% (0.0 to 14.3%) | 0 of 7 | none | 77.8% (27) |
| [TrueNorth](/platforms/truenorth) | Trading research assistant | 0 of 14 | 0.0% (0.0 to 21.5%) | 0 of 7 | none | 25.0% (4) |
| [Virtuals](/platforms/virtuals) | CLI tool kit | 13 of 21 | 76.5% (52.7 to 90.4%) | 4 of 7 | 10.7 s (6.90 to 19.9 s) | 25.8% (31) |
| [Wayfinder](/platforms/wayfinder) | Hosted agent and chat | 23 of 23 | 100.0% (85.7 to 100%) | 7 of 7 | 22.9 s (19.6 to 28.2 s) | 96.8% (31) |

Sources: [edition-2026-11-16.json](https://agentictrading.xyz/data/edition-2026-11-16.json), [leaderboard-2026-11-16.csv](https://agentictrading.xyz/data/leaderboard-2026-11-16.csv), [methodology](https://agentictrading.xyz/methodology).

Completed trades counts every asked trade across all 7 capabilities (excluding blocked cells whose starting position could not be set up). Reliability is the share of asked trades that settled as asked inside only the capabilities where a platform completed at least one trade, so the reliability denominators differ from total asked trades for partial-coverage platforms: Bankr `n=15` (5 capabilities), Phantom MCP `n=18` (5), Virtuals `n=17` (4), Minara `n=11` (3), and Kraken MCP `n=9` (2).

Several intervals overlap because samples are small. Wayfinder (23 of 23) and Circuit (22 of 23) tied on coverage at 7 of 7 capabilities, and all 7 platforms that settled at least one trade have overlapping 95% reliability intervals. On execution speed, Circuit's 6.24 s median overlaps Phantom MCP (9.65 s) and Virtuals (10.7 s), while separating from Bankr (12.9 s), Kraken MCP (15.6 s), Wayfinder (22.9 s), and Minara (29.8 s). On market questions, Minara's 100.0% (17 of 17) overlaps Circuit (96.9% of 32), Wayfinder (96.8% of 31), Bankr (83.9% of 31), and Supertake (77.8% of 27).

Three additional registry entries (Coinbase in ChatGPT, Nansen, and OKX Agent Trade Kit) were held back until measured under fair conditions, and two (Catalyst and Robinhood MCP) have not yet been run ([agents.json](https://agentictrading.xyz/data/agents.json)).

## Cloud exchange trading bots (not yet in execution benchmark)

Cloud exchange bots connect to centralized exchange accounts through API keys without withdrawal permissions, or run natively inside an exchange. They excel at deterministic grid, DCA, arbitrage, and TradingView webhook execution rather than open-ended natural-language DeFi actions.

| Platform | Custody model | Core strategy types | Backtesting and paper mode | Pricing basis |
| --- | --- | --- | --- | --- |
| [3Commas](/platforms/3commas) | User exchange account via API key | DCA, grid, signal bots, TradingView webhooks, QuantPilot AI strategy builder | Historical backtesting on 1-minute candles and paper trading | Tiered monthly subscription |
| [Bitsgap](/platforms/bitsgap) | User exchange account via API key | Grid, DCA, combo futures bots, smart order terminal | Historical backtesting and demo mode | Tiered monthly subscription |
| [Coinrule](/platforms/coinrule) | User exchange account via API key | If-this-then-that visual rule builder across spot and futures exchanges | Historical backtesting and demo exchange | Free starter tier plus paid monthly plans |
| [Cryptohopper](/platforms/cryptohopper) | User exchange account via API key | Strategy designer, technical indicators, copy-trading marketplace, arbitrage | Strategy backtester and paper trading | Tiered monthly subscription |
| [Gainium](/platforms/gainium) | User exchange account via API key | Grid, DCA, combo bots, multi-pair technical indicators | Historical backtester and paper trading | Free tier plus paid monthly subscriptions |
| [Pionex](/platforms/pionex) | Built-in exchange custody | 16 built-in bots including grid, rebalancing, martingale, and spot-futures arbitrage | Live exchange fees with built-in parameter presets | Exchange trading fees (no bot subscription) |
| [WunderTrading](/platforms/wundertrading) | User exchange account via API key | TradingView signal execution, DCA, grid, spread, and copy trading | Paper trading and TradingView strategy alerts | Free tier plus paid monthly subscriptions |

Sources: [3Commas](https://3commas.io/), [Bitsgap](https://bitsgap.com/), [Coinrule](https://coinrule.com/), [Cryptohopper](https://www.cryptohopper.com/), [Gainium](https://gainium.io/), [Pionex](https://www.pionex.com/), [WunderTrading](https://wundertrading.com/).

## Open-source self-hosted frameworks (not yet in execution benchmark)

Open-source frameworks give developers full source control, local key custody, and custom data pipelines, at the cost of operating infrastructure and maintaining connectors.

| Framework | Primary language | Core focus | Testing environment | Licence and cost |
| --- | --- | --- | --- | --- |
| [ElizaOS](/platforms/elizaos) | TypeScript | Multi-agent framework with community plugins for wallets, social feeds, and onchain actions | Local agent runtime and plugin test harnesses | Open source; user pays RPC and model API costs |
| [Freqtrade](/platforms/freqtrade) | Python | Crypto algorithmic trading bot with FreqAI machine-learning pipeline and Telegram control | Vectorized backtesting, hyperopt, and dry-run paper mode | Open source (GPL-3.0); free software |
| [Hummingbot](/platforms/hummingbot) | Python | Market making, cross-exchange arbitrage, and V2 strategy controllers plus Condor AI harness | Paper trading connectors and strategy backtesting | Open source (Apache-2.0); free software |
| [Jesse](/platforms/jesse) | Python | Research-first crypto strategy framework for spot and perpetual futures | Multi-timeframe backtesting, Monte Carlo, and live paper mode | Open-source core with paid live-trade plugin |
| [NautilusTrader](/platforms/nautilustrader) | Rust and Python | High-performance event-driven backtesting and live trading engine for crypto and traditional venues | Deterministic historical replay and sandbox adapters | Open source (LGPL-3.0); free software |
| [OctoBot](/platforms/octobot) | Python | Modular self-hosted and cloud crypto bots with DCA, grid, and AI strategy profiles | Historical backtesting and simulated trading mode | Open source (GPL-3.0) with optional cloud hosting |

Sources: [ElizaOS](https://github.com/elizaOS/eliza), [Freqtrade](https://github.com/freqtrade/freqtrade), [Hummingbot](https://github.com/hummingbot/hummingbot), [Jesse](https://github.com/jesse-ai/jesse), [NautilusTrader](https://github.com/nautechsystems/nautilus_trader), [OctoBot](https://github.com/Drakkar-Software/OctoBot).

## Smart-account automation and MCP tool kits

Smart-account protocols enforce limits onchain at the contract layer, whereas MCP tool kits expose exchange or wallet actions to external models through the [Model Context Protocol](https://modelcontextprotocol.io/introduction).

| Platform | Category | Signing and permission boundary | Target venues |
| --- | --- | --- | --- |
| [Almanak](/platforms/almanak) | Smart-account agent | User Safe enforced by Zodiac Roles; Python strategy runs in a sandbox | EVM DeFi protocols |
| [Coinbase MCP](/platforms/coinbase-mcp) | Exchange MCP kit | OAuth or API grant with server-enforced per-order and 24-hour limits | Coinbase spot and portfolio |
| [DeFi Saver](/platforms/defi-saver) | Smart-account automation | Non-custodial smart wallet with onchain automation recipes and leverage protection | Aave, Compound, Spark, Liquity, Morpho, Curve |
| [Giza](/platforms/giza) | Smart-account agent | ZeroDev session keys restricted onchain to approved contracts, functions, and amounts | EVM DeFi lending and yield protocols |
| [Kraken MCP](/platforms/kraken-mcp) | Exchange MCP kit | CLI/MCP server with elicitation approvals on dangerous calls; paper mode needs no key | Kraken spot and futures |
| [OKX Agent Trade Kit](/platforms/okx-agent-trade-kit) | Exchange MCP kit | MCP server requiring a verified OKX account for live order execution | OKX exchange |
| [Phantom MCP](/platforms/phantom-mcp) | Wallet MCP kit | Dedicated agent wallet signed in KMS after policy checks | Solana, EVM chains, Hyperliquid perps |
| [Robinhood MCP](/platforms/robinhood-mcp) | Brokerage MCP kit | Dedicated agentic account; external MCP trade approvals off by default | Robinhood equities, options, crypto |
| [Virtuals acp-cli](/platforms/virtuals) | Agent CLI kit | EVM and Solana agent wallet signed by an owner-approved key | EVM swaps, Solana, Hyperliquid perps |

Sources: [Almanak](https://almanak.co/), [Coinbase MCP](https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp), [DeFi Saver](https://docs.defisaver.com/), [Giza](https://docs.gizatech.xyz/developers/architecture/smart-accounts), [Kraken MCP](https://docs.kraken.com/home/mcp), [OKX Agent Trade Kit](https://www.okx.com/agent-tradekit), [Phantom MCP](https://docs.phantom.com/phantom-mcp-server), [Robinhood](https://robinhood.com/us/en/support/articles/trading-with-your-agent), [Virtuals acp-cli](https://github.com/Virtual-Protocol/acp-cli).

## Choosing by requirement

1. For deterministic exchange grid, DCA, or TradingView webhook execution with no custom code, compare cloud exchange bots (3Commas, Bitsgap, Coinrule, Cryptohopper, Gainium, Pionex, WunderTrading) by supported exchanges and subscription cost.
2. For full code ownership, local private keys, and custom quantitative backtesting, use an open-source framework (Freqtrade, Hummingbot, Jesse, NautilusTrader, OctoBot).
3. For contract-enforced DeFi guardrails where permissions live onchain rather than on a vendor server, evaluate smart-account protocols (Almanak, DeFi Saver, Giza).
4. For connecting your own Claude, ChatGPT, or custom agent workflow to an existing venue, compare MCP and CLI tool kits (Coinbase MCP, Kraken MCP, OKX Agent Trade Kit, Phantom MCP, Robinhood MCP, Virtuals acp-cli).
5. For multi-chain natural-language execution across DEX swaps, perpetuals, lending, and prediction markets, inspect the empirical reliability, coverage, latency, and approval records in the [16 November 2026 edition](/articles/agentic-trading-benchmark-2026-11-16) and the [risk comparison](/articles/agentic-trading-risks).
