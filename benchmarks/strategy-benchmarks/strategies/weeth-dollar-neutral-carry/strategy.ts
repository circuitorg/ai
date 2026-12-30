import type { StrategyParams } from "../../runner/types";

export const STRATEGY_SPEC: StrategyParams = {
  slug: "weeth-dollar-neutral-carry",
  name: "weETH Dollar-Neutral Carry (Base + Lighter)",
  venue: "Base + Lighter",
  markets: ["weETH (Base spot)", "ETH-PERP (Lighter short)"],
  deposit_usd: 10000,
  rebalance_cadence: "Hourly carry, hedge-band, and margin-ratio checks",
  risk_controls: {
    spot_share: 0.75,
    hedge_band_pct: 1.0,
    margin_floor_ratio: 0.2,
    margin_stop_ratio: 0.1,
    negative_funding_lookback_hours: 168,
    scale_down_fraction_on_negative_carry: 0.5,
  },
  settings: {
    perp_venue_primary: "lighter",
    perp_venue_comparison: "hyperliquid",
    neg_exit_net_apy: 0.0,
    neg_reenter_net_apy: 0.015,
  },
};

export function shouldScaleDownCarry(
  trailingNetCarryApy: number,
  currentlyScaledDown: boolean,
  exitThreshold = 0.0,
  reenterThreshold = 0.015,
): boolean {
  if (!currentlyScaledDown) return trailingNetCarryApy <= exitThreshold;
  return trailingNetCarryApy < reenterThreshold;
}
