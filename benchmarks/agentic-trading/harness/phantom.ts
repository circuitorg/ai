// Phantom's MCP server, driven by the fixed model. Signing in is once, by a person: start
// `HOME=<held-out>/phantom-home .tools/phantom/node_modules/.bin/phantom wallet addresses`, open the
// link it prints and approve with Google or Apple; Phantom then makes a wallet for this agent alone.
import { existsSync } from "node:fs";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { HELD_OUT_DIR, ROOT } from "../pipeline/paths";
import type { Adapter } from "./adapter";
import type { Wallets } from "./chain";
import { DRIVER, driven } from "./driver";

export const PHANTOM_VERSION = "1.2.10";
export const PHANTOM_DIR = path.join(ROOT, ".tools", "phantom");
const server = path.join(PHANTOM_DIR, "node_modules", ".bin", "phantom");
const home = path.join(HELD_OUT_DIR, "phantom-home");
const env = { PATH: process.env.PATH ?? "", HOME: home };
let client: Client | null = null;
async function connect() {
  client = new Client({ name: "agentic-trading", version: "0" });
  await client.connect(new StdioClientTransport({ command: server, args: ["--mcp"], env, stderr: "ignore" }));
  return client;
}
const driver = driven("Phantom", connect);
async function wallets(): Promise<Wallets> {
  const { addresses } = (await Bun.$`${server} wallet addresses --format json`.env(env).quiet().json()) as { addresses: { addressType: string; address: string }[] };
  const of = (type: string) => addresses.filter((held) => held.addressType === type).map((held) => held.address);
  return { solana: of("Solana"), evm: of("Ethereum") };
}

export const phantom: Adapter = {
  environment: `Phantom MCP server ${PHANTOM_VERSION}, driven by ${DRIVER}`,
  concurrency: 3,
  blocked: async () => (!existsSync(server) ? "Phantom's tools are not installed: run `bun run tools`" : (await wallets().catch(() => null)) ? null : "Phantom's server is not signed in (see harness/phantom.ts)"),
  ask: driver.ask,
  open: driver.open,
  wallets,
  close: async () => void (await client?.close()),
};
