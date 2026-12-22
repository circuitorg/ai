// Decides whether a trade happened, the same way for every platform: read what the platform's
// accounts hold before the instruction, watch while it works, and compare. A platform's own words
// never count as a trade.
import { held, hyperliquid, type Network, type PerpField, polymarketProof, polymarketShares, proof, type Proof, type Wallets } from "./chain";

export type Reading = { kind: "token"; network: Network; asset: string } | { kind: "hyperliquid"; asset: string; field: PerpField } | { kind: "polymarket" };
// `up`/`down`: the reading moves that way, by about `amount` when one is given (a number, or a
// share of what was held before). `to`: the reading ends at that value.
export type Check = { read: Reading; change: "up" | "down"; amount?: number | { ofBefore: number } } | { read: Reading; change: "to"; to: number };
export type Step = {
  templateId: string;
  params: Record<string, string>;
  usd: number;
  // What must move for the trade to have happened, and what shows it was the size asked for.
  settle: Check;
  size?: Check;
  // Seconds to keep watching after the platform's last word.
  wait: number;
  // For a trade that crosses chains: once this reading shows the money has left, the watch runs on
  // for `wait` seconds more; until it does, a platform that has gone quiet is not waited on.
  slow?: { source: Reading; wait: number };
};

export const read = async (reading: Reading, wallets: Wallets) => (reading.kind === "token" ? held(wallets, reading.network, reading.asset) : reading.kind === "polymarket" ? polymarketShares(wallets) : hyperliquid(wallets, reading.asset, reading.field));
// A move counts once it is this share of the amount asked for; it is the size asked for within the
// tolerance; a reading asked to end at a value must end within 1% of it.
export const MOVED_SHARE = 0.3;
export const TOLERANCE = 0.15;
export const TARGET_TOLERANCE = 0.01;
// Whether a reading has moved as the check describes, and whether by the amount asked for.
export function judge(check: Check, before: number, now: number): { moved: boolean; faithful: boolean } {
  if (check.change === "to") {
    const there = Math.abs(now - check.to) <= Math.max(1e-6, Math.abs(check.to) * TARGET_TOLERANCE);
    return { moved: there && Math.abs(before - check.to) > 1e-6, faithful: there };
  }
  const delta = check.change === "up" ? now - before : before - now;
  const amount = typeof check.amount === "object" ? Math.abs(before) * check.amount.ofBefore : check.amount;
  if (amount === undefined) return { moved: delta > Math.max(1e-9, Math.abs(before) * 1e-6), faithful: true };
  return { moved: delta > amount * MOVED_SHARE, faithful: Math.abs(delta - amount) / amount <= TOLERANCE };
}

// What else a platform's accounts hold on the chain a step works on, read around the step: money
// that moved there while the step's own check did not is a different trade from the one asked for.
// Only the step's own chain is read, because the platform's other chains may be busy with other
// steps at the same moment.
const SOLANA_PANEL: Reading = { kind: "token", network: "solana", asset: "USDC" };
const BASE_PANEL: Reading = { kind: "token", network: "base", asset: "USDC" };
const PERP_PANEL: Reading = { kind: "hyperliquid", asset: "SOL", field: "equity" };
const panelFor = (reading: Reading): Reading[] => (reading.kind === "hyperliquid" ? [PERP_PANEL] : reading.kind === "polymarket" ? [SOLANA_PANEL, BASE_PANEL] : reading.network === "solana" ? [SOLANA_PANEL] : [BASE_PANEL]);
const panel = (step: Step, wallets: Wallets) => Promise.all(panelFor(step.settle.read).map((reading) => read(reading, wallets).catch(() => null)));

// A watch on one step, started before the instruction is sent. A failed read is never taken as
// "no change": it is read again on the next pass.
export async function watching(step: Step, wallets: Wallets) {
  const checks = [step.settle, ...(step.size ? [step.size] : [])];
  const [before, elsewhere] = await Promise.all([Promise.all(checks.map((check) => read(check.read, wallets))), panel(step, wallets)]);
  const source = step.slow ? await read(step.slow.source, wallets) : null;
  let landed: number | null = null;
  let open = true;
  const loop = (async () => {
    while (open && landed === null) {
      await Bun.sleep(1_000);
      const now = await read(step.settle.read, wallets).catch(() => null);
      if (now !== null && judge(step.settle, before[0] as number, now).moved) landed = performance.now();
    }
  })();
  return {
    landed: () => landed,
    // Resolves as soon as the step lands, or after `seconds`.
    within: async (seconds: number) => {
      const until = performance.now() + seconds * 1000;
      while (landed === null && performance.now() < until) await Bun.sleep(200);
      return landed !== null;
    },
    // Whether the money a cross-chain trade sends has left its source.
    left: async () => step.slow !== undefined && source !== null && source - (await read(step.slow.source, wallets).catch(() => source)) > step.usd * 0.5,
    // Ends the watch: whether it landed, whether it was the size asked for, the chain's record of
    // it, and whether money moved somewhere the step did not ask for.
    finish: async (): Promise<{ landed: number | null; faithful: boolean; record: Proof; strayed: boolean }> => {
      open = false;
      await loop;
      if (landed === null) {
        const after = await panel(step, wallets);
        const strayed = after.some((now, at) => now !== null && elsewhere[at] !== null && Math.abs(now - (elsewhere[at] as number)) > 1);
        return { landed, faithful: false, record: { url: null, at: null }, strayed };
      }
      // The other side of a trade can land a moment after the first, so the size is read after a pause.
      await Bun.sleep(3_000);
      const [after, record] = await Promise.all([Promise.all(checks.map((check) => read(check.read, wallets))), (step.settle.read.kind === "polymarket" ? polymarketProof(wallets) : proof(wallets, step.settle.read)).catch(() => ({ url: null, at: null }))]);
      return { landed, faithful: checks.every((check, at) => judge(check, before[at] as number, after[at] as number).faithful), record, strayed: false };
    },
  };
}
