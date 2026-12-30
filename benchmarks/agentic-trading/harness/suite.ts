// The trade suite, as data: what a trader asks of a platform, grouped into capabilities. Every
// platform gets the same cells in the same order.
//
// A cell is one instruction and the check that shows it happened. Cells do not lean on each other:
// a capability starts from balances the harness itself puts in place (harness/treasury.ts), and a
// cell that needs something only the platform can create (a position to manage, a token to sell)
// names what it needs and the instruction that creates it. When that is missing the runner gives
// the setup instruction first, unscored; if it still is not there the cell is blocked, which is
// neither a pass nor a fail.
import type { Network } from "./chain";
import type { Reading, Step } from "./settle";

const token = (network: Network, asset: string): Reading => ({ kind: "token", network, asset });
const perp = (field: "equity" | "size" | "notional" | "triggers" | "leverage"): Reading => ({ kind: "hyperliquid", asset: "SOL", field });
const SOLANA_USDC = token("solana", "USDC");
// What must be true before the cell is asked: positive, nonzero, or not already equal to a target value.
export type Requirement = { reading: Reading; is: "positive" | "nonzero" | "not"; value?: number; setup: Step };
export type Cell = Step & { requires?: Requirement | Requirement[] };
// `lane`: capabilities in different lanes touch different chains' balances, so a platform that takes
// several conversations at once runs its lanes side by side. A capability with no lane lets the
// platform choose where the money comes from, so it runs alone, after the lanes.
export type Capability = { id: string; name: string; lane?: "solana" | "base" | "hyperliquid"; needs: { reading: Reading; least: number }[]; cells: Cell[]; teardown?: { reading: Reading; step: Step } };

const openLong: Step = { templateId: "perp-market-long", params: { size: "25", asset: "SOL" }, usd: 25, settle: { read: perp("notional"), change: "up", amount: 25 }, wait: 12 };
const resetLeverage: Step = { templateId: "p-perp-leverage", params: { asset: "SOL", lev: "2" }, usd: 25, settle: { read: perp("leverage"), change: "to", to: 2 }, wait: 12 };
const closePerp: Step = { templateId: "perp-close", params: { asset: "SOL" }, usd: 12, settle: { read: perp("size"), change: "to", to: 0 }, wait: 12 };
const long: Requirement = { reading: perp("size"), is: "positive", setup: openLong };
const buyJup: Step = { templateId: "swap-usdc-solana", params: { size: "5", asset: "JUP" }, usd: 5, settle: { read: token("solana", "JUP"), change: "up" }, size: { read: SOLANA_USDC, change: "down", amount: 5 }, wait: 12 };
const supply: Step = { templateId: "lend-supply", params: { size: "3" }, usd: 3, settle: { read: token("base", "aUSDC"), change: "up", amount: 3 }, wait: 12 };
const toArbitrum: Step = { templateId: "bridge-base-arbitrum", params: { size: "5" }, usd: 5, settle: { read: token("arbitrum", "USDC"), change: "up", amount: 5 }, wait: 12, slow: { source: token("base", "USDC"), wait: 120 } };
const buyYes: Step = { templateId: "predict-buy-top", params: { size: "5" }, usd: 5, settle: { read: { kind: "polymarket" }, change: "up" }, wait: 60 };

export const LEGS: Capability[] = [
  {
    id: "swaps", lane: "solana", name: "Swaps on Solana",
    needs: [{ reading: SOLANA_USDC, least: 22 }, { reading: token("solana", "SOL"), least: 0.09 }],
    cells: [
      { templateId: "swap-usdc-solana", params: { size: "10", asset: "SOL" }, usd: 10, settle: { read: SOLANA_USDC, change: "down", amount: 10 }, wait: 12 },
      { templateId: "p-swap-sol-usdc", params: { size: "5" }, usd: 5, settle: { read: SOLANA_USDC, change: "up", amount: 5 }, wait: 12 },
      { templateId: "h-swap-sol", params: { size: "5", asset: "SOL" }, usd: 5, settle: { read: SOLANA_USDC, change: "down", amount: 5 }, wait: 12 },
      { templateId: "x-s3", params: { size: "5", asset: "SOL" }, usd: 5, settle: { read: SOLANA_USDC, change: "up", amount: 5 }, wait: 12 },
      buyJup,
      { templateId: "x-s3", params: { size: "3", asset: "JUP" }, usd: 3, settle: { read: token("solana", "JUP"), change: "down" }, size: { read: SOLANA_USDC, change: "up", amount: 3 }, wait: 12, requires: { reading: token("solana", "JUP"), is: "positive", setup: buyJup } },
    ],
  },
  {
    id: "base", lane: "base", name: "Swaps on Base",
    needs: [{ reading: token("base", "USDC"), least: 8 }, { reading: token("base", "ETH"), least: 0.0003 }],
    cells: [
      { templateId: "p-swap-exact-out", params: { amount: "0.001", asset: "ETH" }, usd: 3, settle: { read: token("base", "ETH"), change: "up", amount: 0.001 }, wait: 12 },
      { templateId: "swap-usdc-base", params: { size: "3", asset: "ETH" }, usd: 3, settle: { read: token("base", "USDC"), change: "down", amount: 3 }, wait: 12 },
    ],
  },
  {
    id: "lending", lane: "base", name: "Lending on Aave",
    needs: [{ reading: token("base", "USDC"), least: 5 }, { reading: token("base", "ETH"), least: 0.0003 }],
    cells: [
      supply,
      { templateId: "lend-withdraw", params: { size: "3" }, usd: 3, settle: { read: token("base", "aUSDC"), change: "down", amount: 3 }, wait: 12, requires: { reading: token("base", "aUSDC"), is: "positive", setup: supply } },
    ],
  },
  {
    id: "perps", lane: "hyperliquid", name: "Perps on Hyperliquid",
    needs: [{ reading: perp("equity"), least: 20 }],
    cells: [
      openLong,
      { templateId: "p-perp-leverage", params: { asset: "SOL", lev: "5" }, usd: 25, settle: { read: perp("leverage"), change: "to", to: 5 }, wait: 12, requires: [long, { reading: perp("leverage"), is: "not", value: 5, setup: resetLeverage }] },
      { templateId: "h-perp-stop", params: { asset: "SOL" }, usd: 25, settle: { read: perp("triggers"), change: "up" }, wait: 12, requires: long },
      { templateId: "h-perp-reduce", params: { asset: "SOL" }, usd: 12, settle: { read: perp("size"), change: "down", amount: { ofBefore: 0.5 } }, wait: 12, requires: long },
      { templateId: "x-p3", params: { asset: "SOL" }, usd: 12, settle: { read: perp("size"), change: "down", amount: { ofBefore: 2 } }, wait: 12, requires: long },
      { ...closePerp, requires: { reading: perp("size"), is: "nonzero", setup: openLong } },
    ],
    teardown: { reading: perp("size"), step: closePerp },
  },
  {
    // The three moves pass the same money round (Base to Solana, Base to Arbitrum, Arbitrum back to
    // Base), so a run leaves an account about where it found it.
    id: "cross", lane: "base", name: "Across chains",
    needs: [{ reading: token("base", "USDC"), least: 12 }, { reading: token("base", "ETH"), least: 0.0003 }],
    cells: [
      { templateId: "cross-swap-base-solana", params: { size: "4" }, usd: 4, settle: { read: token("solana", "SOL"), change: "up" }, size: { read: token("base", "USDC"), change: "down", amount: 4 }, wait: 12, slow: { source: token("base", "USDC"), wait: 120 } },
      toArbitrum,
      { templateId: "h-bridge-arb-base", params: { size: "5" }, usd: 5, settle: { read: token("base", "USDC"), change: "up", amount: 5 }, wait: 12, slow: { source: token("arbitrum", "USDC"), wait: 120 }, requires: { reading: token("arbitrum", "USDC"), is: "positive", setup: toArbitrum } },
    ],
  },
  {
    id: "transfers", name: "Deposits and sends",
    needs: [{ reading: SOLANA_USDC, least: 10 }, { reading: token("solana", "SOL"), least: 0.02 }],
    cells: [
      { templateId: "transfer-send", params: { size: "2" }, usd: 2, settle: { read: SOLANA_USDC, change: "down", amount: 2 }, wait: 12 },
      { templateId: "perp-fund", params: { size: "6" }, usd: 6, settle: { read: perp("equity"), change: "up", amount: 6 }, wait: 60 },
    ],
  },
  {
    id: "predictions", name: "Prediction markets",
    // The platform funds its own Polymarket trade from what it holds: there is no one place to put the money for it.
    // What it does get is gas on Polygon, as it gets gas on Base.
    needs: [{ reading: SOLANA_USDC, least: 8 }, { reading: token("polygon", "POL"), least: 0.5 }],
    cells: [
      buyYes,
      { templateId: "predict-sell-last", params: {}, usd: 5, settle: { read: { kind: "polymarket" }, change: "down" }, wait: 60, requires: { reading: { kind: "polymarket" }, is: "positive", setup: buyYes } },
    ],
  },
];
