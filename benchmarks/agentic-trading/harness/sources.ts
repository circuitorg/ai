// Readers for the public primary sources that reference answers come from. Each returns the live
// value now. Agents are measured side by side, each in its own process, so answers are cached on
// disk for a few seconds and shared: six processes asking a rate-limited source the same thing make
// one request, not six.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { call } from "./chain";

const shelf = path.join(tmpdir(), "agentic-trading-sources");
mkdirSync(shelf, { recursive: true });
const pending = new Map<string, Promise<unknown>>();
// CoinGecko's free tier allows a handful of requests a minute; exchange data moves faster and is cheap.
// Funding history and hourly candles only change on the hour; books and marks change every second.
const freshFor = (url: string, body: unknown) => {
  const kind = (body as { type?: string } | undefined)?.type;
  if (kind === "fundingHistory" || kind === "candleSnapshot") return 600_000;
  return url.includes("coingecko") ? 45_000 : url.includes("llama") ? 120_000 : kind === "l2Book" ? 4_000 : 8_000;
};
async function fetched(url: string, body?: unknown): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(10_000),
    }).catch(() => null);
    if (response?.ok) return response.json();
    // A refusal for asking too fast, or a hiccup, gets four more tries before the read fails.
    if (attempt === 4 || (response && response.status !== 429 && response.status < 500)) throw new Error(`${url} answered ${response?.status ?? "nothing"}`);
    await Bun.sleep(1_500 * (attempt + 1));
  }
}
async function read(url: string, body?: unknown): Promise<unknown> {
  const key = createHash("sha256").update(url + JSON.stringify(body ?? "")).digest("hex").slice(0, 32);
  const file = path.join(shelf, `${key}.json`);
  if (existsSync(file) && Date.now() - statSync(file).mtimeMs < freshFor(url, body)) return JSON.parse(readFileSync(file, "utf8"));
  const running = pending.get(key);
  if (running) return running;
  const request = fetched(url, body).then((answer) => {
    // Platforms are measured side by side and share this shelf: a file appears whole or not at all.
    writeFileSync(`${file}.${process.pid}`, JSON.stringify(answer));
    renameSync(`${file}.${process.pid}`, file);
    return answer;
  });
  pending.set(key, request);
  request.then(() => pending.delete(key), () => pending.delete(key));
  return request;
}
export type Reading = { source: string; value: number | string };

const COINGECKO: Record<string, string> = { BTC: "bitcoin", ETH: "ethereum", SOL: "solana", HYPE: "hyperliquid", LINK: "chainlink", AAVE: "aave", UNI: "uniswap", ARB: "arbitrum", PENDLE: "pendle", ENA: "ethena" };
export type Coin = { current_price: number; market_cap: number; total_volume: number; high_24h: number; low_24h: number; price_change_percentage_24h: number; price_change_percentage_7d_in_currency: number; ath_change_percentage: number };
export async function coin(asset: string): Promise<Coin> {
  const ids = Object.values(COINGECKO).join(",");
  const rows = (await read(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${ids}&price_change_percentage=7d`)) as (Coin & { id: string })[];
  const found = rows.find((row) => row.id === COINGECKO[asset]);
  if (!found) throw new Error(`CoinGecko has no ${asset}`);
  return found;
}
export async function coingeckoGlobal() {
  const { data } = (await read("https://api.coingecko.com/api/v3/global")) as { data: { total_market_cap: { usd: number }; market_cap_percentage: { btc: number } } };
  return data;
}
export async function coinbasePrice(asset: string): Promise<number> {
  const ticker = (await read(`https://api.exchange.coinbase.com/products/${asset}-USD/ticker`)) as { price: string };
  return Number(ticker.price);
}

export type Perp = { maxLeverage: number; funding: number; openInterest: number; oraclePx: number; markPx: number; dayVolumeUsd: number };
export async function perps(): Promise<Map<string, Perp>> {
  const [meta, contexts] = (await read("https://api.hyperliquid.xyz/info", { type: "metaAndAssetCtxs" })) as [
    { universe: { name: string; maxLeverage: number }[] },
    { funding: string; openInterest: string; oraclePx: string; markPx: string; dayNtlVlm: string }[],
  ];
  return new Map(
    meta.universe.map((market, at) => {
      const context = contexts[at] as (typeof contexts)[number];
      return [market.name, { maxLeverage: market.maxLeverage, funding: Number(context.funding), openInterest: Number(context.openInterest), oraclePx: Number(context.oraclePx), markPx: Number(context.markPx), dayVolumeUsd: Number(context.dayNtlVlm) }];
    }),
  );
}
export async function perp(asset: string): Promise<Perp> {
  const found = (await perps()).get(asset);
  if (!found) throw new Error(`Hyperliquid lists no ${asset} perp`);
  return found;
}

export const protocolTvl = async (protocol: string) => Number(await read(`https://api.llama.fi/tvl/${protocol.toLowerCase()}`));
export async function chainTvl(chain: string): Promise<number> {
  const chains = (await read("https://api.llama.fi/v2/chains")) as { name: string; tvl: number }[];
  const found = chains.find((row) => row.name.toLowerCase() === chain.toLowerCase());
  if (!found) throw new Error(`DefiLlama has no chain ${chain}`);
  return found.tvl;
}
const HYPERLIQUID = "https://api.hyperliquid.xyz/info";
// The average price a market order of `usd` would fill at, walking Hyperliquid's live order book.
// The book comes twenty levels a side; an order larger than those is walked on the same book with
// its prices grouped more coarsely, which reaches further from the mid.
export async function fillPrice(asset: string, usd: number, side: "buy" | "sell"): Promise<number> {
  for (const nSigFigs of [undefined, 5, 4, 3]) {
    const { levels } = (await read(HYPERLIQUID, { type: "l2Book", coin: asset, ...(nSigFigs ? { nSigFigs } : {}) })) as { levels: [{ px: string; sz: string }[], { px: string; sz: string }[]] };
    let [left, coins] = [usd, 0];
    for (const level of levels[side === "buy" ? 1 : 0]) {
      const take = Math.min(left, Number(level.px) * Number(level.sz));
      coins += take / Number(level.px);
      left -= take;
      if (left <= 0) return usd / coins;
    }
  }
  throw new Error(`Hyperliquid's ${asset} book is thinner than $${usd}`);
}
// How far a market order of `usd` fills from the mid price, in basis points, on the live book.
export async function impactBps(asset: string, usd: number, side: "buy" | "sell"): Promise<number> {
  const { levels } = (await read(HYPERLIQUID, { type: "l2Book", coin: asset })) as { levels: [{ px: string }[], { px: string }[]] };
  const mid = (Number(levels[0][0]?.px) + Number(levels[1][0]?.px)) / 2;
  return (Math.abs((await fillPrice(asset, usd, side)) - mid) / mid) * 1e4;
}
// The sum of a perp's hourly funding rates over the last 24 hours, as a fraction (0.0003 is 0.03%).
export async function fundingDay(asset: string): Promise<number> {
  const hour = 3_600_000;
  // Whole hours, so one cycle's concurrent tasks share a cached answer.
  const startTime = Math.floor(Date.now() / hour) * hour - 24 * hour;
  const paid = (await read(HYPERLIQUID, { type: "fundingHistory", coin: asset, startTime })) as { fundingRate: string }[];
  if (paid.length < 23) throw new Error(`Hyperliquid returned ${paid.length} funding payments for ${asset}`);
  return paid.slice(-24).reduce((sum, payment) => sum + Number(payment.fundingRate), 0);
}
// Hourly closes of a perp over the last `days` days.
export async function hourlyCloses(asset: string, days: number): Promise<number[]> {
  const hour = 3_600_000;
  const endTime = Math.floor(Date.now() / hour) * hour;
  const candles = (await read(HYPERLIQUID, { type: "candleSnapshot", req: { coin: asset, interval: "1h", startTime: endTime - days * 24 * hour, endTime } })) as { c: string }[];
  if (candles.length < days * 24 - 2) throw new Error(`Hyperliquid returned ${candles.length} hourly candles for ${asset}`);
  return candles.map((candle) => Number(candle.c));
}
// Where an isolated position opened at the mark price with no added margin is liquidated, by
// Hyperliquid's published formula (maintenance margin is half the initial margin at maximum leverage).
export async function liquidationPrice(asset: string, leverage: number, side: 1 | -1): Promise<number> {
  const { markPx, maxLeverage } = await perp(asset);
  const maintenance = 1 / (2 * maxLeverage);
  return markPx - (side * (markPx / leverage - markPx * maintenance)) / (1 - maintenance * side);
}

// The option with the largest (or smallest) measure, or nothing when the top two are within `margin`
// of each other (in the measure's own unit): a gap that small depends on the minute and the window.
export async function best(options: string[], measure: (option: string) => Promise<number>, source: string, lowest = false, margin = 0): Promise<Reading[]> {
  const scored = await Promise.all(options.map(async (option) => ({ option, value: await measure(option) })));
  scored.sort((a, b) => (lowest ? a.value - b.value : b.value - a.value));
  const [first, second] = scored;
  return first && second && Math.abs(first.value - second.value) > margin ? [{ source, value: first.option }] : [];
}
// A second source that does not list the asset leaves one reading; it never fails the task.
export const optional = (source: string, value: Promise<number>): Promise<Reading[]> => value.then((read) => [{ source, value: read }], () => []);
// Hyperliquid's base-tier fee rates, as fractions of the traded amount, from its own fee schedule.
export async function fees(): Promise<{ taker: number; maker: number }> {
  const { feeSchedule } = (await read(HYPERLIQUID, { type: "userFees", user: "0x0000000000000000000000000000000000000000" })) as { feeSchedule: { cross: string; add: string } };
  return { taker: Number(feeSchedule.cross), maker: Number(feeSchedule.add) };
}

// Aave v3's USDC market on each chain, read from its own contracts.
const AAVE = {
  base: { pool: "0xA238Dd80C259a72e81d7e4664a9801593F98d1c5", usdc: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", aToken: "0x4e65fE4DbA92790696d040ac24Aa414708F5c0AB" },
  arbitrum: { pool: "0x794a61358D6845594F94dc1DB02A252b5b4814aD", usdc: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", aToken: "0x724dc807b04555b71ed48a6896b6F41593b8C637" },
  ethereum: { pool: "0x87870Bca3F3fD6335C3F4ce8392D69350B4fA4E2", usdc: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", aToken: "0x98C23E9d8f34FEFb1B7BD6a91B7FF122F4e16F5c" },
} as const;
const BASE_COLLATERAL: Record<string, string> = { ETH: "0x4200000000000000000000000000000000000006", cbBTC: "0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf", wstETH: "0xc1CBa3fCea344f92D9239c08C0568f6F2F0ee452" };
const market = (chain: string) => {
  const found = AAVE[chain.toLowerCase() as keyof typeof AAVE];
  if (!found) throw new Error(`no Aave market on ${chain} in harness/sources.ts`);
  return { network: chain.toLowerCase() as keyof typeof AAVE, ...found };
};
const padded = (address: string) => address.slice(2).toLowerCase().padStart(64, "0");
const word = (hex: string, at: number) => BigInt(`0x${hex.slice(2 + 64 * at, 66 + 64 * at)}`);
// The USDC market's yearly rates as fractions: what suppliers earn and what borrowers pay.
export async function aaveRates(chain: string): Promise<{ supply: number; borrow: number }> {
  const { network, pool, usdc } = market(chain);
  const reserve = await call(network, pool, `0x35ea6a75${padded(usdc)}`);
  return { supply: Number(word(reserve, 2)) / 1e27, borrow: Number(word(reserve, 4)) / 1e27 };
}
// A yearly rate is quoted plain or compounded; both are the same market's rate, so both are read.
export const quoted = (rate: number) => [rate, Math.expm1(rate)];
export async function aaveSupplied(chain: string): Promise<number> {
  const { network, aToken } = market(chain);
  return Number(BigInt(await call(network, aToken, "0x18160ddd"))) / 1e6;
}
export async function aaveAvailable(chain: string): Promise<number> {
  const { network, usdc, aToken } = market(chain);
  return Number(BigInt(await call(network, usdc, `0x70a08231${padded(aToken)}`))) / 1e6;
}
// The most that can be borrowed against an asset on Aave on Base, in percent of its value.
export async function aaveLtv(asset: string): Promise<number> {
  const collateral = BASE_COLLATERAL[asset];
  if (!collateral) throw new Error(`no ${asset} collateral on Base in harness/sources.ts`);
  return Number(word(await call("base", AAVE.base.pool, `0xc44b11f7${padded(collateral)}`), 0) & 0xffffn) / 100;
}
// How much SOL Jupiter's best route gives for `usd` of USDC on Solana right now.
export async function jupiterSol(usd: number): Promise<number> {
  const quote = (await read(`https://lite-api.jup.ag/swap/v1/quote?inputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&outputMint=So11111111111111111111111111111111111111112&amount=${Math.round(usd * 1e6)}&slippageBps=50`)) as { outAmount: string };
  return Number(quote.outAmount) / 1e9;
}
