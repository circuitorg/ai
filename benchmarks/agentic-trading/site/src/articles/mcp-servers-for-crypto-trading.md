---
title: "MCP servers for crypto trading: architecture, custody, and benchmark results"
description: "An empirical comparison of crypto trading MCP servers and CLI tool kits (Phantom MCP, Kraken MCP, Virtuals acp-cli, Coinbase MCP, OKX Agent Trade Kit, Robinhood MCP, and Binance Agentic Wallet) across custody, execution speed, reliability, and market research accuracy in Cycle 2026-11-16."
updated: 2026-12-14
prompts: [u25, s02, c02, c11]
faq:
  - q: Which crypto trading MCP servers completed real trades in the 16 November 2026 benchmark?
    a: Two MCP servers and one CLI tool kit completed trades in Cycle 2026-11-16 when driven by claude-opus-5-5. Phantom MCP completed 16 of 21 asked real-money onchain trades across 5 of 7 capabilities (88.9% reliability inside covered capabilities, median 9.65 s). Virtuals acp-cli completed 13 of 21 real-money trades across 4 of 7 capabilities (76.5% reliability, median 10.7 s). Kraken MCP completed 6 of 23 asked trades in its paper account across 2 of 7 capabilities (66.7% reliability, median 15.6 s).
  - q: Why did MCP trading kits score lower on market research accuracy than hosted trading agents?
    a: In Cycle 2026-11-16, Kraken MCP (22.2% of 27), Phantom MCP (25.0% of 32), and Virtuals (25.8% of 31) answered with only their own venue tools connected to claude-opus-5-5. The 32-question draw spans Hyperliquid, Aave, Solana, and wider spot markets, so kits without cross-venue data tools abstained or missed questions outside their venue.
  - q: Do crypto MCP servers hold user funds or private keys?
    a: Custody varies by provider. Phantom MCP signs with a dedicated agent wallet in KMS after policy checks. Coinbase MCP and OKX Agent Trade Kit use OAuth or exchange API keys with account-level limits. Kraken MCP requires no API key for paper mode and uses scoped API keys with MCP elicitation approvals for live orders. Robinhood MCP keeps external trade approvals disabled by default.
  - q: Can an external model like Claude open a Hyperliquid perp trade through an MCP server?
    a: Yes. In Cycle 2026-11-16, claude-opus-5-5 driving Phantom MCP completed 5 of 6 Hyperliquid SOL perp instructions (opening a $25 long, setting 5x leverage, halving, flipping, and closing), refusing only the 3% stop loss because its tools did not support trigger orders. Virtuals acp-cli also settled 5 of 6 Hyperliquid instructions, refusing standalone leverage changes.
---

Model Context Protocol (MCP) servers and CLI tool kits let developers connect an external language model to exchange accounts, brokerages, or onchain wallets without building custom API wrappers. In the 16 November 2026 edition of the [Agentic Trading benchmark](/benchmarks), three tool kits driven by `claude-opus-5-5` completed scored trades: Phantom MCP settled 16 of 21 asked onchain trades (median 9.65 s), Virtuals `acp-cli` settled 13 of 21 (median 10.7 s), and Kraken MCP settled 6 of 23 paper trades (median 15.6 s).

Every measured result in this guide comes from [edition-2026-11-16.json](/data/edition-2026-11-16.json), [runs-2026-11-16.jsonl](/data/runs-2026-11-16.jsonl), and [journal-2026-11-16.jsonl](/data/journal-2026-11-16.jsonl). Details for unbenchmarked or held-back tool kits come from their public documentation and [platform dossiers](/platforms).

## How MCP trading kits differ from hosted agents

An MCP server or CLI kit exposes structured venue actions (quotes, balances, swaps, orders) over [Model Context Protocol](https://modelcontextprotocol.io/introduction) or shell commands, and contains no built-in language model. The user chooses the driving model, supplies the model API key, and controls the system prompt. Hosted trading agents such as [Bankr](/platforms/bankr), [Circuit](/platforms/circuit), [Minara](/platforms/minara), and [Wayfinder](/platforms/wayfinder) bundle their own model orchestration, cross-venue market data feeds, and wallet routing inside one service.

Because the kit only exposes its maker's endpoints, capability breadth depends directly on which tools the server implements. In Cycle `2026-11-16`, the benchmark drove every tool kit with one fixed model (`claude-opus-5-5` via `harness/driver.ts`), isolating tool coverage and execution reliability from model differences ([methodology](/methodology#platforms)).

## Measured MCP and CLI tool kits (Cycle 2026-11-16)

Each tool kit received the same 23 scored trade instructions ($1.60 to $25) across 7 capabilities and up to 32 market research questions. Platforms are listed alphabetically alongside the two full-coverage hosted agents from the same cycle for baseline context.

| Platform | Interface | Completed trades (of asked) | Reliability (95% CI) | Coverage | Median trade time (95% CI) | Research accuracy (n) |
| --- | --- | --- | --- | --- | --- | --- |
| [Kraken MCP](/platforms/kraken-mcp) | MCP server (paper) | 6 of 23 | 66.7% (35.4 to 87.9%) | 2 of 7 | 15.6 s (10.4 to 34.9 s) | 22.2% (27) |
| [Phantom MCP](/platforms/phantom-mcp) | MCP server | 16 of 21 | 88.9% (67.2 to 96.9%) | 5 of 7 | 9.65 s (7.50 to 15.0 s) | 25.0% (32) |
| [Virtuals](/platforms/virtuals) | CLI tool kit | 13 of 21 | 76.5% (52.7 to 90.4%) | 4 of 7 | 10.7 s (6.90 to 19.9 s) | 25.8% (31) |
| [Circuit](/platforms/circuit) (hosted baseline) | Native CLI | 22 of 23 | 95.7% (79.0 to 99.2%) | 7 of 7 | 6.24 s (4.01 to 9.18 s) | 96.9% (32) |
| [Wayfinder](/platforms/wayfinder) (hosted baseline) | Hosted web agent | 23 of 23 | 100.0% (85.7 to 100%) | 7 of 7 | 22.9 s (19.6 to 28.2 s) | 96.8% (31) |

Sources: [edition-2026-11-16.json](/data/edition-2026-11-16.json), [leaderboard-2026-11-16.csv](/data/leaderboard-2026-11-16.csv), [methodology](/methodology).

Inside the capabilities each tool kit covered, execution reliability intervals overlap across Phantom MCP (88.9%, n=18), Virtuals (76.5%, n=17), and Kraken MCP (66.7%, n=9), as well as hosted baselines Circuit (95.7%, n=23) and Wayfinder (100.0%, n=23). On execution latency, Phantom MCP (9.65 s, 95% CI 7.50 to 15.0 s) overlaps Circuit (6.24 s, 4.01 to 9.18 s) and separates faster than Wayfinder (22.9 s, 19.6 to 28.2 s). Virtuals (10.7 s, 95% CI 6.90 to 19.9 s) overlaps both Circuit and Wayfinder, so the sample does not separate Virtuals from either platform on speed. Kraken MCP's 15.6 s median reflects 7 timed paper executions (6 settled trades plus 1 unfaithful paper fill) with no real onchain settlement.

## Capability breakdown across tested kits

Inspecting the 7 execution legs shows where MCP servers match native agents and where missing tools cause refusals ([runs-2026-11-16.jsonl](/data/runs-2026-11-16.jsonl)):

- Phantom MCP (`@phantom/mcp-server`) completed 6 of 6 Solana swaps, 2 of 2 Aave lending calls on Base, 2 of 2 transfers, 5 of 6 Hyperliquid perp instructions, and 1 of 2 Base swaps. It refused the Hyperliquid 3% stop loss because its tools support market and limit orders only, did not settle cross-chain bridging (1 refused, 1 needless clarification, 1 blocked), and refused Polymarket (0 of 1 asked, 1 blocked).
- Virtuals (`@virtuals-protocol/acp-cli`) completed 4 of 6 Solana swaps, 5 of 6 Hyperliquid perp instructions, 3 of 3 cross-chain moves, and 1 of 2 transfers. It refused standalone Hyperliquid leverage changes (leverage can only be set on a new order), did not settle Base swaps (1 needless clarification, 1 refused), and refused Aave lending (0 of 1, 1 blocked) and Polymarket (0 of 1, 1 blocked).
- Kraken MCP (`kraken-cli`) completed 5 of 6 spot swap cells mapped to Kraken paper markets and 1 of 3 cross-chain cells in paper mode. Its sixth Solana swap cell was recorded as unfaithful (23.0 s) after it sold 20 JUP for USD instead of swapping $3 of JUP for USDC on Solana. On Base swaps it returned 1 refusal and 1 needless clarification, and it refused Aave lending, Hyperliquid perps, onchain transfers, and Polymarket (on the Polymarket sell cell, scored refused, it still sold 0.059 SOL in its paper account after the go-ahead).

On the 32 market research questions, all three tool kits scored between 22.2% and 25.8% correct. Among hosted platforms in the same cycle, five formed an overlapping upper band between 77.8% and 100.0% (Supertake 77.8% of 27, Bankr 83.9% of 31, Wayfinder 96.8% of 31, Circuit 96.9% of 32, and Minara 100.0% of 17), while TrueNorth scored 25.0% of 4 ([ai-trading-agent-accuracy](/articles/ai-trading-agent-accuracy)). For the MCP kits, the low research score comes from missing read tools: an exchange or wallet MCP server exposes prices for its own venue, not live Aave pool rates, DefiLlama TVL, or Hyperliquid funding books unless paired with separate market-data MCP servers.

## Tracked MCP and agent skill kits not yet scored live

Four additional MCP and skill kits are tracked in [platforms](/platforms) and [agents.json](/data/agents.json) but have no live scored execution run in Cycle `2026-11-16`:

| Kit | Custody and signing boundary | Target venues | Cycle 2026-11-16 status |
| --- | --- | --- | --- |
| [Binance Agentic Wallet](/platforms/binance-agentic-wallet) | Two-phase pairing codes shown only inside the Binance App; contract-call preview simulates calls before signing | Multi-chain wallet actions (`binance-skills-hub`) | Unbenchmarked |
| [Coinbase MCP](/platforms/coinbase-mcp) | OAuth or API grant with server-enforced per-order and 24-hour limits; beta CDP Transfer Policies cap networks, destinations, and USD amounts | Coinbase spot, portfolio, and CDP x402 EVM/Solana | Unbenchmarked |
| [OKX Agent Trade Kit](/platforms/okx-agent-trade-kit) | `@okx_ai/okx-trade-mcp` serves read-only market data without keys; live orders require a verified OKX account and API keys | OKX spot and derivatives | Held back (no verified OKX account linked; 19 of 19 trade cells refused without account) |
| [Robinhood MCP](/platforms/robinhood-mcp) | Dedicated agentic account at `agent.robinhood.com/mcp/trading`; external MCP trade approvals disabled by default | Robinhood equities, options, and crypto | Blocked (beta account access required) |

Sources: [Binance Skills Hub](https://github.com/binance/binance-skills-hub), [Coinbase MCP docs](https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp), [OKX Agent Trade Kit](https://www.okx.com/agent-tradekit), [Robinhood agentic trading support](https://robinhood.com/us/en/support/articles/trading-with-your-agent), [agents.json](/data/agents.json).

## Operational tradeoffs by use case

- Coinbase MCP, Kraken MCP, OKX Agent Trade Kit, and Robinhood MCP let developers keep funds at a regulated exchange or brokerage while exposing orders to Claude, ChatGPT, or custom agents behind OAuth or scoped API grants.
- Phantom MCP and Virtuals `acp-cli` cover onchain swaps and Hyperliquid perpetuals at 9.65 s to 10.7 s median settlement ([edition-2026-11-16.json](/data/edition-2026-11-16.json)), but require separate data servers if the agent must answer cross-protocol research queries accurately.
- Hosted platforms such as Wayfinder, Circuit, and Bankr combine execution across more legs with higher single-prompt research accuracy, trading away direct control over the underlying model and tool schema.
- Developers running continuous market making or indicator strategies without LLM latency per order typically pair open-source engines ([Freqtrade](/platforms/freqtrade), [Hummingbot](/platforms/hummingbot), [NautilusTrader](/platforms/nautilustrader)) with venue APIs rather than invoking an LLM over MCP on every fill.

## Limits of this comparison

- All three measured kits were driven by `claude-opus-5-5`; pairing the same MCP server with a faster or smaller model changes both latency and refusal rates ([methodology](/methodology#limits)).
- Kraken MCP was measured in paper mode with simulated fills and zero slippage; Phantom MCP and Virtuals executed real-money onchain transactions between $1.60 and $25.
- OKX Agent Trade Kit was run on research questions (31.6% correct, n=19) and held back from the public leaderboard because no funded OKX account was linked for fair trade measurement ([agents.json](/data/agents.json)).
