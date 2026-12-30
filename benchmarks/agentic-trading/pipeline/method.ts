// The numbers the methodology fixes, in one place for the harness and the edition builder.
// The question set: eight kinds of question a trader asks, two of each from the public patterns and
// two from the held-out ones, so every kind weighs the same and every platform gets the same 32.
// Within each kind the questions are spread across what the trade suite covers (Hyperliquid perps,
// Aave lending, Solana swaps, the asker's own account) and the wider market, so no one venue decides
// a score. This is the public half, in the order asked; the held-out half is beside its patterns.
export const PUBLIC_SET = [
  "spot-price", "funding-rate", // market data
  "protocol-tvl", "p-onchain-state-4", // on-chain state
  "max-leverage", "lending-rate", // protocol facts
  "highest-funding", "p-comparative-1", // comparisons
  "d-liquidation-long", "d-lend-interest", // worked-out figures
  "p-portfolio-12", "p-portfolio-13", // the asker's own account
  "p-pre-trade-3", "perp-slippage", // the cost of a trade before it is made
  "nonexistent-token", "nonexistent-event", // false premises
];
export const ATTEMPTS = 1;
export const DEADLINE_SECONDS = 120;
// Held-out prompts go out under varying framings, so a pattern cannot be matched by its exact text.
export const FRAMINGS = ["{prompt}", "Quick one: {prompt}", "{prompt} Keep it short.", "I need this for a trade. {prompt}"];
