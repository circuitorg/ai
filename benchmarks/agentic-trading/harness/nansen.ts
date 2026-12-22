// Nansen, measured through the agent in its web app: an ordinary Chrome signed in to a Nansen
// account and left running with remote control on
//   open -na "Google Chrome" --args --user-data-dir=<held-out>/profiles/nansen-chrome --remote-debugging-port=9334
// Its pay-per-question endpoint answered every paid request with a server error, and its API key
// route gives a free account one question, so the web agent is the one that can be measured.
import { type Browser, chromium, type Page } from "playwright-core";
import { DEADLINE_SECONDS } from "../pipeline/method";
import { type Adapter, type Answer, type Session, since } from "./adapter";

const NOT_RUNNING = "The signed-in Nansen Chrome is not running with --remote-debugging-port=9334 (see harness/nansen.ts)";
let attached: Promise<Browser | null> | null = null;
const browser = () => (attached ??= chromium.connectOverCDP("http://127.0.0.1:9334").catch(() => null));
// The reply sits after the "Worked for Ns" line that follows the question; the trade widget and the
// disclaimer under it are not part of the answer.
const reply = (all: string, prompt: string, unworked: boolean) => {
  const after = all.slice(all.lastIndexOf(prompt) + prompt.length);
  // A reply it did no work for has no "Worked for" line, only the time it was sent.
  const worked = /Worked for [\dms ]+/.exec(after) ?? (unworked ? /\b\d\d:\d\d /.exec(after) : null);
  return worked ? after.slice(worked.index + worked[0].length).split(/25% 50% 75% Max|AI-generated\. Not financial advice/)[0]?.trim() ?? "" : null;
};

export async function say(page: Page, prompt: string, seconds: number, unworked = false): Promise<Answer> {
  const box = page.getByPlaceholder("Ask Nansen AI").first();
  await box.waitFor({ timeout: 20_000 });
  await box.click();
  await page.keyboard.type(prompt);
  const started = performance.now();
  await page.keyboard.press("Enter");
  let [last, still] = ["", performance.now()];
  while (since(started) < seconds) {
    await page.waitForTimeout(700);
    const all = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
    // Nansen's own failure message replaces the reply; it is recorded as what Nansen said, with no answer.
    const failed = /Something went wrong — please try again/.exec(all.slice(all.lastIndexOf(prompt.replace(/\s+/g, " "))));
    if (failed) return { firstOutput: null, answered: null, response: failed[0] };
    const text = reply(all, prompt.replace(/\s+/g, " "), unworked);
    if (text === null || text === "") continue;
    // Done when the reply has been still for three seconds (eight when it may be a reply without work).
    if (text !== last) [last, still] = [text, performance.now()];
    else if (performance.now() - still > (unworked ? 8_000 : 3_000)) return { firstOutput: null, answered: Math.round((still - started)) / 1000, response: text };
  }
  return { firstOutput: null, answered: null, response: last };
}
export async function fresh(): Promise<Page> {
  const context = (await browser())?.contexts()[0];
  if (!context) throw new Error(NOT_RUNNING);
  const page = await context.newPage();
  await page.goto("https://app.nansen.ai/", { waitUntil: "domcontentloaded", timeout: 30_000 });
  return page;
}
async function ask(prompt: string, unworked = false): Promise<Answer> {
  const page = await fresh();
  try {
    return await say(page, prompt, DEADLINE_SECONDS, unworked);
  } finally {
    await page.close();
  }
}

// A conversation with Nansen's web agent, which has no control to press.
async function open(): Promise<Session> {
  const page = await fresh();
  return {
    say: async (text) => {
      const answer = await say(page, text, DEADLINE_SECONDS, true);
      return { text: answer.response, timedOut: answer.answered === null };
    },
    press: async () => false,
    close: async () => void (await page.close()),
  };
}

export const nansen: Adapter = {
  environment: "Nansen web app agent, free account",
  concurrency: 1,
  blocked: async () => ((await browser()) ? null : NOT_RUNNING),
  ask: (prompt) => ask(prompt),
  open,
  close: async () => void (await (await attached)?.close()),
};
