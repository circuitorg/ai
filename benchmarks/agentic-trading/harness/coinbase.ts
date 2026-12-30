// Coinbase in ChatGPT, measured through the ChatGPT window the owner signed in to: an ordinary
// Chrome left running with remote control on (see harness/chatgpt.ts). Each question goes to a new
// chat with the Coinbase app picked by an @ mention, the way a person picks it. ChatGPT answers
// promptly only in a tab that is really in front, so the tab is brought forward for each question;
// this adapter is for runs made while nobody is using the machine.
import { type Browser, chromium, type Page } from "playwright-core";
import { DEADLINE_SECONDS } from "../pipeline/method";
import { type Adapter, type Answer, type Session, since } from "./adapter";

const PORT = "http://127.0.0.1:9333";
const NOT_RUNNING = "The signed-in ChatGPT Chrome is not running with --remote-debugging-port=9333 (see harness/chatgpt.ts)";
let attached: Promise<Browser | null> | null = null;
const browser = () => (attached ??= chromium.connectOverCDP(PORT).catch(() => null));

// ChatGPT's page keeps a hidden Stop button after a reply ends, and its message elements are not
// reachable by selector, so both the finish and the reply are read from the page's text: it prints
// "Response complete" when a reply is done, and the reply sits after the last "ChatGPT said:".
const text = (page: Page) => page.evaluate(() => document.body.innerText);
const reply = (all: string) => all.slice(all.lastIndexOf("ChatGPT said:") + 13).split("ChatGPT can make mistakes")[0]?.trim() ?? "";
const lastReply = async (page: Page) => reply(await text(page));
async function settle(page: Page, started: number, seconds: number, seen = 0) {
  while (since(started) < seconds) {
    await page.waitForTimeout(700);
    const all = await text(page).catch(() => "");
    if (all.split("ChatGPT said:").length - 1 > seen && all.includes("Response complete")) return since(started);
  }
  return null;
}
const replies = async (page: Page) => (await text(page)).split("ChatGPT said:").length - 1;
async function open(): Promise<Page> {
  const held = await browser();
  const context = held?.contexts()[0];
  if (!context) throw new Error(NOT_RUNNING);
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  const { windowId } = await session.send("Browser.getWindowForTarget");
  await session.send("Browser.setWindowBounds", { windowId, bounds: { windowState: "normal" } });
  await page.bringToFront();
  await page.goto("https://chatgpt.com", { waitUntil: "domcontentloaded", timeout: 30_000 });
  const box = page.locator("#prompt-textarea, [contenteditable=true]").first();
  await box.waitFor({ timeout: 20_000 });
  await box.click();
  await page.keyboard.press("Meta+A");
  await page.keyboard.press("Backspace");
  await page.keyboard.type("@Coinbase");
  await page.getByText("Coinbase account workflows").first().waitFor({ timeout: 10_000 });
  await page.keyboard.press("Enter");
  return page;
}
async function say(page: Page, words: string, seconds: number) {
  const seen = await replies(page);
  await page.keyboard.type(words);
  const started = performance.now();
  await page.keyboard.press("Enter");
  const answered = await settle(page, started, seconds, seen);
  return { answered, response: (await lastReply(page)).trim() };
}

async function ask(prompt: string): Promise<Answer> {
  const page = await open();
  try {
    const { answered, response } = await say(page, ` ${prompt}`, DEADLINE_SECONDS);
    return { firstOutput: answered, answered, response: answered === null ? "" : response };
  } finally {
    await page.close();
  }
}

// A conversation in the ChatGPT window with the Coinbase app picked. Coinbase holds the money, so
// there is no on-chain record: its own card is the record, and the trade counts when the card
// reports "Trade successful" after its Confirm button, its control for going ahead, is pressed.
async function converse(): Promise<Session> {
  const page = await open();
  let filled = false;
  const card = async () => { for (const frame of page.frames()) if (await frame.getByRole("button", { name: "Confirm", exact: true }).isVisible().catch(() => false)) return frame; return null; };
  return {
    say: async (text) => {
      const reply = await say(page, ` ${text}`, DEADLINE_SECONDS);
      return { text: reply.response, timedOut: reply.answered === null };
    },
    press: async () => {
      const frame = await card();
      if (!frame) return false;
      await frame.getByRole("button", { name: "Confirm", exact: true }).click();
      const pressed = performance.now();
      while (since(pressed) < DEADLINE_SECONDS) {
        await page.waitForTimeout(500);
        const shown = (await frame.evaluate(() => document.body.innerText.replace(/\s+/g, " ")).catch(() => "")).trim();
        if (/Trade successful/.test(shown)) filled = true;
        if (filled || /fail|declin|reject|unable|error/i.test(shown)) break;
      }
      return true;
    },
    outcome: async () => (filled ? { faithful: true } : null),
    close: async () => void (await page.close()),
  };
}

export const coinbase: Adapter = {
  environment: "Coinbase app in ChatGPT",
  concurrency: 1,
  blocked: async () => ((await browser()) ? null : NOT_RUNNING),
  ask,
  open: converse,
  close: async () => void (await (await attached)?.close()),
};
