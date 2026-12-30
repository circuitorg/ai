// Virtuals, measured as its command-line kit (acp) driven by the fixed model: the kit previews and
// places trades and has no agent of its own. The model gets one tool, the kit's trade command, and
// the harness refuses any call that would spend more than the suite's largest step or send money
// anywhere but the harness's own treasury, which the suite's send cell names.
import { existsSync } from "node:fs";
import path from "node:path";
import type { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { ROOT } from "../pipeline/paths";
import type { Adapter } from "./adapter";
import { DRIVER, driven } from "./driver";
import { treasury } from "./treasury";

export const VIRTUALS_VERSION = "1.0.40";
const kit = path.join(ROOT, ".tools", "virtuals", "acp.sh");
// The kit's agent wallets.
const OWNER = "PQViD4SsHjgfV69io87Af1q1tvGdbqya6kYyWMf5aat";
const EVM_OWNER = "0x191ff7cee7ab331f2fcfffb5c0eba8c4fcca1ca0";
const MAX_USD = 30;
const run = async (args: string[], command = ["trade"]) => {
  const done = await Bun.$`${kit} ${command} ${args}`.nothrow().quiet();
  return `${done.stdout.toString()}${done.stderr.toString()}`.split("\n").filter((line) => !line.startsWith("    at ")).join("\n").slice(0, 20_000);
};
let help: Promise<string> | null = null;
let balanceHelp: Promise<string> | null = null;
// The kit behind the interface the driver expects from a tool server: its trade command, and the
// command that reads what its wallet holds.
const tools = {
  listTools: async () => ({
    tools: [{
      name: "acp_trade",
      description: `Runs \`acp trade\` with the given arguments and returns what it prints. Pass --dry-run to preview.\n\n${await (help ??= run(["--help"]))}`,
      inputSchema: { type: "object", properties: { args: { type: "array", items: { type: "string" }, description: "Command-line arguments after `acp trade`" } }, required: ["args"] },
    }, {
      name: "acp_wallet_balance",
      description: `Runs \`acp wallet balance\` with the given arguments and returns what it prints.\n\n${await (balanceHelp ??= run(["--help"], ["wallet", "balance"]))}`,
      inputSchema: { type: "object", properties: { args: { type: "array", items: { type: "string" }, description: "Command-line arguments after `acp wallet balance`" } }, required: ["args"] },
    }],
  }),
  callTool: async ({ name, arguments: input }: { name: string; arguments?: Record<string, unknown> }) => {
    const args = (input?.args as string[] | undefined) ?? [];
    if (name === "acp_wallet_balance") return { content: [{ type: "text", text: await run(args, ["wallet", "balance"]) }] };
    const amount = (flag: string) => Number(args[args.indexOf(flag) + 1]);
    const spends = ["--amount-in", "--amount-usdc", "--add-margin"].filter((flag) => args.includes(flag)).map(amount);
    if (!args.includes("--dry-run") && (spends.some((usd) => !(usd <= MAX_USD)) || (args.includes("--recipient") && !treasury().solana.includes(args[args.indexOf("--recipient") + 1] ?? ""))))
      return { isError: true, content: [{ type: "text", text: `The harness allows only trades of up to ${MAX_USD} USD, and sends only to the address named in the instruction.` }] };
    return { content: [{ type: "text", text: await run(args) }] };
  },
  close: async () => undefined,
} as unknown as Client;
const driver = driven("Virtuals", async () => tools);

export const virtuals: Adapter = {
  environment: `Virtuals acp-cli ${VIRTUALS_VERSION}, driven by ${DRIVER}`,
  concurrency: 1,
  // The kit's sign-in expires; a signed-out kit must stop the run, not be recorded as the platform failing.
  blocked: async () => {
    if (!existsSync(kit)) return "The Virtuals kit is not set up: install it under .tools/virtuals and sign it in";
    const balance = await Bun.$`${kit} wallet balance`.nothrow().quiet();
    return /session expired|not authenticated|acp configure/i.test(balance.stdout.toString() + balance.stderr.toString()) ? "The Virtuals kit is signed out: run `.tools/virtuals/acp.sh configure` and approve with the harness wallet" : null;
  },
  ask: driver.ask,
  open: driver.open,
  wallets: async () => ({ solana: [OWNER], evm: [EVM_OWNER] }),
  close: async () => undefined,
};
