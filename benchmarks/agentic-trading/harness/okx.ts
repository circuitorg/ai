// OKX's Agent Trade Kit, measured as its MCP server with market data only, driven by the fixed
// model. It needs no account: no key is loaded and write tools are switched off.
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { HELD_OUT_DIR, ROOT } from "../pipeline/paths";
import type { Adapter } from "./adapter";
import { DRIVER, driven } from "./driver";

export const OKX_VERSION = "1.5.1";
export const OKX_DIR = path.join(ROOT, ".tools", "okx");
const server = path.join(OKX_DIR, "node_modules", ".bin", "okx-trade-mcp");
// Its own home directory, so the server never reads an OKX key the owner has stored.
const home = path.join(HELD_OUT_DIR, "okx-home");
let client: Client | null = null;
async function connect() {
  mkdirSync(home, { recursive: true });
  client = new Client({ name: "agentic-trading", version: "0" });
  await client.connect(new StdioClientTransport({ command: server, args: ["--modules", "market", "--read-only", "--no-log"], env: { PATH: process.env.PATH ?? "", HOME: home }, stderr: "ignore" }));
  return client;
}

const driver = driven("OKX", connect);

export const okx: Adapter = {
  environment: `OKX trade MCP ${OKX_VERSION} (market, read-only), driven by ${DRIVER}`,
  concurrency: 2,
  blocked: async () => (existsSync(server) ? null : "OKX's tools are not installed: run `bun run tools`"),
  ask: driver.ask,
  close: async () => void (await client?.close()),
};
