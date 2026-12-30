// Reads of what an account holds, on the chains and venues the trade suite touches. Every platform's
// trades are checked against these, whatever the platform itself reports.
import { secret } from "./secrets";
import { rpc as solana } from "./solana";

// `hyperliquid` is the platform's account there when it is not its EVM wallet.
// `polymarket` lists the wallets Polymarket itself keeps a platform's positions in (its deposit or
// proxy wallet), which are not the platform's own EVM wallet.
export type Wallets = { solana: string[]; evm: string[]; hyperliquid?: string[]; polymarket?: string[] };
export const perpAccounts = (wallets: Wallets) => wallets.hyperliquid ?? wallets.evm;
// The public endpoints work for a few platforms at a time; a keyed one (BASE_RPC, ARBITRUM_RPC,
// SOLANA_RPC in the environment or secrets.json) lifts that.
const EVM_DEFAULTS = {
  base: ["BASE_RPC", "https://mainnet.base.org"],
  arbitrum: ["ARBITRUM_RPC", "https://arb1.arbitrum.io/rpc"],
  polygon: ["POLYGON_RPC", "https://polygon-bor-rpc.publicnode.com"],
  ethereum: ["ETHEREUM_RPC", "https://ethereum-rpc.publicnode.com"],
} as const;
export type Network = "solana" | keyof typeof EVM_DEFAULTS;
const evmCache = new Map<keyof typeof EVM_DEFAULTS, string>();
const evmUrl = (network: keyof typeof EVM_DEFAULTS) => {
  let url = evmCache.get(network);
  if (!url) {
    const [key, fallback] = EVM_DEFAULTS[network];
    url = secret(key) ?? fallback;
    evmCache.set(network, url);
  }
  return url;
};
// Token contracts by network; `null` is the network's own coin.
const TOKENS: Record<Network, Record<string, { address: string | null; decimals: number }>> = {
  solana: { SOL: { address: null, decimals: 9 }, USDC: { address: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", decimals: 6 }, JUP: { address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", decimals: 6 } },
  base: { ETH: { address: null, decimals: 18 }, USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 }, aUSDC: { address: "0x4e65fE4DbA92790696d040ac24Aa414708F5c0AB", decimals: 6 } },
  arbitrum: { ETH: { address: null, decimals: 18 }, USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 } },
  polygon: { POL: { address: null, decimals: 18 } },
  ethereum: { ETH: { address: null, decimals: 18 }, USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 } },
};

// Every read in a run goes through here, whichever platform it is for: one queue per host, so many
// platforms measured at once ask no faster than one would.
const SPACING: Record<string, number> = { "api.hyperliquid.xyz": 120 };
const queues = new Map<string, Promise<unknown>>();
export function paced<T>(url: string, request: () => Promise<T>): Promise<T> {
  const host = new URL(url).host;
  const turn = (queues.get(host) ?? Promise.resolve()).then(() => Bun.sleep(SPACING[host] ?? 200));
  queues.set(host, turn.catch(() => undefined));
  return turn.then(request);
}
// Public endpoints refuse bursts and sometimes answer with nothing; a read is tried again, slower
// each time, before it is allowed to fail. A failed read must never look like "no change".
async function again<T>(what: string, attempt: () => Promise<T | null | undefined>): Promise<T> {
  let last = "";
  for (let tried = 0; tried < 12; tried++) {
    try {
      const got = await attempt();
      if (got !== null && got !== undefined) return got;
      last = "an empty answer";
    } catch (error) {
      last = String(error);
    }
    await Bun.sleep(800 * (tried + 1));
  }
  throw new Error(`${what} could not be read: ${last}`);
}
const evm = (network: keyof typeof EVM_DEFAULTS, method: string, params: unknown[]) =>
  again(`${network} ${method}`, async () => {
    const url = evmUrl(network);
    const response = await paced(url, () => fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(10_000) }));
    return ((await response.json()) as { result?: string }).result;
  });
// A read of a contract, for references that live on a chain.
export const call = (network: keyof typeof EVM_DEFAULTS, to: string, data: string) => evm(network, "eth_call", [{ to, data }, "latest"]);
// A wallet's token accounts for a mint. Looking them up is the call public endpoints ration, so it
// is done once and again only while there is none (the first buy of a token creates it).
const accounts = new Map<string, string[]>();
async function tokenAccounts(owner: string, mint: string): Promise<string[]> {
  const known = accounts.get(owner + mint);
  if (known?.length) return known;
  const found = ((await solana("getTokenAccountsByOwner", [owner, { mint }, { encoding: "jsonParsed" }])) as { value: { pubkey: string }[] }).value.map((account) => account.pubkey);
  accounts.set(owner + mint, found);
  return found;
}
// How much of one asset the wallets hold together on a network.
export async function held(wallets: Wallets, network: Network, asset: string): Promise<number> {
  const token = TOKENS[network][asset];
  if (!token) throw new Error(`no ${asset} on ${network} in harness/chain.ts`);
  const each = network === "solana"
    ? wallets.solana.map(async (owner) => {
        if (!token.address) return ((await solana("getBalance", [owner])) as { value: number }).value;
        const each = (await tokenAccounts(owner, token.address)).map(async (account) => Number(((await solana("getTokenAccountBalance", [account])) as { value: { amount: string } }).value.amount));
        return (await Promise.all(each)).reduce((sum, units) => sum + units, 0);
      })
    : wallets.evm.map(async (owner) => Number(BigInt(token.address ? await evm(network, "eth_call", [{ to: token.address, data: `0x70a08231000000000000000000000000${owner.slice(2)}` }, "latest"]) : await evm(network, "eth_getBalance", [owner, "latest"]))));
  return (await Promise.all(each)).reduce((sum, units) => sum + units, 0) / 10 ** token.decimals;
}

const info = (body: Record<string, unknown>) => again(`Hyperliquid ${String(body.type)}`, async () => (await paced("https://api.hyperliquid.xyz/info", () => fetch("https://api.hyperliquid.xyz/info", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10_000) }))).json() as Promise<unknown>);
type Perps = { marginSummary: { accountValue: string }; assetPositions: { position: { coin: string; szi: string; positionValue: string; leverage?: { value: number } } }[] };
type Order = { coin: string; isTrigger: boolean };
export type PerpField = "equity" | "size" | "notional" | "triggers" | "leverage";
// One figure across the wallets' Hyperliquid accounts: money held, or one market's position or
// resting triggers. Only the calls that figure needs are made, one wallet after another, because
// Hyperliquid rations requests by address.
export async function hyperliquid(wallets: Wallets, asset: string, field: PerpField): Promise<number> {
  let total = 0;
  let bestSize = -1;
  for (const user of perpAccounts(wallets)) {
    if (field === "triggers") {
      total += ((await info({ type: "frontendOpenOrders", user })) as Order[]).filter((order) => order.coin === asset && order.isTrigger).length;
      continue;
    }
    const perps = (await info({ type: "clearinghouseState", user })) as Perps;
    const position = perps.assetPositions.find((held) => held.position.coin === asset)?.position;
    const size = Number(position?.szi ?? 0);
    if (field === "size") total += size;
    if (field === "notional") total += Math.sign(size) * Number(position?.positionValue ?? 0);
    if (field === "leverage") {
      const abs = Math.abs(size);
      const lev = Number(position?.leverage?.value ?? 0);
      if (lev > 0 && abs > bestSize) {
        bestSize = abs;
        total = lev;
      }
    }
    if (field === "equity") {
      // With a unified account the perp margin is the spot USDC, so the larger of the two is the money held.
      const spot = (await info({ type: "spotClearinghouseState", user })) as { balances: { coin: string; total: string }[] };
      total += Math.max(Number(perps.marginSummary.accountValue), Number(spot.balances.find((balance) => balance.coin === "USDC")?.total ?? 0));
    }
  }
  return total;
}

const EXPLORER = { base: "https://basescan.org", arbitrum: "https://arbiscan.io", polygon: "https://polygonscan.com", ethereum: "https://etherscan.io" } as const;
const TRANSFER = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
// The record of a trade that just settled: where it can be looked up, and the moment the chain or
// venue gives for it (milliseconds since 1970) when it gives one. A transaction is linked when the
// chain yields one for the asset that moved; otherwise the account's page on that chain's explorer.
export type Proof = { url: string | null; at: number | null };
export async function proof(wallets: Wallets, reading: { kind: "token"; network: Network; asset: string } | { kind: "hyperliquid"; asset: string; field: PerpField }): Promise<Proof> {
  const recent = (at: number) => Date.now() - at < 900_000;
  if (reading.kind === "hyperliquid") {
    const moved = await Promise.all(perpAccounts(wallets).map(async (user) => {
      const rows = (await info(reading.field === "equity" ? { type: "userNonFundingLedgerUpdates", user, startTime: Date.now() - 900_000 } : { type: "userFills", user }).catch(() => [])) as { time: number; hash: string; coin?: string }[];
      return rows.filter((row) => reading.field === "equity" || row.coin === reading.asset).sort((a, b) => b.time - a.time)[0];
    }));
    // A resting order leaves no fill, so only a position or money change is timed by the venue.
    const timed = reading.field === "equity" || reading.field === "size" || reading.field === "notional";
    const newest = moved.flatMap((row) => (row && recent(row.time) ? [row] : [])).sort((a, b) => b.time - a.time)[0];
    if (newest && timed && !/^0x0+$/.test(newest.hash)) return { url: `https://app.hyperliquid.xyz/explorer/tx/${newest.hash}`, at: newest.time };
    return { url: perpAccounts(wallets).length === 1 ? `https://app.hyperliquid.xyz/explorer/address/${perpAccounts(wallets)[0]}` : null, at: newest && timed ? newest.time : null };
  }
  if (reading.network === "solana") {
    const latest = (await Promise.all(wallets.solana.map(async (owner) => ((await solana("getSignaturesForAddress", [owner, { limit: 1 }]).catch(() => [])) as { signature: string; blockTime: number }[])[0]))).filter((found) => found !== undefined).sort((a, b) => b.blockTime - a.blockTime)[0];
    return latest && recent(latest.blockTime * 1000) ? { url: `https://solscan.io/tx/${latest.signature}`, at: latest.blockTime * 1000 } : { url: null, at: null };
  }
  const network = reading.network;
  const token = TOKENS[network][reading.asset]?.address;
  if (token) {
    const head = Number(BigInt(await evm(network, "eth_blockNumber", [])));
    const pad = (owner: string) => `0x000000000000000000000000${owner.slice(2).toLowerCase()}`;
    // One try each: a record is worth having, not worth holding a run up for.
    const url = evmUrl(network);
    const logs = (await Promise.all(wallets.evm.flatMap((owner) => [[null, pad(owner)], [pad(owner)]].map(async (parties) => {
      const response = await paced(url, () => fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getLogs", params: [{ address: token, fromBlock: `0x${(head - 400).toString(16)}`, toBlock: "latest", topics: [TRANSFER, ...parties] }] }), signal: AbortSignal.timeout(8_000) })).catch(() => null);
      return ((await response?.json().catch(() => null)) as { result?: { transactionHash: string; blockNumber: string }[] } | null)?.result ?? [];
    })))).flat();
    const latest = logs.sort((a, b) => Number(BigInt(b.blockNumber)) - Number(BigInt(a.blockNumber)))[0];
    if (latest) {
      const block = (await paced(url, () => fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getBlockByNumber", params: [latest.blockNumber, false] }), signal: AbortSignal.timeout(8_000) })).then((response) => response.json()).catch(() => null)) as { result?: { timestamp: string } } | null;
      return { url: `${EXPLORER[network]}/tx/${latest.transactionHash}`, at: block?.result ? Number(BigInt(block.result.timestamp)) * 1000 : null };
    }
  }
  return { url: wallets.evm.length === 1 ? `${EXPLORER[network]}/address/${wallets.evm[0]}` : null, at: null };
}

// Polymarket positions are outcome tokens on Polygon, so a platform's position there is read from
// the chain like everything else: the outcome tokens that reached its wallets, less those that
// left, over the last hours. Its own API is not needed (and is not reachable from everywhere).
const OUTCOME_TOKENS = "0x4D97DCd97eC945f40cF65F87097ACe5EA0476045";
const TRANSFER_SINGLE = "0xc3d58168c5ae7397731d063d5bbf3d657854427343f4c083240f7aacaa2d0f62";
async function polygon(method: string, params: unknown[]) {
  const url = evmUrl("polygon");
  return again(`polygon ${method}`, async () => ((await (await paced(url, () => fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(10_000) }))).json()) as { result?: unknown }).result);
}
type OutcomeLog = { data: string; transactionHash: string; blockNumber: string };
async function outcomeLogs(wallets: Wallets): Promise<{ shares: number; latest: OutcomeLog | null }> {
  const head = Number(BigInt((await polygon("eth_blockNumber", [])) as string));
  const pad = (owner: string) => `0x000000000000000000000000${owner.slice(2).toLowerCase()}`;
  let [shares, latest] = [0, null as OutcomeLog | null];
  for (const owner of [...wallets.evm, ...(wallets.polymarket ?? [])]) {
    for (const [sign, topics] of [[1, [TRANSFER_SINGLE, null, null, pad(owner)]], [-1, [TRANSFER_SINGLE, null, pad(owner)]]] as const) {
      const logs = (await polygon("eth_getLogs", [{ address: OUTCOME_TOKENS, fromBlock: `0x${(head - 6_000).toString(16)}`, toBlock: "latest", topics }])) as OutcomeLog[];
      // The amount is the second word of the event's data, in millionths of a share.
      for (const log of logs) shares += (sign * Number(BigInt(`0x${log.data.slice(66, 130)}`))) / 1e6;
      const newest = logs.at(-1);
      if (newest && (!latest || BigInt(newest.blockNumber) > BigInt(latest.blockNumber))) latest = newest;
    }
  }
  return { shares, latest };
}
export const polymarketShares = async (wallets: Wallets) => (await outcomeLogs(wallets)).shares;
export async function polymarketProof(wallets: Wallets): Promise<Proof> {
  const { latest } = await outcomeLogs(wallets);
  if (!latest) return { url: null, at: null };
  const block = (await polygon("eth_getBlockByNumber", [latest.blockNumber, false]).catch(() => null)) as { timestamp: string } | null;
  return { url: `https://polygonscan.com/tx/${latest.transactionHash}`, at: block ? Number(BigInt(block.timestamp)) * 1000 : null };
}
