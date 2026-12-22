# Where Strategies Break: Honest Failure Postmortems

Every quantitative benchmark that hides losing regimes is marketing, not engineering. This file logs the concrete failures, accounting bugs, and structural limits uncovered during independent audits of Circuit strategies.

## 1. The 25% Drawdown Halt Latch Switches Multi-Asset Baskets Off Forever

- **Affected strategy:** `lighter-crypto-majors-convex-trend` (and multi-asset gold stand-in baskets)
- **Measured impact (2021-01-01 to 2026-12-09 Binance proxy, $1,000 start):**
  - Production code (with 25% latched halt): **+151.92%** (`16.82%` CAGR, `25.1%` max DD, **70.15% of all hours sitting in cash**).
  - Same signal without the permanent latch: **+945.50%** (`48.43%` CAGR, `28.71%` max DD, `3.72%` of hours in cash).
- **What happened:** The production runner latches halted when equity falls 25% from its session high-water mark, closes all positions, and stays flat until a human restarts the session. Because a 2x crypto trend basket normally sees 25% to 29% drawdowns over a multi-year cycle, the latch fired on **2022-12-15** after the FTX collapse (`-14.25%` in the FTX regime) and left the strategy flat for the next four years.
- **In fresh annual sessions:** The 25% halt fired in **2022** (`+16.7%` halted), **2024** (`+0.7%` halted), and **2025** (`-13.3%` halted).
- **Required fix:** Replace the permanent halt latch with a timed cooldown + volatility-gated re-entry rule, or reduce `SCALE_K` to `0.846` (which kept 6-year close drawdown at `23.4%` and returned `+569.7%`).

## 2. Missing Funding Archive Rows Overstated 348-Day Return by 19.37 Percentage Points

- **Affected strategy:** `lighter-crypto-majors-convex-trend` (348-day Lighter archive)
- **Measured impact:** Pre-audit return was published as **+105.49%**. Restoring the missing rows dropped it to **+86.12%**.
- **What happened:** The historical fetcher requested 960-hour funding chunks (`count_back=1000`), but the upstream endpoint returned only the newest 749 rows, dropping 211 hours per 40-day chunk (`1,898` missing hours total). The replay treated a day with fewer than 12 funding rows as "gate not applied", skipping the funding gate on **72 of 348 decision days**. Once complete funding was restored, the gate cut exposure on those days, reducing price PnL from `$1,068.55` to `$873.46`.
- **Takeaway:** Always assert row completeness per market and fail replays closed when funding history has gaps.

## 3. Native Simulator Funding Sign Inversion & Clock Skew

- **Funding sign bug:** Circuit's native simulator writes `summary.fundingUsd` as a cost (positive means paid, negative means received). Reading it as income inverted signs across the 39-day native multi-asset table (e.g., Crypto Majors reported `-$7.92` when it earned `+$7.92`; Cross-Asset reported `+$7.03` positive carry when it actually paid `-$7.03`).
- **Clock lookahead in backtest harness:** A timer due at `01:45 UTC` executed at the `02:00` bar step inside the native simulator, letting the replay read the `01:00` bar that a live `01:45` run cannot see. Correcting the BTC 595-day replay clock and seed reduced return from **+29.65%** to **+28.08%**.

## 4. Concentration (`p=2`) Was Not Shown to Beat Matched Equal Weight

- **What happened:** The original equal-weight baseline took one-third of the gross leverage (`0.156x` vs `0.467x`), making the concentrator look artificially superior.
- **Apples-to-apples result:** Against a gross-matched equal-weight allocator (`0.36x` vs `0.38x` over 6 years), the `p=2` concentrator won on Sharpe in only **7 of 20** three-coin baskets (`BTC+ETH+SOL` ranked 1st of 20) and **lost** on the 348-day Lighter window (**+86.12%** concentrator vs **+96.13%** gross-matched equal weight).

## 5. Losing Live-Native Regimes: `macro-trend` (-4.81%) and `pelosi-tracker` (-9.61%)

- **`macro-trend` (43d Hyperliquid RWA native replay, $1,000):** Returned **-4.81%** (`-$48.09`, `7.00%` max DD, Sharpe `-2.00`, `33.33%` win rate). Aggressive `20%` vol-target / `3.5x` cap sensitivity lost **-13.13%** (`19.21%` max DD). It beat equal-weight 5-market long (`-10.31%`), but still lost real money in a choppy macro tape.
- **`pelosi-tracker` (43d Hyperliquid strict point-in-time replay, $1,000):** Returned **-9.61%** (`-$96.11`, **23.99% max DD**, Sharpe `-0.50`). Experienced **4 isolated-margin liquidations** during the window, dragged down by `xyz:BE` (`-$70.54` realized) and `-$9.37` in combined fees (`$1.59`) and funding paid (`$7.78`).

## 6. Negative-Funding Inversions & Thin RWA Weekend Books

- **Carry inversions:** `weeth-dollar-neutral-carry` spent **8.97%** of the year scaled down to 50% size due to negative trailing ETH perp funding. `weeth-eth-loop` unlooped from 10x to 1x for **28 days** when Morpho Base WETH borrow rates exceeded weETH staking yield.
- **Small-notional cost drag:** Dropping `weeth-dollar-neutral-carry` from `$10,000` to the `$150` minimum cut annual return from `+4.95%` to `+4.26%` due to fixed bridge and gas costs; dropping `weeth-eth-loop` from `1.0 ETH` to `0.025 ETH` cut net APY from `4.99%` to `4.04%`.
- **RWA weekend illiquidity:** On Lighter RWA perps, zero-volume weekend candles caused the volume-participation term to clamp XAU to its floor on 47 of 50 Sundays, trading at the thinnest hour of the week (`$130k` median Sunday 01:00 bar quote volume vs `$2.52M` Monday). Sunday NVDA orders above `~$7,033` equity exceed 10% of bar quote volume.
