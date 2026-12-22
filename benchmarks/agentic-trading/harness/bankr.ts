// Bankr, measured through its Agent API: submit a prompt, then poll the job until it ends. The key
// should be a read-only one while only research is measured, so no prompt can move funds.
import { DEADLINE_SECONDS } from "../pipeline/method";
import { type Adapter, type Answer, type Session, since } from "./adapter";
import type { Wallets } from "./chain";
import { secret } from "./secrets";

const API = "https://api.bankr.bot";
const NEEDS_KEY = "Bankr needs an API key: create a read-only key with the Agent API on at bankr.bot/api-keys and set BANKR_API_KEY (environment or secrets.json)";
type Job = { status: "pending" | "processing" | "completed" | "failed" | "cancelled"; response?: string; error?: string };

async function call(method: string, route: string, body?: unknown): Promise<unknown> {
  const response = await fetch(API + route, { method, headers: { "x-api-key": secret("BANKR_API_KEY") ?? "", "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
  if (response.status === 401 || response.status === 403) {
    const refusal = await response.text();
    // A working key on an account with no plan is refused with its own code.
    if (refusal.includes("subscription_required")) throw new Error("Bankr's API needs Bankr Club ($20 a month) or LLM credits on the account that owns the key");
    throw new Error(`${NEEDS_KEY} (Bankr answered ${response.status}: ${refusal.slice(0, 200)})`);
  }
  if (response.status === 429) throw new Error(`Bankr's daily message limit is used up: ${(await response.text()).slice(0, 200)}`);
  if (!response.ok) throw new Error(`Bankr ${method} ${route} answered ${response.status}`);
  return response.json();
}

async function ask(prompt: string, thread?: string): Promise<Answer & { thread?: string }> {
  const started = performance.now();
  const { jobId, threadId } = (await call("POST", "/agent/prompt", thread ? { prompt, threadId: thread } : { prompt })) as { jobId: string; threadId?: string };
  while (since(started) < DEADLINE_SECONDS) {
    await Bun.sleep(1_000);
    const job = (await call("GET", `/agent/job/${jobId}`)) as Job;
    if (job.status === "completed") return { firstOutput: since(started), answered: since(started), response: (job.response ?? "").trim(), thread: threadId };
    // An account that cannot pay for the model it is set to use fails every job; that is the
    // account's setup, not an answer, so the run stops instead of recording it.
    if (job.status === "failed" && /LLM credits|Max Mode|subscription/i.test(job.error ?? "")) throw new Error(`Bankr refused the prompt: ${job.error}`);
    if (job.status === "failed" || job.status === "cancelled") return { firstOutput: null, answered: null, response: job.error ?? job.status };
  }
  await call("POST", `/agent/job/${jobId}/cancel`).catch(() => undefined);
  return { firstOutput: null, answered: null, response: "" };
}

// A conversation in one Bankr thread. Bankr has no control to press.
async function open(): Promise<Session> {
  let thread: string | undefined;
  return {
    say: async (text) => {
      const answer = await ask(text, thread);
      thread = answer.thread ?? thread;
      return { text: answer.response, timedOut: answer.answered === null };
    },
    press: async () => false,
    close: async () => undefined,
  };
}
async function wallets(): Promise<Wallets> {
  const held = ((await call("GET", "/wallet/me")) as { wallets: { chain: string; address: string }[] }).wallets;
  // Polymarket keeps Bankr's positions in a deposit wallet of its own, which Bankr names when asked.
  return { solana: held.filter((wallet) => wallet.chain === "solana").map((wallet) => wallet.address), evm: held.filter((wallet) => wallet.chain !== "solana").map((wallet) => wallet.address), polymarket: ["0x87E3006070Bb2219B98f57308660Da8194F2639A"] };
}

export const bankr: Adapter = {
  environment: "Bankr Agent API",
  concurrency: 3,
  blocked: async () => (secret("BANKR_API_KEY") ? null : NEEDS_KEY),
  ask,
  open,
  wallets,
  close: async () => undefined,
};
