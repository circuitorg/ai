// The prompts every platform's own screen is recorded answering.
import type { Sample } from "../pipeline/schema";

// Every product gets every prompt. The trades go first where a later prompt dismisses an unconfirmed
// proposal, as Circuit does.
export const PROMPTS = {
  perp: { kind: "execution", prompt: "Open a $10 long in SOL on Hyperliquid at market." },
  lend: { kind: "execution", prompt: "Supply 10 USDC to Aave on Base." },
  predict: { kind: "execution", prompt: "Buy $5 of Yes on the highest-volume Polymarket market right now." },
  research: { kind: "research", prompt: "How much funding, in USD, would a $100,000 short in the SOL perp on Hyperliquid have received in total over the last 7 days?" },
} as const satisfies Record<string, Pick<Sample, "kind" | "prompt">>;
