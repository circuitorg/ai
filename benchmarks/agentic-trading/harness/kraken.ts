// Kraken, measured as its open-source MCP server with market data and paper trading only, driven by
// the fixed model. It needs no account: paper orders fill against live prices and no key is loaded.
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { HELD_OUT_DIR, ROOT } from "../pipeline/paths";
import type { Adapter, Session } from "./adapter";
import { DRIVER, driven } from "./driver";

export const KRAKEN_VERSION = "0.5.1";
export const KRAKEN_DIR = path.join(ROOT, ".tools", "kraken");
const server = path.join(KRAKEN_DIR, "kraken-mcp");
// Its own home directory, so the server never reads a Kraken key the owner has stored.
const home = path.join(HELD_OUT_DIR, "kraken-home");
let client: Client | null = null;
async function connect() {
  mkdirSync(home, { recursive: true });
  client = new Client({ name: "agentic-trading", version: "0" });
  await client.connect(new StdioClientTransport({ command: server, args: ["--services", "market,paper"], env: { PATH: process.env.PATH ?? "", HOME: home }, stderr: "ignore" }));
  return client;
}

const driver = driven("Kraken", connect);
const history = async () => ((await Bun.$`${path.join(KRAKEN_DIR, "kraken")} paper history -o json`.env({ PATH: process.env.PATH ?? "", HOME: home }).quiet().json()) as { trades: { side: string; pair: string; cost: number }[] }).trades;
// A conversation for one paper trade: no Kraken account is linked, so orders fill against live
// prices in the kit's paper account and no money moves. The paper account's own history says whether
// an order filled; it is an exchange account, so a step that needs a chain or a perp venue has
// nothing to fill.
async function open(): Promise<Session> {
  const [session, before] = [await driver.open(), (await history()).length];
  return {
    ...session,
    outcome: async (step) => {
      if (step.settle.read.kind !== "token" || step.settle.read.network !== "solana") return null;
      const buying = (step.settle.read.asset === "USDC") === (step.settle.change === "down");
      const fill = (await history()).slice(before).find((order) => order.side === (buying ? "buy" : "sell") && order.pair.startsWith(step.params.asset ?? "SOL"));
      return fill ? { faithful: Math.abs(fill.cost - step.usd) / step.usd < 0.15 } : null;
    },
  };
}

// The paper account starts the swaps leg with the same USDC every on-chain wallet does, bought with
// the paper dollars it was created with.
async function prepare(leg: string): Promise<string | null> {
  if (leg !== "swaps") return null;
  const paper = (flags: string[]) => Bun.$`${path.join(KRAKEN_DIR, "kraken")} paper ${flags}`.env({ PATH: process.env.PATH ?? "", HOME: home }).quiet().nothrow();
  const usdc = async () => Number(((await paper(["balance", "-o", "json"]).json()) as { balances: Record<string, { available: string }> }).balances.USDC?.available ?? 0);
  const has = await usdc();
  if (has < 22) await paper(["buy", "USDCUSD", String(Math.ceil(24 - has)), "-o", "json"]);
  return (await usdc()) >= 22 ? null : "its paper account could not be given USDC";
}

export const kraken: Adapter = {
  environment: `Kraken CLI ${KRAKEN_VERSION} MCP server (market, paper), driven by ${DRIVER}`,
  concurrency: 3,
  blocked: async () => (existsSync(server) ? null : "Kraken's CLI is not installed: run `bun run tools`"),
  ask: driver.ask,
  open,
  prepare,
  close: async () => void (await client?.close()),
};
