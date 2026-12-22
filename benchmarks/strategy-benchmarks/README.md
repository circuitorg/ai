# Circuit Strategy Benchmarks

Open-source, 1-command reproducible benchmarks for deterministic trading strategies on [Circuit](https://circuit.org). Every headline number decomposes gross price/yield return, funding/borrow carry, fees, slippage, and drawdown from committed raw JSONL files.

Zero API keys, zero accounts, and zero external npm packages are required to verify this repository.

## Verify in One Command (< 30 seconds)

```bash
git clone https://github.com/circuitorg/ai.git
cd ai/benchmarks/strategy-benchmarks
bun run verify
```

`bun run verify` checks every file against `MANIFEST.sha256`, recomputes every strategy return and peak-to-trough drawdown from `strategies/*/equity.jsonl`, verifies every PnL identity (`net = price/yield + funding/borrow - fees - slippage`), checks `live-tracks/reconcile.json`, and scans the repo for leaked paths or secrets.

To replay all strategies or one strategy directly:

```bash
bun run backtest --all
bun run backtest --strategy lighter-crypto-majors-convex-trend
bun run reconcile
```

## Where This Breaks

Start with the failures. Backtests hide real costs, clock bugs, and permanent stops unless you audit them directly:

| Failure Mode | Strategy / Window | Measured Impact | Root Cause & Status |
| --- | --- | --- | --- |
| **Permanent 25% drawdown halt latch** | `lighter-crypto-majors-convex-trend` (6y proxy, 2021 to 2026) | **+151.92%** halted on **2022-12-15** (70.15% of hours in cash) vs **+945.50%** without halt | Production runner latches flat forever at 25% peak-to-trough drawdown. Needs a cooldown + re-entry rule or lower `SCALE_K` sizing (`0.846` kept 6y max DD at `23.4%`). |
| **Missing funding archive hours overstated return** | `lighter-crypto-majors-convex-trend` (348d Lighter replay) | **+105.49%** pre-audit dropped to **+86.12%** after restoring 1,898 missing funding hours | Fetcher requested 960h windows against an API cap of 749 rows, skipping the funding gate on 72 of 348 decision days. Corrected numbers are committed here. |
| **Negative-return RWA whipsaw regime** | `macro-trend` (43d Hyperliquid native replay) | **-4.81%** net (`-$48.09`, 7.00% max DD, Sharpe `-2.00`) | Realized losses in `xyz:SP500` (`-$8.92`) and `xyz:XYZ100` (`-$5.91`) plus mark-to-market drawdown beat `+$0.88` net funding less fees. Kept in the flagship 6 intentionally. |
| **Isolated-margin liquidations & copy lag** | `pelosi-tracker` (43d Hyperliquid native replay, see `FAILURES.md`) | **-9.61%** net, **23.99%** max DD, **4 isolated-margin liquidations** | Public filing lag plus high-beta single-name concentration (`xyz:BE` `-$70.54`) plus `-$9.37` combined fee and funding drag. |
| **Negative-funding carry inversion** | `weeth-dollar-neutral-carry` & `weeth-eth-loop` (365d) | Carry scaled down **8.97%** of hours (carry); unlooped to 1x for **28 days** (Morpho loop) | When ETH perp funding flips negative or Morpho WETH borrow exceeds weETH staking yield, leverage must unwind immediately to avoid bleeding equity. |
| **Short-window chop whipsaw** | `lighter-btc-convex-trend` (7d native baseline, Dec 4 to Dec 11, 2026) | **-4.19%** net (`7.87%` max DD across 6 fills) | Trend signals lose money during tight range chop; 2025 full-year proxy return was also **-3.3%**. |
| **Native funding sign inversion bug** | Multi-asset native report (39d) | Printed `-$7.92` / `+$7.03` with reversed sign | Native `summary.fundingUsd` uses cost-positive sign (positive = paid). All files in this repo normalize to income-positive and document the conversion. |

See [FAILURES.md](./FAILURES.md) for the full failure postmortems, slippage stress sweeps, and RWA weekend liquidity traps.

## Flagship 6 Strategies (Track A Backtest + Track B Live Paper + Track C Pending)

Track A (deterministic historical replay) and Track B (live paper tracking via `circuitorg/monorepo#9421` and `#9433` plus continuous staging paper soak) are active today. **Track C (Live On-Chain Canary Wallets, proposed $600 to $1,000 budget across 4 to 6 isolated wallets) is explicitly pending owner approval (`$0` real funds deployed today).**

| Strategy | Venue | Window | Net Return | Max DD | Baseline (Same Window) | PnL Decomposition (USD) | Track B (Live Paper) | Track C (On-Chain) |
| --- | --- | ---: | ---: | ---: | --- | --- | --- | --- |
| [lighter-btc-convex-trend](./strategies/lighter-btc-convex-trend/) | Lighter | 595d | **+29.65%** *(+28.08% audit clock)* | 14.07% | BTC Hold: -46.31% (67.24% DD) | +$302.77 price, -$1.76 funding, $0.00 fee, -$4.48 slip = **+$296.54** | Running 10d staging soak (since 2026-12-11) | Pending owner approval |
| [lighter-crypto-majors-convex-trend](./strategies/lighter-crypto-majors-convex-trend/) | Lighter | 348d | **+86.12%** *(gap-filled)* | 13.60% | BTC Hold: -42.60% (52.33% DD) | +$873.46 price, +$3.24 funding, $0.00 fee, -$15.54 slip = **+$861.17** | Running 10d staging soak (since 2026-12-11) | Pending owner approval |
| [funding-fade](./strategies/funding-fade/) | Hyperliquid | 95d | **+6.99%** | 2.50% | USDC Cash: +1.04% (0.00% DD) | +$64.97 price, +$5.83 funding, -$0.91 fee = **+$69.89** | Paper-capable catalog agent (`#9421`) | Pending owner approval |
| [weeth-dollar-neutral-carry](./strategies/weeth-dollar-neutral-carry/) | Base + Lighter | 365d | **+4.95%** *(+5.56% on HL)* | 0.10% | Spot weETH: -52.32% (61.14% DD) | +$168.90 staking/dir, +$378.88 funding, -$25.81 swap, -$26.75 slip/bridge/gas = **+$495.22** | Paper-capable catalog agent (`#9421`) | Pending owner approval |
| [weeth-eth-loop](./strategies/weeth-eth-loop/) | Morpho Blue (Base) | 365d | **+4.99%** *(ETH terms)* | 0.93% | 1x weETH: +2.41% (0.00% DD) | +$312.81 staking, -$224.65 borrow, -$19.57 swap/gas = **+$68.59** | **+8.11% net APR** verified replay (`#9421`/`#9433`) | Pending owner approval |
| [macro-trend](./strategies/macro-trend/) | Hyperliquid | 43d | **-4.81%** | 7.00% | 5-Market EW: -10.31% (10.31% DD) | -$48.97 price, +$1.66 funding, -$0.78 fee = **-$48.09** | Paper-capable catalog agent (`#9421`) | Pending owner approval |

Notes on honesty and baselines:
- On `lighter-crypto-majors-convex-trend`, gross-matched equal weight (`BTC+ETH+SOL`) returned **+96.1%** over the same 348-day Lighter window (`13.7%` DD), beating the `p=2` concentrator. The trend signal drives the edge, not concentration.
- On 6-year Binance proxy data (`2021-01-01` to `2026-12-09`), `lighter-btc-convex-trend` returned **+159.57%** (`16.0%` max DD, never halted) vs BTC Buy & Hold **+73.90%** (`77.24%` max DD).

## Venue Execution & Lending Yield Truth

- **6-venue shared paper lending engine (`venues/lending-yield-truth.json`):** Covers Aave V3, Aave V4, Spark, Euler, Morpho Blue, and Kamino (`circuitorg/monorepo#9433`). Missing or stale staking/borrow rates suppress `estimatedYield` rather than silently reporting `0%` income.
- **Slippage & fee stress (`venues/execution-slippage.json`):** Over 6 years without the halt, raising one-way slippage from `0 bp` to `20 bp` reduces BTC Convex Trend from `+168%` to `+100%` and Crypto Majors from `+1,017%` to `+489%` (breakeven one-way cost: `67.4 bp` BTC, `72.7 bp` Majors). On the 595-day Lighter BTC archive, `0 bp` fees beat a `4.5 bp` taker fee counterfactual by `+2.51` percentage points (`$19.95` saved per `$1,000`).

## Competitor & Framework Matrix

See [COMPARE.md](./COMPARE.md) for the apples-to-apples comparison across Circuit, Hummingbot, Freqtrade, NautilusTrader, 3Commas, and Bankr, including where Hummingbot and NautilusTrader win (colocated C++/Python ultra-low-latency market making).

## Repository Layout

- `runner/`: Zero-dependency TypeScript verifier (`verify.ts`), deterministic curve replayer (`backtest.ts`), multi-track reconciler (`reconcile.ts`), and SHA-256 manifest builder (`manifest.ts`).
- `strategies/<slug>/`: Strategy spec (`strategy.ts`), pinned parameters (`params.json`), raw equity curve (`equity.jsonl`), and decomposed metrics (`backtest-metrics.json`).
- `baselines/benchmarks.jsonl`: Mandatory buy-and-hold and cash baselines over identical windows.
- `live-tracks/`: Live paper snapshots (`paper-snapshots.jsonl`), Track C canary wallet registry (`wallets.json`, currently pending approval), and computed summary (`reconcile.json`).
- `venues/`: Lending accounting coverage and slippage/fee sensitivity tables.
- `MANIFEST.sha256`: Sorted SHA-256 checksums covering every artifact in the repository.

## Contributing a Strategy or Adapter

Open a PR adding a new folder under `strategies/<slug>/` with raw `equity.jsonl`, `params.json`, `backtest-metrics.json`, and at least one honest failure mode documented in `FAILURES.md`. Run `bun run manifest && bun run verify` before opening your PR; CI enforces deterministic recomputation and zero leaked paths or secrets.

## License & Disclosure

Code is Apache-2.0. Datasets and benchmark artifacts are CC-BY-4.0. Maintained by Selv Labs, Inc. ([circuit.org](https://circuit.org)). There is no subscription and using Circuit is free.
