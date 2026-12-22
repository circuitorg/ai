// The harness's own money: one wallet on Solana and one on EVM chains and Hyperliquid, with keys
// beside the held-out patterns. Before a leg starts, an account that holds less than the leg needs
// is topped up from here and read again, so every platform starts every leg from the same place.
//   bun harness/treasury.ts            # what the treasury holds, and its addresses to fund
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createTransferInstruction, getAssociatedTokenAddressSync, getOrCreateAssociatedTokenAccount } from "@solana/spl-token";
import { Connection, Keypair, PublicKey, sendAndConfirmTransaction, SystemProgram, Transaction } from "@solana/web3.js";
import { createWalletClient, http, parseEther, parseUnits } from "viem";
import { base, polygon } from "viem/chains";
import { HELD_OUT_DIR } from "../pipeline/paths";
import { held, hyperliquid, perpAccounts, type Wallets } from "./chain";
import { secret } from "./secrets";
import { read, type Reading } from "./settle";
import { account } from "./wallet";

const keyFile = path.join(HELD_OUT_DIR, "treasury-solana.json");
let cachedSolana: Keypair | null = null;
const solanaKeypair = () => {
  if (!cachedSolana) {
    mkdirSync(path.dirname(keyFile), { recursive: true });
    if (!existsSync(keyFile)) writeFileSync(keyFile, JSON.stringify([...Keypair.generate().secretKey]), { mode: 0o600 });
    cachedSolana = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(keyFile, "utf8")) as number[]));
  }
  return cachedSolana;
};
export const treasury = (): Wallets => ({ solana: [solanaKeypair().publicKey.toBase58()], evm: [account().address] });
let cachedConnection: Connection | null = null;
const solanaConnection = () => (cachedConnection ??= new Connection(secret("SOLANA_RPC") ?? "https://api.mainnet-beta.solana.com", "confirmed"));
const USDC = { solana: new PublicKey("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"), base: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" } as const;
const makeEvmClient = () => createWalletClient({ account: account(), chain: base, transport: http(secret("BASE_RPC") ?? "https://mainnet.base.org") });
let cachedEvm: ReturnType<typeof makeEvmClient> | null = null;
const evmClient = () => (cachedEvm ??= makeEvmClient());

// A public endpoint sometimes refuses to simulate; the send is tried again before it counts as failed.
async function sendSolana(to: string, asset: string, amount: number): Promise<string> {
  let last: unknown;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      return await sendSolanaOnce(to, asset, amount);
    } catch (error) {
      last = error;
      await Bun.sleep(3_000 * (attempt + 1));
    }
  }
  throw last;
}
async function sendSolanaOnce(to: string, asset: string, amount: number) {
  const solana = solanaKeypair();
  const connection = solanaConnection();
  const recipient = new PublicKey(to);
  const transaction = new Transaction();
  if (asset === "SOL") transaction.add(SystemProgram.transfer({ fromPubkey: solana.publicKey, toPubkey: recipient, lamports: Math.round(amount * 1e9) }));
  else {
    const destination = await getOrCreateAssociatedTokenAccount(connection, solana, USDC.solana, recipient, true);
    transaction.add(createTransferInstruction(getAssociatedTokenAddressSync(USDC.solana, solana.publicKey), destination.address, solana.publicKey, Math.round(amount * 1e6)));
  }
  return sendAndConfirmTransaction(connection, transaction, [solana]);
}
const makePolygonClient = () => createWalletClient({ account: account(), chain: polygon, transport: http(secret("POLYGON_RPC") ?? "https://polygon-bor-rpc.publicnode.com") });
let cachedPolygon: ReturnType<typeof makePolygonClient> | null = null;
const polygonClient = () => (cachedPolygon ??= makePolygonClient());
const sendBase = (to: `0x${string}`, asset: string, amount: number) =>
  asset === "ETH"
    ? evmClient().sendTransaction({ to, value: parseEther(String(amount)) })
    : evmClient().writeContract({ address: USDC.base, abi: [{ name: "transfer", type: "function", stateMutability: "nonpayable", inputs: [{ name: "to", type: "address" }, { name: "value", type: "uint256" }], outputs: [{ type: "bool" }] }], functionName: "transfer", args: [to, parseUnits(amount.toFixed(6), 6)] });
const HYPERLIQUID_DOMAIN = { name: "HyperliquidSignTransaction", version: "1", chainId: 42161, verifyingContract: "0x0000000000000000000000000000000000000000" } as const;
const split = (signature: string) => ({ r: signature.slice(0, 66), s: `0x${signature.slice(66, 130)}`, v: Number.parseInt(signature.slice(130, 132), 16) });
// The treasury's Hyperliquid money can sit on the spot side, which the transfer between accounts
// does not draw on; this moves it to the perp side first.
async function toPerpSide(amount: number) {
  const nonce = Date.now();
  const action = { type: "usdClassTransfer", hyperliquidChain: "Mainnet", signatureChainId: "0xa4b1", amount: amount.toFixed(2), toPerp: true, nonce };
  const signature = await account().signTypedData({
    domain: HYPERLIQUID_DOMAIN,
    types: { "HyperliquidTransaction:UsdClassTransfer": [{ name: "hyperliquidChain", type: "string" }, { name: "amount", type: "string" }, { name: "toPerp", type: "bool" }, { name: "nonce", type: "uint64" }] },
    primaryType: "HyperliquidTransaction:UsdClassTransfer",
    message: { hyperliquidChain: "Mainnet", amount: action.amount, toPerp: true, nonce: BigInt(nonce) },
  });
  const answer = (await (await fetch("https://api.hyperliquid.xyz/exchange", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, nonce, signature: split(signature) }) })).json()) as { status: string };
  if (answer.status !== "ok") throw new Error(`Hyperliquid refused moving money to the perp side: ${JSON.stringify(answer).slice(0, 200)}`);
}
// Hyperliquid moves USDC between accounts on a signed request from the sender.
async function sendHyperliquid(to: string, amount: number): Promise<void> {
  try {
    await sendHyperliquidOnce(to, amount);
  } catch (error) {
    if (!/Insufficient balance for withdrawal/.test(String(error))) throw error;
    await toPerpSide(amount + 1);
    await Bun.sleep(2_000);
    await sendHyperliquidOnce(to, amount);
  }
}
async function sendHyperliquidOnce(to: string, amount: number) {
  const time = Date.now();
  const action = { type: "usdSend", hyperliquidChain: "Mainnet", signatureChainId: "0xa4b1", destination: to, amount: amount.toFixed(2), time };
  const signature = await account().signTypedData({
    domain: { name: "HyperliquidSignTransaction", version: "1", chainId: 42161, verifyingContract: "0x0000000000000000000000000000000000000000" },
    types: { "HyperliquidTransaction:UsdSend": [{ name: "hyperliquidChain", type: "string" }, { name: "destination", type: "string" }, { name: "amount", type: "string" }, { name: "time", type: "uint64" }] },
    primaryType: "HyperliquidTransaction:UsdSend",
    message: { hyperliquidChain: action.hyperliquidChain, destination: to, amount: action.amount, time: BigInt(time) },
  });
  const [r, s, v] = [signature.slice(0, 66), `0x${signature.slice(66, 130)}`, Number.parseInt(signature.slice(130, 132), 16)];
  const response = await fetch("https://api.hyperliquid.xyz/exchange", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, nonce: time, signature: { r, s, v } }) });
  const answer = (await response.json()) as { status: string; response?: unknown };
  if (answer.status !== "ok") throw new Error(`Hyperliquid refused the transfer: ${JSON.stringify(answer).slice(0, 200)}`);
}

const reads = (reading: Reading, wallets: Wallets) => read(reading, wallets);
// Brings one reading of an account up to `least` (with a little over, so fees do not undo it) and
// returns what the account holds afterwards. An account the treasury cannot reach, or a treasury
// that is short itself, leaves the reading where it was: the caller decides what that means.
export async function topUp(wallets: Wallets, reading: Reading, least: number): Promise<{ had: number; has: number; sent: number; problem: string | null }> {
  const had = await reads(reading, wallets);
  if (had >= least) return { had, has: had, sent: 0, problem: null };
  const amount = Math.ceil((least - had) * 1.05 * 1e4) / 1e4;
  // An account with several wallets is topped up where it already holds the most of what is short.
  const fullest = async (addresses: string[], of: (address: string) => Wallets) => (await Promise.all(addresses.map(async (address) => ({ address, has: await reads(reading, of(address)).catch(() => 0) })))).sort((a, b) => b.has - a.has)[0]?.address;
  try {
    if (reading.kind === "polymarket") return { had, has: had, sent: 0, problem: "the treasury does not fund Polymarket" };
    if (reading.kind === "hyperliquid") {
      const to = await fullest(perpAccounts(wallets), (address) => ({ solana: [], evm: [address] }));
      if (!to) return { had, has: had, sent: 0, problem: "the platform's Hyperliquid account is not known" };
      await sendHyperliquid(to, amount);
    } else if (reading.network === "solana") {
      const to = await fullest(wallets.solana, (address) => ({ solana: [address], evm: [] }));
      if (!to) return { had, has: had, sent: 0, problem: "the platform has no Solana wallet" };
      await sendSolana(to, reading.asset, amount);
    } else if (reading.network === "base") {
      const to = await fullest(wallets.evm, (address) => ({ solana: [], evm: [address] }));
      if (!to) return { had, has: had, sent: 0, problem: "the platform has no EVM wallet" };
      await sendBase(to as `0x${string}`, reading.asset, amount);
    } else if (reading.network === "polygon" && reading.asset === "POL") {
      const to = await fullest(wallets.evm, (address) => ({ solana: [], evm: [address] }));
      if (!to) return { had, has: had, sent: 0, problem: "the platform has no EVM wallet" };
      await polygonClient().sendTransaction({ to: to as `0x${string}`, value: parseEther(String(amount)) });
    } else return { had, has: had, sent: 0, problem: `the treasury does not fund ${reading.network}` };
  } catch (error) {
    return { had, has: had, sent: 0, problem: String(error).slice(0, 200) };
  }
  for (let waited = 0; waited < 30; waited++) {
    await Bun.sleep(2_000);
    const has = await reads(reading, wallets).catch(() => had);
    if (has >= least) return { had, has, sent: amount, problem: null };
  }
  return { had, has: await reads(reading, wallets), sent: amount, problem: "the transfer was sent but has not arrived" };
}

if (import.meta.main) {
  const wallets = treasury();
  console.log(`Solana  ${wallets.solana[0]}  USDC ${await held(wallets, "solana", "USDC")}  SOL ${await held(wallets, "solana", "SOL")}`);
  console.log(`EVM     ${wallets.evm[0]}  Base USDC ${await held(wallets, "base", "USDC")}  Base ETH ${await held(wallets, "base", "ETH")}  Polygon POL ${await held(wallets, "polygon", "POL")}  Hyperliquid ${await hyperliquid(wallets, "SOL", "equity")}`);
}
