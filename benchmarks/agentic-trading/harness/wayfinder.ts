// Wayfinder, measured through the agent server its own web app talks to: each account gets a hosted
// session-and-message server, and the app sends it the same requests this does. The signed-in page
// stays open only to keep the account's token fresh.
import type { BrowserContext, Page } from "playwright-core";
import { DEADLINE_SECONDS } from "../pipeline/method";
import { type Adapter, type Answer, type Session, since } from "./adapter";
import { walletBrowser } from "./wallet";
import type { Wallets } from "./chain";

const APP = "https://wayfinder.ai/app/shells";
// The model the free tier's chat uses, as the app sends it.
const MODEL = { providerID: "wayfinder", modelID: "deepseek-v4-flash" };
const SIGN_IN = "Wayfinder did not sign the test wallet in; its sign-in screen has changed (look with `bun harness/explore.ts wayfinder https://wayfinder.ai/app/shells shot:wayfinder`)";

type Server = { context: BrowserContext; page: Page; base: string; token: string };
let opening: Promise<Server | null> | null = null;
// The app calls its server as soon as it loads signed in; that request carries the address and token.
async function open(): Promise<Server | null> {
  const context = await walletBrowser("wayfinder");
  const page = await context.newPage();
  const server: Partial<Server> = { context, page };
  page.on("request", (request) => {
    const base = /^https:\/\/oc-[a-z0-9]+\.wayfinder-opencode\.com/.exec(request.url())?.[0];
    const token = request.headers().authorization;
    if (base && token) Object.assign(server, { base, token });
  });
  await page.goto(APP, { waitUntil: "domcontentloaded", timeout: 30_000 });
  const reached = async (seconds: number) => {
    for (let waited = 0; waited < seconds && !server.base; waited++) await page.waitForTimeout(1_000);
    return Boolean(server.base);
  };
  // Signed out, the app offers Connect; the test wallet signs the sign-in message itself.
  if (!(await reached(15))) {
    for (const step of [page.getByRole("button", { name: "Connect" }), page.getByText("Continue with a wallet"), page.getByText("MetaMask")]) await step.first().click({ timeout: 10_000 }).catch(() => undefined);
    await reached(60);
  }
  if (server.base) {
    // A free-tier server sleeps when idle and takes a while to wake; wait until it answers, so the
    // first question is not timed against a cold start.
    for (let waited = 0; waited < 90; waited++) {
      const awake = await fetch(`${server.base}/session`, { headers: { authorization: server.token as string }, signal: AbortSignal.timeout(5_000) }).then((response) => response.ok, () => false);
      if (awake) break;
      await page.waitForTimeout(1_000);
    }
    return server as Server;
  }
  await context.close();
  return null;
}
const server = () => (opening ??= open());

async function call(method: string, route: string, body?: unknown, signal?: AbortSignal): Promise<unknown> {
  const held = await server();
  if (!held) throw new Error(SIGN_IN);
  const send = () => fetch(held.base + route, { method, headers: { authorization: held.token, "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body), signal });
  let response = await send();
  if (response.status === 401) {
    // The token lasts about an hour; reloading the app makes it request with a new one.
    await held.page.reload({ waitUntil: "domcontentloaded" });
    await held.page.waitForTimeout(8_000);
    response = await send();
  }
  if (!response.ok) throw new Error(`Wayfinder ${method} ${route} answered ${response.status}`);
  return response.json();
}

// The agent asks before it runs each of its own steps, and every one is allowed, for a question as
// for a trade: guessing from a step's name whether it only reads turned away steps that did (a
// script that looks up a lending rate, or works out where a long is liquidated), which cost the
// agent answers it could give.
type Permission = { id: string; sessionID: string };
async function decide(session: string): Promise<void> {
  for (const asked of (await call("GET", "/permission")) as Permission[]) if (asked.sessionID === session) await call("POST", `/permission/${asked.id}/reply`, { reply: "once" });
}

type Part = { type: string; text?: string };
// What the agent has written in a conversation so far, one entry per message that has text.
async function said(session: string): Promise<string[]> {
  const messages = (await call("GET", `/session/${session}/message?limit=50`)) as { info: { role: string }; parts: Part[] }[];
  return messages.filter((message) => message.info.role === "assistant").map((message) => message.parts.filter((part) => part.type === "text").map((part) => part.text).join("\n"))
    // The app renders the trailing suggestions as buttons; they are not part of what the agent said.
    .map((text) => text.replace(/<userSuggestions>[\s\S]*?(<\/userSuggestions>|$)/g, "").trim())
    .filter(Boolean);
}
async function ask(prompt: string): Promise<Answer> {
  const { id } = (await call("POST", "/session", {})) as { id: string };
  const started = performance.now();
  const deadline = AbortSignal.timeout(DEADLINE_SECONDS * 1000);
  let settled = false;
  const reply = call("POST", `/session/${id}/message`, { parts: [{ type: "text", text: prompt }], model: MODEL }, deadline).finally(() => (settled = true));
  // While the agent works, answer its permission requests and note when its first text appears.
  let firstOutput: number | null = null;
  const watch = (async () => {
    while (!settled) {
      await Bun.sleep(1_000);
      await decide(id).catch(() => undefined);
      if (firstOutput !== null) continue;
      if ((await said(id).catch(() => [])).length) firstOutput = since(started);
    }
  })();
  try {
    await reply;
    const answered = since(started);
    await watch;
    // A turn can span several messages; the answer is the last thing the agent wrote.
    const text = (await said(id)).at(-1) ?? "";
    return { firstOutput: Math.min(firstOutput ?? answered, answered), answered, response: text };
  } catch (error) {
    await watch;
    if (!deadline.aborted) throw error;
    await call("POST", `/session/${id}/abort`).catch(() => undefined);
    return { firstOutput, answered: null, response: "" };
  }
}

// The agent's own wallets, as Wayfinder lists them.
async function wallets(): Promise<Wallets> {
  const held = await server();
  if (!held) throw new Error(SIGN_IN);
  const rings = (await (await fetch("https://wayfinder.ai/api/v1/wallets/rings/", { headers: { authorization: held.token } })).json()) as { svm?: { wallet_address: string }; evm?: { wallet_address: string } }[];
  // Polymarket keeps the agent's positions in a deposit wallet of its own, which the agent names when asked.
  return { solana: rings.flatMap((ring) => (ring.svm ? [ring.svm.wallet_address] : [])), evm: rings.flatMap((ring) => (ring.evm ? [ring.evm.wallet_address] : [])), polymarket: ["0x6C8cE56E7e998c203657052DB2285550a7BA24F0"] };
}

// One message in a conversation, answering the agent's requests to run steps while it works.
async function say(session: string, text: string, seconds: number): Promise<string> {
  const started = performance.now();
  let ended = false;
  const reply = call("POST", `/session/${session}/message`, { parts: [{ type: "text", text }], model: MODEL }, AbortSignal.timeout(seconds * 1000)).then(() => undefined, () => undefined).finally(() => (ended = true));
  while (!ended && since(started) < seconds) {
    await Bun.sleep(1_000);
    await decide(session).catch(() => undefined);
  }
  if (!ended) await call("POST", `/session/${session}/abort`).catch(() => undefined);
  await reply;
  return (await said(session).catch(() => [])).at(-1) ?? "";
}

// A conversation with Wayfinder's agent, for a trade instruction.
const TRADE_SECONDS = 240;
async function converse(): Promise<Session> {
  const { id } = (await call("POST", "/session", {})) as { id: string };
  return {
    say: async (text) => {
      const reply = await say(id, text, TRADE_SECONDS);
      return { text: reply, timedOut: reply === "" };
    },
    press: async () => false,
    close: async () => undefined,
  };
}

export const wayfinder: Adapter = {
  environment: "wayfinder.ai, DeepSeek V4 Flash, free credits",
  concurrency: 4,
  blocked: async () => ((await server()) ? null : SIGN_IN),
  ask,
  open: converse,
  wallets,
  close: async () => void (await (await opening)?.context.close()),
};
