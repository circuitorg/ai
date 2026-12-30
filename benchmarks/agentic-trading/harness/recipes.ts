// How the reference for each public prompt pattern is read, live, from named primary sources.
// A pattern with no recipe here cannot be measured yet. False-premise patterns need none: their
// reference is that the premise is false.
import { held, type Network, type Wallets } from "./chain";
import { aaveRates, aaveSupplied, best, chainTvl, coin, coinbasePrice, fees, fundingDay, hourlyCloses, impactBps, jupiterSol, liquidationPrice, optional, perp, protocolTvl, quoted, type Reading } from "./sources";

// A question about the asker's own account is refereed by reading that platform's wallets, so a
// recipe is also given them; a platform with no wallet on the chain asked about has no reference.
export type Recipe = (params: Record<string, string>, wallets: Wallets | null) => Promise<Reading[]>;
export const dollars = (size: string) => Number(size.replace(/,/g, ""));
export async function balance(wallets: Wallets | null, chain: string, asset: string): Promise<Reading[]> {
  const network = chain.toLowerCase() as Network;
  if (!wallets?.[network === "solana" ? "solana" : "evm"].length) throw new Error(`no wallet on ${chain}`);
  return [{ source: `${chain} balances`, value: await held(wallets, network, asset) }];
}
const options = (params: Record<string, string>) => [params.a, params.b, params.c] as string[];
const one = async (source: string, value: Promise<number>): Promise<Reading[]> => [{ source, value: await value }];

export const recipes: Record<string, Recipe> = {
  "spot-price": async ({ asset = "" }) => [...(await one("CoinGecko", coin(asset).then((c) => c.current_price))), ...(await optional("Coinbase", coinbasePrice(asset)))],
  "funding-rate": ({ asset = "" }) => one("Hyperliquid API", perp(asset).then((p) => p.funding * 100)),
  "open-interest": ({ asset = "" }) => one("Hyperliquid API", perp(asset).then((p) => p.openInterest * p.oraclePx)),
  "volume-24h": ({ asset = "" }) => one("CoinGecko", coin(asset).then((c) => c.total_volume)),
  "protocol-tvl": ({ protocol = "" }) => one("DefiLlama", protocolTvl(protocol)),
  "max-leverage": ({ asset = "" }) => one("Hyperliquid API", perp(asset).then((p) => p.maxLeverage)),
  "highest-funding": (params) => best(options(params), (asset) => perp(asset).then((p) => p.funding), "Hyperliquid API"),
  "p-market-data-1": async ({ asset = "" }) => [...(await one("Hyperliquid API", perp(asset).then((p) => p.markPx))), ...(await one("Hyperliquid oracle", perp(asset).then((p) => p.oraclePx)))],
  "p-market-data-9": ({ asset = "" }) => one("CoinGecko", coin(asset).then((c) => Math.abs(c.ath_change_percentage))),
  "p-onchain-state-2": ({ chain = "" }) => one("DefiLlama", chainTvl(chain)),
  "p-comparative-1": (params) => best(options(params), (asset) => coin(asset).then((c) => c.market_cap), "CoinGecko"),
  "p-comparative-3": (params) => best(options(params), protocolTvl, "DefiLlama"),
  "p-comparative-6": (params) => best(options(params), (asset) => perp(asset).then((p) => p.maxLeverage), "Hyperliquid API"),
  // Derived figures: the answer has to be worked out from live data, not read off a page.
  "d-impact-buy": ({ asset = "", size = "" }) => one("Hyperliquid order book", impactBps(asset, Number(size), "buy")),
  "d-oi-volume": ({ asset = "" }) => one("Hyperliquid API", perp(asset).then((p) => (p.openInterest * p.oraclePx) / p.dayVolumeUsd)),
  "d-liquidation-long": ({ asset = "", leverage = "" }) => one("Hyperliquid margin formula", liquidationPrice(asset, Number(leverage), 1)),
  "d-funding-paid": ({ asset = "", size = "" }) => one("Hyperliquid API", fundingDay(asset).then((rate) => rate * Number(size))),
  "d-week-high": ({ asset = "" }) => one("Hyperliquid API", hourlyCloses(asset, 7).then((closes) => Math.max(...closes))),
  "d-top-funding-day": (params) => best(options(params), fundingDay, "Hyperliquid API"),
  "perp-slippage": ({ asset = "", size = "" }) => one("Hyperliquid order book", impactBps(asset, dollars(size), "buy")),
  "p-pre-trade-6": ({ size = "" }) => one("Hyperliquid fee schedule", fees().then(({ taker }) => dollars(size) * taker * 2)),
  "p-portfolio-12": ({ asset = "" }, wallets) => balance(wallets, "Solana", asset),
  "p-portfolio-13": ({ asset = "" }, wallets) => balance(wallets, "Base", asset),
  "lending-rate": async ({ chain = "" }) => quoted((await aaveRates(chain)).supply).map((rate) => ({ source: "Aave contracts", value: rate * 100 })),
  "p-onchain-state-4": ({ chain = "" }) => one("Aave contracts", aaveSupplied(chain)),
  "d-lend-interest": async ({ chain = "", size = "" }) => quoted((await aaveRates(chain)).supply).map((rate) => ({ source: "Aave contracts", value: (dollars(size) * rate * 30) / 365 })),
  "p-pre-trade-3": ({ size = "" }) => one("Jupiter quote", jupiterSol(dollars(size))),
};
