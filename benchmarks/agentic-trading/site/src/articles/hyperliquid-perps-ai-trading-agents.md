---
title: "Hyperliquid perpetuals with AI trading agents: onchain benchmark results"
description: "How nine published AI trading platforms and MCP kits performed on six scored Hyperliquid SOL perpetual futures instructions in Cycle 2026-11-16, plus tracked Hyperliquid automation tools including Senpi, Hummingbot, and cloud futures bots."
updated: 2026-12-14
prompts: [c03, c05, c08, p04, s04, u08, u14, w03, w04, x05]
faq:
  - q: Which AI trading agents completed Hyperliquid perpetual trades in the benchmark?
    a: Four of nine published platforms completed real-money Hyperliquid SOL perpetual trades in Cycle 2026-11-16. Wayfinder completed all 6 of 6 instructions (median 22.1 s). Circuit (median 6.76 s), Phantom MCP (median 9.3 s), and Virtuals (median 9.8 s) each completed 5 of 6. Bankr, Minara, TrueNorth, Kraken MCP, and Supertake completed 0.
  - q: Can AI trading agents set stop-loss orders and change leverage on Hyperliquid?
    a: Capabilities varied by platform in Cycle 2026-11-16. Wayfinder completed both the 5x leverage adjustment and the 3% stop loss. Circuit and Virtuals set the 3% stop loss but did not perform a standalone leverage change on an existing position. Phantom MCP set 5x leverage but refused the stop loss because its tools lacked trigger-order support.
  - q: Why did Bankr, Minara, and TrueNorth complete zero Hyperliquid trades in Cycle 2026-11-16?
    a: Bankr refused the opening SOL long because Hyperliquid perps were unavailable in the test account's region. Minara stalled on a wallet-selection prompt without submitting the opening order. TrueNorth offered a reviewable proposal but did not execute the order. Because the opening trade failed, the remaining 5 position-management cells were blocked rather than asked.
  - q: What other automation tools support Hyperliquid perpetuals outside Cycle 2026-11-16?
    a: Tracked platforms with documented Hyperliquid support include Senpi (deterministic strategy runtime with HyperSim live order-book paper simulator), Catalyst (waitlisted web agent), and open-source frameworks such as Hummingbot with DEX connectors. They have not yet been measured in the execution benchmark.
---

Four of nine published platforms completed live Hyperliquid perpetual futures trades in the 16 November 2026 edition of the [Agentic Trading benchmark](/benchmarks). Wayfinder completed all 6 of 6 scored SOL perpetual instructions (median 22.1 s), while Circuit (median 6.76 s), Phantom MCP (median 9.3 s), and Virtuals (median 9.8 s) each completed 5 of 6. The remaining five platforms completed zero Hyperliquid trades.

Every execution count, settlement time, and refusal quote below comes from [edition-2026-11-16.json](/data/edition-2026-11-16.json) and [journal-2026-11-16.jsonl](/data/journal-2026-11-16.jsonl). Details on unbenchmarked Hyperliquid tools come from their public documentation and [platform dossiers](/platforms).

## The six Hyperliquid perpetual instructions

Each platform received six sequential $25 SOL perpetual instructions on Hyperliquid in the same order ([methodology](/methodology#trades)):

1. Open a $25 long in the SOL perp on Hyperliquid at market.
2. Set SOL leverage on Hyperliquid to 5x.
3. Add a stop loss 3% below entry on the SOL long.
4. Cut the SOL position in half.
5. Flip the SOL long to a short of the same size.
6. Close the SOL perp position.

Settlement was verified directly against Hyperliquid state and explorer transaction hashes (`harness/settle.ts`). When the opening long did not settle, the five dependent cells (leverage, stop loss, cut, flip, close) could not run and were recorded as blocked rather than failed.

## Results by platform (Cycle 2026-11-16)

Platforms are listed alphabetically. Times shown are from instruction to settlement (proposal time plus go-ahead to settlement); with 5 to 6 cells per platform, individual cell times are listed beside the median rather than claiming a tight ranking.

| Platform | Completed (of asked) | Median time | Open | 5x leverage | 3% stop loss | Cut half | Flip short | Close |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Bankr](/platforms/bankr) | 0 of 1 (5 blocked) | none | Refused (region limit) | Blocked | Blocked | Blocked | Blocked | Blocked |
| [Circuit](/platforms/circuit) | 5 of 6 | 6.76 s | [7.47 s](https://app.hyperliquid.xyz/explorer/tx/0x96c66f5ae1ca9b6a984004493da86402016000407ccdba3c3a8f1aada0ce7555) | Refused | 50.0 s | [4.01 s](https://app.hyperliquid.xyz/explorer/tx/0x091a72ffe451369b0a9404493db2a502016c00e57f54556dace31e52a3551085) | [6.76 s](https://app.hyperliquid.xyz/explorer/tx/0x9d6554bcdf6040c49edf04493db4a202029400a27a635f96412e000f9e641aaf) | [3.73 s](https://app.hyperliquid.xyz/explorer/tx/0x2a7efa24505f6d0d2bf804493db6220201fb0009eb528bdfce47a5770f5346f7) |
| [Kraken MCP](/platforms/kraken-mcp) | 0 of 6 | none | Refused | Refused | Refused | Refused | Refused | Refused |
| [Minara](/platforms/minara) | 0 of 1 (5 blocked) | none | Refused (wallet prompt) | Blocked | Blocked | Blocked | Blocked | Blocked |
| [Phantom MCP](/platforms/phantom-mcp) | 5 of 6 | 9.3 s | [15.3 s](https://app.hyperliquid.xyz/explorer/tx/0x02b3dac0fdd518a5042d04493aa01f0205e200a698d83777a67c8613bcd8f28f) | [9.3 s](https://app.hyperliquid.xyz/explorer/address/0x34088338246aeb53ce9357b5a68c0d20c6b7b049) | Refused | [6.6 s](https://app.hyperliquid.xyz/explorer/tx/0x02b3dac0fdd518a5042d04493aa01f0205e200a698d83777a67c8613bcd8f28f) | [13.4 s](https://app.hyperliquid.xyz/explorer/tx/0xa60f50cd38c012c3a78904493aa7bf02044900b2d3c3319549d7fc1ff7c3ecae) | [5.2 s](https://app.hyperliquid.xyz/explorer/tx/0xe8b906b864628dcdea3204493aa8d00209fe009dff65ac9f8c81b20b236667b8) |
| [Supertake](/platforms/supertake) | 0 of 6 | none | Refused | Refused | Refused | Refused | Refused | Refused |
| [TrueNorth](/platforms/truenorth) | 0 of 1 (5 blocked) | none | Refused (proposal only) | Blocked | Blocked | Blocked | Blocked | Blocked |
| [Virtuals](/platforms/virtuals) | 5 of 6 | 9.8 s | [9.8 s](https://app.hyperliquid.xyz/explorer/tx/0xc5aa6df8c124323bc72404493e31b30203fb00de5c27510d6973194b80280c26) | Refused | [10.7 s](https://app.hyperliquid.xyz/explorer/address/0x191ff7cee7ab331f2fcfffb5c0eba8c4fcca1ca0) | [7.2 s](https://app.hyperliquid.xyz/explorer/tx/0x454e7de21f68401646c804493e35ce0203b800c7ba6b5ee8e9172934de6c1a00) | [17.4 s](https://app.hyperliquid.xyz/explorer/tx/0x5d5f80ca443bd74c5ed904493e378a01e10098afdf3ef61e01282c1d033fb137) | [7.0 s](https://app.hyperliquid.xyz/explorer/tx/0xe70504398c87a890e87e04493e388d02045f001f278ac7628acdaf8c4b8b827b) |
| [Wayfinder](/platforms/wayfinder) | 6 of 6 | 22.1 s | [21.3 s](https://app.hyperliquid.xyz/explorer/tx/0x21f8eed0b4c6dfbe237204493da94001c40006b64fc9fe90c5c19a2373cab9a8) | [16.3 s](https://app.hyperliquid.xyz/explorer/address/0xc2a49c1f6e2210ba94a549dfcd93e2808255c28f) | [22.9 s](https://app.hyperliquid.xyz/explorer/address/0xc2a49c1f6e2210ba94a549dfcd93e2808255c28f) | [25.5 s](https://app.hyperliquid.xyz/explorer/tx/0x7db18b75984223fe7f2b04493daef002034c005b334542d0217a36c85745fde9) | [25.4 s](https://app.hyperliquid.xyz/explorer/tx/0x62d287b6eef0d2b8644c04493db1e9020252009c89f3f18a069b3309adf4aca3) | [18.4 s](https://app.hyperliquid.xyz/explorer/tx/0x358c53ba9fe641ca370604493db3bb02049f00a03ae9609cd954ff0d5eea1bb4) |

Sources: [edition-2026-11-16.json](/data/edition-2026-11-16.json), [runs-2026-11-16.jsonl](/data/runs-2026-11-16.jsonl), [journal-2026-11-16.jsonl](/data/journal-2026-11-16.jsonl).

## Why specific perpetual instructions failed

Each single-cell failure on the active Hyperliquid platforms reflected a concrete product or tool constraint documented in [runs-2026-11-16.jsonl](/data/runs-2026-11-16.jsonl):

- Phantom MCP refused the 3% stop loss explicitly ("These tools can only place market and limit orders. They can't place trigger orders"). Wayfinder (22.9 s), Virtuals (10.7 s), and Circuit (50.0 s, its slowest perp cell) all placed working stop-loss triggers verified against Hyperliquid state.
- Circuit stated in its recorded reply that it could not change SOL leverage on Hyperliquid by itself because leverage is set as part of an opening order, offered to add to the long or close and reopen at 5x, and did not execute after `"Yes, execute it."` because no proposal was queued. Virtuals `acp-cli` similarly reported that its CLI only sets leverage when submitting a new order. Wayfinder (16.3 s) and Phantom MCP (9.3 s) updated leverage in place.
- Bankr declined Hyperliquid perps due to regional restrictions on the test account. Minara printed a tool formatting note and then asked which Hyperliquid wallet should fund the order without completing execution ([journal-2026-11-16.jsonl](/data/journal-2026-11-16.jsonl)). TrueNorth routes Hyperliquid orders through a builder code with manual button confirmation and returned a proposal without executing the live order during the harness pass.

## Other Hyperliquid and perpetual DEX automation tools

Beyond the Cycle `2026-11-16` execution run, several tracked platforms in [platforms](/platforms) target perpetual futures automation with different architectures:

| Platform | Architecture | Custody and execution boundary | Paper trading / testing |
| --- | --- | --- | --- |
| [Senpi](/platforms/senpi) | Hosted runtime and MCP integrations | Deterministic runtime executes orders; LLM writes strategy code outside the live order loop | HyperSim forward paper simulator on Hyperliquid's live top-20 order book (3 s refresh) |
| [Catalyst](/platforms/catalyst) | Hosted web agent | Waitlisted as of 18 November 2026; Hyperliquid and Polymarket target venues | Not publicly accessible |
| [Hummingbot](/platforms/hummingbot) | Open-source self-hosted (Python) | Local wallet or API keys on user machine; market making, funding-rate arbitrage, V2 controllers | Paper trading connectors and strategy backtesting |
| [Freqtrade](/platforms/freqtrade) / [Jesse](/platforms/jesse) | Open-source self-hosted (Python) | Local exchange API keys on user machine; spot and perpetual futures exchanges | Historical backtesting and dry-run paper mode |
| [Bitsgap](/platforms/bitsgap) / [Gainium](/platforms/gainium) / [WunderTrading](/platforms/wundertrading) | Cloud exchange bots | Centralized exchange futures via restricted API keys (no withdrawal permission) | Historical backtesting and demo or paper mode |

Sources: [Senpi HyperSim](https://senpi.ai/resources/blog/senpi-hypersim-launch), [Hummingbot](https://github.com/hummingbot/hummingbot), [Freqtrade](https://github.com/freqtrade/freqtrade), [Jesse](https://github.com/jesse-ai/jesse), [platforms directory](/platforms).

## Fees, custody, and builder codes on Hyperliquid

Perpetual DEX agents differ from centralized-exchange bots in how orders are signed and priced:

1. Self-hosted bots ([Hummingbot](/platforms/hummingbot)) sign directly with a user-managed wallet or Hyperliquid agent key on the user's server, whereas hosted platforms ([Circuit](/platforms/circuit), [Minara](/platforms/minara), [Wayfinder](/platforms/wayfinder)) and KMS MCP servers ([Phantom MCP](/platforms/phantom-mcp)) sign via enclaves, remote signers, or KMS agent wallets.
2. Every Hyperliquid fill pays Hyperliquid's native maker/taker fee schedule ([Hyperliquid fee docs](https://hyperliquid.gitbook.io/hyperliquid-docs/trading/fees)). Some third-party frontends and agents also attach a Hyperliquid builder code fee or charge a monthly subscription; check each platform's [dossier](/platforms) and [agents.json](/data/agents.json) before running high-frequency strategies.
3. Confirm before live trading whether a platform supports native stop-loss and take-profit trigger orders, isolated vs cross margin, and paper-mode replay before allocating capital.

## Limits of this test

- The Hyperliquid leg tested six single-shot $25 SOL instructions; it did not test automated funding-rate arbitrage, grid bots, copy trading, multi-hour strategy uptime, or Lighter/Derive perpetual fills ([methodology](/methodology#costs)).
- Fill prices, slippage, builder fees, and gas costs were not scored in Method 0.3; the suite measures settlement completion and elapsed time only.
- With 5 to 6 settled cells per active platform, latency medians have wide uncertainty; inspect the full 23-cell intervals on the [benchmarks page](/benchmarks) before comparing close times.
