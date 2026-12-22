import type { StrategyParams } from "../../runner/types";

export const STRATEGY_SPEC: StrategyParams = {
  slug: "macro-trend",
  name: "Stocks, Metals & Oil Trend (Hyperliquid RWA)",
  venue: "Hyperliquid",
  markets: ["xyz:SP500", "xyz:XYZ100", "xyz:GOLD", "xyz:SILVER", "xyz:CL"],
  deposit_usd: 1000,
  rebalance_cadence: "Daily rebalance (44 runs over 43 days)",
  risk_controls: {
    gross_leverage_cap: 2.5,
    per_asset_vol_target_pct: 10,
    failed_runs: 0,
    refused_runs: 0,
  },
  settings: {
    lookback_months: 12,
    maker_fee_bps: 1.5,
    taker_fee_bps: 4.5,
    crossing_slippage_bps: 1.0,
  },
};

export function volScaledWeight(
  trendSign: -1 | 0 | 1,
  annualizedVolPct: number,
  targetVolPct = 10,
  maxWeight = 0.5,
): number {
  if (trendSign === 0 || annualizedVolPct <= 0) return 0;
  return trendSign * Math.min(maxWeight, targetVolPct / annualizedVolPct);
}
