import type { StrategyParams } from "../../runner/types";

export const STRATEGY_SPEC: StrategyParams = {
  slug: "lighter-btc-convex-trend",
  name: "Bitcoin Convex Trend (Lighter)",
  venue: "Lighter",
  markets: ["BTC-PERP"],
  deposit_usd: 1000,
  rebalance_cadence: "Daily 01:45 UTC (hourly guard checks)",
  risk_controls: {
    max_leverage: 2.0,
    drawdown_halt_pct: 25.0,
    exchange_stop_loss: true,
    funding_gate_min_rows: 20,
    rebalance_deadband_enabled: true,
  },
  settings: {
    fast_ema_hours: 48,
    slow_ema_hours: 480,
    maker_fee_bps: 0,
    taker_fee_bps: 0,
    modeled_slippage_bps: 1,
  },
};

export function targetLeverage(
  fastEma: number,
  slowEma: number,
  realizedVol: number,
  fundingGateOpen: boolean,
): number {
  if (!fundingGateOpen || realizedVol <= 0 || slowEma <= 0) return 0;
  const trendRatio = (fastEma - slowEma) / slowEma;
  const raw = Math.sign(trendRatio) * Math.min(2.0, (Math.abs(trendRatio) * 12) / realizedVol);
  return Math.max(-2.0, Math.min(2.0, raw));
}
