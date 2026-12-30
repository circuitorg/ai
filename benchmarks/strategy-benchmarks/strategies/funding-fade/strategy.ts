import type { StrategyParams } from "../../runner/types";

export const STRATEGY_SPEC: StrategyParams = {
  slug: "funding-fade",
  name: "Crowded Funding Carry (Hyperliquid)",
  venue: "Hyperliquid",
  markets: ["XMR", "kPEPE"],
  deposit_usd: 1000,
  rebalance_cadence: "Every 2 hours (1,140 runs over 95 days)",
  risk_controls: {
    leverage: 1,
    max_positions: 5,
    failed_runs: 0,
    refused_runs: 0,
  },
  settings: {
    maker_fee_bps: 1.5,
    taker_fee_bps: 4.5,
    crossing_slippage_bps: 1.0,
    default_leverage: 20,
  },
};

export function fundingFadeSide(hourlyFundingRate: number, thresholdBps: number): -1 | 0 | 1 {
  const rateBps = hourlyFundingRate * 10_000;
  if (rateBps >= thresholdBps) return -1;
  if (rateBps <= -thresholdBps) return 1;
  return 0;
}
