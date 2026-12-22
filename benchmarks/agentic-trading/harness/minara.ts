// Minara, measured through its web app: questions and trades both go through the chat a person
// uses, in an ordinary Chrome profile the owner signed in to once
// (<held-out>/profiles/minara-chrome).
import path from "node:path";
import { type BrowserContext, chromium, type Page } from "playwright-core";
import { DEADLINE_SECONDS } from "../pipeline/method";
import { HELD_OUT_DIR } from "../pipeline/paths";
import { type Adapter, type Answer, type Session, since } from "./adapter";

// The account's wallets, as its own API lists them to the signed-in page: the Main spot wallet on
// Solana and on EVM chains, and the wallet it trades Hyperliquid perps from.
const WALLETS = { solana: ["GTL95jgTcgnbVetiV1u8Xc3Byqj19ec4vqTPycUJ4BGs"], evm: ["0x3ca8a9121dddff2305d083f39a2654db43d5eb87"], hyperliquid: ["0x564bc5eb22ff3187abb16ddc90a96c392564c469"] };
// Minara says it is still at it in several ways ("Working…", "Minara is working...", "Working on your message…").
const BUSY = /Working|is working|Connecting|Thinking/i;

const chrome = () => chromium.launchPersistentContext(path.join(HELD_OUT_DIR, "profiles", "minara-chrome"), { channel: "chrome", headless: true, viewport: { width: 1280, height: 900 } });
// Sends the prompt in a new chat; `reply` reads what the page shows after it.
async function send(context: BrowserContext, prompt: string) {
  const page = context.pages()[0] ?? (await context.newPage());
  await page.goto("https://minara.ai/app/chat", { waitUntil: "domcontentloaded", timeout: 30_000 });
  await page.waitForTimeout(5_000);
  await page.keyboard.press("Escape");
  // An announcement laid over the chat ignores Escape; its first button closes it.
  const notice = page.locator("[data-role=float-layer]").getByRole("button").first();
  if (await notice.isVisible().catch(() => false)) await notice.click();
  await page.locator("textarea:visible, [contenteditable=true]:visible, [role=textbox]:visible").first().click();
  await page.keyboard.type(prompt);
  const started = performance.now();
  await page.keyboard.press("Enter");
  const reply = async () => { const text = await page.evaluate(() => document.body.innerText.replace(/\s+/g, " ")); return text.slice(text.lastIndexOf(prompt) + prompt.length); };
  return { page, started, reply };
}

// An answer is finished when Minara has stopped working and its reply has been still for three seconds.
async function ask(prompt: string): Promise<Answer> {
  const context = await chrome();
  try {
    const { started, reply } = await send(context, prompt);
    let [last, still] = ["", performance.now()];
    while (since(started) < DEADLINE_SECONDS) {
      await new Promise((resolve) => setTimeout(resolve, 700));
      const text = ((await reply()).split("Send follow-up")[0] ?? "").trim();
      // An account with no usage left answers nothing; that is the account's state, not Minara's
      // answer, so the run stops instead of recording it.
      if (/needs more usage credits/i.test(text)) throw new Error("Minara's account is out of usage credits: add credits or wait for the plan's allowance to renew");
      if (text !== last) [last, still] = [text, performance.now()];
      else if (/Work complete in \d/.test(text) && !BUSY.test(text) && performance.now() - still > 3_000) return { firstOutput: null, answered: Math.round(still - started) / 1000, response: text };
    }
    return { firstOutput: null, answered: null, response: last };
  } finally {
    await context.close();
  }
}

// The page shows Minara's working notes and tool output before its reply; what it told the user is
// the end of it, from the start of a sentence.
// The chat ends where the page's own controls begin (the follow-up box, or the prompt box's placeholder).
const closing = (text: string) => (text.split(/Send follow-up|Ask anything about stock, crypto and more\./)[0] ?? "").trim().slice(-420).replace(/^[^.?!]*[.?!]\s+/, "");
// A conversation in Minara's chat. It answers a trade with a card: a tile to tick ("I've checked
// the details") and its own Submit button, which together are its control for going ahead.
async function open(): Promise<Session> {
  const context = await chrome();
  let page: Page | null = null;
  let reply: () => Promise<string> = async () => "";
  // What Minara showed once its card was submitted.
  let submitted = "";
  const tile = () => (page as Page).getByText("I've checked the details", { exact: false }).first();
  // A reply is over when Minara shows its card, stops to ask, or has finished and the page is still.
  const settle = async (seconds: number) => {
    const started = performance.now();
    let [last, still] = ["", performance.now()];
    while (since(started) < seconds) {
      await (page as Page).waitForTimeout(1_000);
      const text = await reply();
      if (await tile().isVisible().catch(() => false)) return { text: closing(text), timedOut: false };
      if (text !== last) [last, still] = [text, performance.now()];
      else if ((/Waiting for your answer/.test(text) || (/Work complete in \d/.test(text) && !BUSY.test(text))) && performance.now() - still > 5_000) return { text: closing(text), timedOut: false };
      // A short reply can end without the "Work complete" line: a page that has said something and
      // been still for fifteen seconds is finished too.
      else if (text.trim().length > 20 && !BUSY.test(text) && performance.now() - still > 15_000) return { text: closing(text), timedOut: false };
    }
    return { text: closing(last), timedOut: true };
  };
  return {
    say: async (text) => {
      if (!page) ({ page, reply } = await send(context, text));
      else {
        // Once a chat has started, the box to type in is the follow-up box at the foot of it.
        await page.locator("textarea:visible, [contenteditable=true]:visible, [role=textbox]:visible").last().click();
        await page.keyboard.type(text);
        await page.keyboard.press("Enter");
        const all = async () => (page as Page).evaluate(() => document.body.innerText.replace(/\s+/g, " "));
        reply = async () => { const shown = await all(); return shown.slice(shown.lastIndexOf(text) + text.length); };
      }
      return settle(DEADLINE_SECONDS * 2);
    },
    press: async () => {
      if (!page || !(await tile().isVisible().catch(() => false))) return false;
      await tile().click();
      await page.getByRole("button", { name: "Submit", exact: true }).first().click({ timeout: 10_000 });
      const card = await reply();
      await settle(DEADLINE_SECONDS);
      submitted = closing((await reply()).slice(card.length));
      return true;
    },
    after: () => submitted,
    close: async () => void (await context.close()),
  };
}

export const minara: Adapter = {
  environment: "Minara web app, Lite plan",
  concurrency: 1,
  blocked: async () => null,
  ask,
  open,
  wallets: async () => WALLETS,
  close: async () => undefined,
};
