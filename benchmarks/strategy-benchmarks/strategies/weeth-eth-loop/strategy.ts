import type { StrategyParams } from "../../runner/types";

export const STRATEGY_SPEC: StrategyParams = {
  slug: "weeth-eth-loop",
  name: "weETH Looped Staking Yield (Morpho Blue Base)",
  venue: "Morpho Blue (Base)",
  markets: ["weETH collateral", "WETH borrow (Morpho Blue Base)"],
  deposit_usd: 1375,
  rebalance_cadence: "Daily carry-guard and LTV monitoring (365 steps)",
  risk_controls: {
    target_leverage_x: 10,
    target_ltv_pct: 90.0,
    lltv_liquidation_pct: 94.5,
    unloop_on_negative_carry_spread: true,
    days_unlooped_to_1x: 28,
  },
  settings: {
    initial_deposit_eth: 1.0,
    swap_spread_bps_modeled: 5.0,
    observed_swap_spread_bps: 2.5,
    lending_venues_shared_paper_engine: 6,
  },
};

export function netLoopApyPct(
  stakingApyPct: number,
  borrowApyPct: number,
  leverageX: number,
): number {
  const gross = stakingApyPct * leverageX;
  const borrow = borrowApyPct * Math.max(0, leverageX - 1);
  return gross - borrow;
}
