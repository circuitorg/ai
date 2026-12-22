import type { StrategyParams } from "../../runner/types";

export const STRATEGY_SPEC: StrategyParams = {
  slug: "lighter-crypto-majors-convex-trend",
  name: "Crypto Majors Convex Trend (BTC+ETH+SOL)",
  venue: "Lighter",
  markets: ["BTC-PERP", "ETH-PERP", "SOL-PERP"],
  deposit_usd: 1000,
  rebalance_cadence: "Daily 01:45 UTC (hourly halt checks)",
  risk_controls: {
    max_gross_leverage: 2.0,
    single_asset_cap: 1.5,
    drawdown_halt_pct: 25.0,
    drawdown_halt_latched: true,
    funding_gate_min_rows: 12,
  },
  settings: {
    fast_ema_hours: 48,
    slow_ema_hours: 480,
    concentration_power: 2,
    maker_fee_bps: 0,
    taker_fee_bps: 0,
    modeled_slippage_bps: 2,
  },
};

export function applyDrawdownLatch(
  equityUsd: number,
  peakEquityUsd: number,
  alreadyHalted: boolean,
  haltThresholdPct = 25.0,
): boolean {
  if (alreadyHalted) return true;
  if (peakEquityUsd <= 0) return false;
  const ddPct = ((peakEquityUsd - equityUsd) / peakEquityUsd) * 100;
  return ddPct >= haltThresholdPct;
}
