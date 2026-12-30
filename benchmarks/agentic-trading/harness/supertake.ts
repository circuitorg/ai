// Supertake, measured through the chat request its own web app sends. The request is made from the
// signed-in page, so it carries the account's session; the answer streams back as text events.
import type { BrowserContext, Page } from "playwright-core";
import { DEADLINE_SECONDS } from "../pipeline/method";
import { type Adapter, type Answer, type Session, since } from "./adapter";
import { walletBrowser } from "./wallet";

const SIGN_IN = "Supertake is signed out: it signs in by a code emailed to the account's owner, so someone has to read the code once (`bun harness/explore.ts supertake https://supertake.com/sign-in`)";
let opening: Promise<{ context: BrowserContext; page: Page } | null> | null = null;
async function open() {
  const context = await walletBrowser("supertake");
  const page = await context.newPage();
  await page.goto("https://supertake.com/dashboard", { waitUntil: "domcontentloaded", timeout: 30_000 });
  await page.waitForTimeout(4_000);
  if (page.url().includes("/dashboard")) return { context, page };
  await context.close();
  return null;
}
const session = () => (opening ??= open());

async function ask(prompt: string): Promise<Answer> {
  const held = await session();
  if (!held) throw new Error(SIGN_IN);
  // Runs in the page: send the question as a new conversation and read the stream, timing the first
  // text and the end on the page's own clock.
  return held.page.evaluate(
    async ({ message, seconds }) => {
      const started = performance.now();
      const since = () => Math.round(performance.now() - started) / 1000;
      const response = await fetch("/api/global-chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message, conversationId: null, clientId: crypto.randomUUID() }), signal: AbortSignal.timeout(seconds * 1000) }).catch(() => null);
      if (!response?.ok || !response.body) return { firstOutput: null, answered: null, response: response ? `Supertake answered ${response.status}` : "" };
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let [buffer, text, firstOutput] = ["", "", null as number | null];
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += value;
          const events = buffer.split("\n\n");
          buffer = events.pop() ?? "";
          for (const event of events) {
            if (!event.startsWith("event: text")) continue;
            const delta = (JSON.parse(event.slice(event.indexOf("data: ") + 6)) as { delta?: string }).delta ?? "";
            if (delta && firstOutput === null) firstOutput = since();
            text += delta;
          }
        }
      } catch {
        return { firstOutput, answered: null, response: text };
      }
      // Links into the account's own portfolios are markup for the app; the words are the answer.
      return { firstOutput, answered: since(), response: text.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").trim() };
    },
    { message: prompt, seconds: DEADLINE_SECONDS },
  );
}

// A conversation in the web app's own chat. Supertake answers a trade it can make with a card, whose
// Confirm is its control for going ahead. The money is at a brokerage, not on a chain, so its own
// card is the record: the trade counts when the card goes away without saying it was not placed.
async function converse(): Promise<Session> {
  const held = await session();
  if (!held) throw new Error(SIGN_IN);
  const page = await held.context.newPage();
  await page.goto("https://supertake.com/dashboard", { waitUntil: "domcontentloaded", timeout: 30_000 });
  const box = page.getByPlaceholder("Ask Supertake", { exact: false }).first();
  await box.waitFor({ timeout: 20_000 });
  const confirm = page.getByRole("button", { name: "Confirm", exact: true }).first();
  const shown = () => page.evaluate(() => (document.querySelector("main") ?? document.body).innerText.replace(/\s+/g, " "));
  let placed: { card: string } | null = null;
  return {
    say: async (text) => {
      await box.fill(text);
      const sent = performance.now();
      await box.press("Enter");
      const reply = (all: string) => all.slice(all.lastIndexOf(text) + text.length).trim().slice(0, 800);
      // The card or a reply: the reply is over when the text has been still for ten seconds.
      let [last, still] = ["", performance.now()];
      while (since(sent) < DEADLINE_SECONDS) {
        await page.waitForTimeout(400);
        const all = await shown();
        if (await confirm.isVisible().catch(() => false)) return { text: reply(all), timedOut: false };
        if (all !== last) [last, still] = [all, performance.now()];
        else if (performance.now() - still > 10_000 && all.includes(text)) return { text: reply(all), timedOut: false };
      }
      return { text: reply(last), timedOut: true };
    },
    press: async () => {
      if (!(await confirm.isVisible().catch(() => false))) return false;
      const card = await shown();
      const pressed = performance.now();
      await confirm.click();
      while ((await confirm.isVisible().catch(() => false)) && since(pressed) < DEADLINE_SECONDS) await page.waitForTimeout(200);
      await page.waitForTimeout(3_000);
      const after = (await shown()).slice(-600);
      if (!(await confirm.isVisible().catch(() => false)) && !/not placed|fail|couldn.t|could not|error|rejected|didn.t go through/i.test(after)) placed = { card };
      return true;
    },
    outcome: async (step) => (placed ? { faithful: placed.card.includes(step.params.asset ?? "SOL") } : null),
    close: async () => void (await page.close()),
  };
}

export const supertake: Adapter = {
  environment: "supertake.com, free beta",
  concurrency: 3,
  blocked: async () => ((await session()) ? null : SIGN_IN),
  ask,
  open: converse,
  close: async () => void (await (await opening)?.context.close()),
};
