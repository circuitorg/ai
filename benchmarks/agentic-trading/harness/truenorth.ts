// TrueNorth, measured in its own web app: the question goes into the agent panel, and the answer and
// its timing are read from the messages the app's agent socket carries, not from the page.
import type { BrowserContext, Page } from "playwright-core";
import { DEADLINE_SECONDS } from "../pipeline/method";
import { type Adapter, type Answer, type Session, since } from "./adapter";
import { address, code } from "./inbox";
import { account, walletBrowser } from "./wallet";

const APP = "https://app.truenorth.xyz";
const SIGN_IN = "TrueNorth did not sign the test inbox in; its sign-in screen has changed (look with `bun harness/explore.ts truenorth https://app.truenorth.xyz shot:truenorth`)";
let opening: Promise<BrowserContext> | null = null;
const browser = () => (opening ??= walletBrowser("truenorth"));

// Signed out, the app lands on the marketing site, whose Trade button opens sign-in by emailed code.
export async function signIn(page: Page) {
  await page.getByRole("button", { name: "Reject" }).first().click({ timeout: 3_000 }).catch(() => undefined);
  await page.getByText("Trade", { exact: true }).first().click({ timeout: 10_000 });
  await page.getByPlaceholder("Enter your email").fill(await address());
  const sent = Date.now();
  await page.getByText("Submit", { exact: true }).click();
  const digits = await code(sent);
  await page.locator("input:visible").first().click();
  await page.keyboard.type(digits, { delay: 50 });
  await page.waitForTimeout(8_000);
  await page.goto(APP, { waitUntil: "domcontentloaded", timeout: 30_000 });
}

type Frame = { ch?: string; data?: { result?: { stopReason?: string }; params?: { update?: { sessionUpdate?: string; partId?: string; content?: { text?: string } } } } };
// A fresh page is a fresh conversation. The app opens its agent socket as the page loads, so the
// listener goes on first. The prompt box only exists when the account is signed in.
async function conversation(read: (frame: Frame) => void = () => undefined) {
  const page = await (await browser()).newPage();
  page.on("websocket", (socket) =>
    socket.on("framereceived", ({ payload }) => {
      try {
        read(JSON.parse(String(payload)) as Frame);
      } catch {
        // Not a JSON frame, so not the agent's.
      }
    }),
  );
  await page.goto(APP, { waitUntil: "domcontentloaded", timeout: 30_000 });
  const box = page.locator("[contenteditable=true]").last();
  const ready = async () => {
    for (let waited = 0; waited < 20; waited++) {
      await page.getByRole("button", { name: "Skip" }).first().click({ timeout: 500 }).catch(() => undefined);
      if (await box.isVisible().catch(() => false)) return true;
      await page.waitForTimeout(1_000);
    }
    return false;
  };
  if ((await ready()) || ((await signIn(page).then(() => true, () => false)) && (await ready()))) return { page, box };
  await page.close();
  return null;
}

// The app marks up asset names for its own rendering: <Token token_address="aave">AAVE</Token>, or
// the tag alone. The answer is the name inside, or the asset the tag points at.
const plain = (text: string) =>
  text
    .replace(/<Token\b[^>]*?token_address="([^"]*)"[^>]*?(?:\/>|>([^<]*)<\/Token>)/g, (_tag, asset: string, name?: string) => name?.trim() || asset)
    .replace(/<[^>]+>/g, "")
    .trim();

// One page is one conversation. Each message's reply is read from the agent socket: it writes in
// parts, working notes first and the answer last, each ending with a snapshot of its whole text.
async function talk() {
  let started = 0;
  let parts = new Map<string, { first: number; text: string }>();
  let finish: () => void = () => undefined;
  const open = await conversation((frame) => {
    if (frame.ch !== "acp" || !started) return;
    const update = frame.data?.params?.update;
    const text = update?.content?.text;
    if (update?.partId && text) {
      const part = parts.get(update.partId) ?? { first: since(started), text: "" };
      part.text = update.sessionUpdate === "agent_message_snapshot" ? text : update.sessionUpdate === "agent_message_chunk" ? part.text + text : part.text;
      parts.set(update.partId, part);
    }
    if (frame.data?.result?.stopReason) finish();
  });
  if (!open) return null;
  const { page, box } = open;
  await page.waitForTimeout(3_000); // the panel takes input before its session is ready
  return {
    send: async (text: string): Promise<Answer> => {
      parts = new Map();
      const { promise: finished, resolve } = Promise.withResolvers<void>();
      finish = resolve;
      await box.fill(text);
      started = performance.now();
      await box.press("Enter");
      const done = await Promise.race([finished.then(() => true), Bun.sleep(DEADLINE_SECONDS * 1000).then(() => false)]);
      const answer = [...parts.values()].at(-1);
      // An account with no credits left answers nothing; that is the account's state, not
      // TrueNorth's answer, so the run stops instead of recording it.
      if (!answer && (await page.getByText("run out of credits").first().isVisible().catch(() => false))) throw new Error("TrueNorth's account is out of credits: upgrade its plan or wait for the free credits to renew");
      return { firstOutput: answer?.first ?? null, answered: done ? since(started) : null, response: plain(answer?.text ?? "") };
    },
    close: () => page.close(),
  };
}
async function ask(prompt: string): Promise<Answer> {
  // One page that fails to load its prompt box, among several open at once, is a slow page and not
  // a signed-out account (`blocked` checks that before the run), so it counts as no answer.
  const chat = await talk();
  if (!chat) return { firstOutput: null, answered: null, response: "" };
  try {
    return await chat.send(prompt);
  } finally {
    await chat.close();
  }
}
// A conversation for one trade instruction. TrueNorth's agent has no control to press: when it
// prepares an order, the user submits it in the order form, which is not the agent trading.
async function converse(): Promise<Session> {
  const chat = await talk();
  return {
    say: async (text) => {
      const answer = chat ? await chat.send(text) : null;
      return { text: answer?.response ?? "", timedOut: !answer || answer.answered === null };
    },
    press: async () => false,
    close: async () => void (await chat?.close()),
  };
}

export const truenorth: Adapter = {
  environment: "app.truenorth.xyz, free credits",
  concurrency: 3,
  blocked: async () => {
    const open = await conversation();
    await open?.page.close();
    return open ? null : SIGN_IN;
  },
  ask,
  open: converse,
  wallets: async () => ({ solana: [], evm: [account().address] }),
  close: async () => void (await (await opening)?.close()),
};
