// Records the qualitative samples: a screenshot of each product's own interface answering the same
// prompts, one research question and two trade instructions. A trade is never confirmed, so none is
// placed.
//   bun harness/screenshot.ts <agent> [prompt...]     prompts: perp, lend, predict, research; default all
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { type BrowserContext, chromium, type Locator, type Page } from "playwright-core";
import { HELD_OUT_DIR, ROOT } from "../pipeline/paths";
import type { Sample } from "../pipeline/schema";
import { ENVIRONMENT } from "./circuit";
import { PROMPTS } from "./screenshot-prompts";
import { walletBrowser } from "./wallet";

type PromptId = keyof typeof PROMPTS;
type Clip = { x: number; y: number; width: number; height: number };
// How to reach one product's prompt box: open a signed-in browser, start a fresh conversation, and
// say where the prompt goes and which part of the window is the conversation.
type Flow = {
  environment: string;
  context: () => Promise<BrowserContext>;
  fresh: (page: Page) => Promise<void>;
  box: (page: Page) => Locator;
  clip?: Clip;
  // What the page shows when the reply is finished, for products that say so; without it the
  // recorder waits for the page to go quiet.
  done?: RegExp;
  // What the page shows while it is still working, which overrides `done`.
  busy?: RegExp;
  // Runs on every poll while the product works, for products that stop to ask before each step.
  during?: (page: Page) => Promise<void>;
};

const FLOWS: Record<string, Flow> = {
  // Circuit's web app, signed in with the CLI's saved session; the permit stays in memory.
  circuit: {
    environment: ENVIRONMENT === "production" ? "app.circuit.org" : `app.${ENVIRONMENT}.circuit.org`,
    context: async () => {
      const permit = (await Bun.$`circuit auth token --env ${ENVIRONMENT}`.quiet().text()).trim();
      const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH?.trim() || undefined });
      const context = await browser.newContext({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 2 });
      await context.addInitScript(`Object.defineProperty(globalThis, Symbol.for("circuit.headlessCredential"), { configurable: true, set: (inject) => inject({ permit: ${JSON.stringify(permit)} }) });`);
      return context;
    },
    fresh: async (page) => {
      await page.goto(`${ENVIRONMENT === "production" ? "https://app.circuit.org" : `https://app.${ENVIRONMENT}.circuit.org`}/home`, { waitUntil: "networkidle", timeout: 30_000 }).catch(() => undefined);
      await page.getByPlaceholder("Ask Circuit").waitFor({ timeout: 20_000 });
      await page.waitForTimeout(1_500);
      await page.mouse.click(395, 36); // the new-conversation button
      await page.waitForTimeout(1_500);
    },
    box: (page) => page.getByPlaceholder("Ask Circuit"),
    // Only the conversation panel: the rest of the page is the signed-in account's own portfolio.
    // A proposal is ready once its Confirm button shows; some quotes expire within seconds of that.
    done: /\bConfirm\b/,
    clip: { x: 0, y: 0, width: 440, height: 900 },
  },
  // TrueNorth signs in by emailed code (the test inbox); its agent is one panel of a trading terminal.
  truenorth: {
    environment: "app.truenorth.xyz, free credits",
    context: () => walletBrowser("truenorth"),
    fresh: async (page) => {
      await page.goto("https://app.truenorth.xyz", { waitUntil: "domcontentloaded", timeout: 30_000 });
      await page.waitForTimeout(8_000);
      await page.getByRole("button", { name: "Skip" }).first().click({ timeout: 2_000 }).catch(() => undefined);
    },
    box: (page) => page.locator("[contenteditable=true]").last(),
    clip: { x: 957, y: 104, width: 320, height: 792 },
  },
  // Minara's web app, after a person has signed in once (`bun harness/signin.ts minara ...`); a
  // phone-width window is the conversation.
  minara: {
    environment: "minara.ai web app",
    // An ordinary Google Chrome profile a person signed in to (`open -na "Google Chrome" --args
    // --user-data-dir=<held-out>/profiles/minara-chrome`), opened here with the same Chrome so its
    // saved session can be read.
    context: () => chromium.launchPersistentContext(path.join(HELD_OUT_DIR, "profiles", "minara-chrome"), { channel: "chrome", headless: true, viewport: { width: 440, height: 900 }, deviceScaleFactor: 2 }),
    fresh: async (page) => {
      await page.setViewportSize({ width: 440, height: 900 });
      await page.goto("https://minara.ai/app/chat", { waitUntil: "domcontentloaded", timeout: 30_000 });
      await page.waitForTimeout(5_000);
      await page.keyboard.press("Escape"); // the promotion that opens over the chat
      // At phone width the chat list can open over the conversation; a click beside it closes it.
      if (await page.getByText("New Chat", { exact: true }).first().isVisible().catch(() => false)) await page.mouse.click(425, 250);
      await page.waitForTimeout(800);
    },
    // The prompt box carries no placeholder attribute; it is the page's one free-text field.
    box: (page) => page.locator("textarea, [contenteditable=true], [role=textbox]").first(),
    done: /Work complete in \d/,
    busy: /Working…|Working\.\.\.|Connecting|Thinking/,
    // The top bar carries the account's picture, so the capture starts below it.
    clip: { x: 0, y: 68, width: 440, height: 832 },
  },
  // Supertake's web app, signed in as the owner's account; a phone-width window is the conversation.
  supertake: {
    environment: "supertake.com, free beta",
    context: () => walletBrowser("supertake"),
    fresh: async (page) => {
      await page.setViewportSize({ width: 440, height: 900 });
      await page.goto("https://supertake.com/dashboard", { waitUntil: "domcontentloaded", timeout: 30_000 });
      await page.waitForTimeout(5_000);
    },
    box: (page) => page.getByPlaceholder("Ask Supertake", { exact: false }).first(),
    clip: { x: 0, y: 0, width: 440, height: 900 },
  },
  // Wayfinder signs in by wallet; its agent is one panel of a trading terminal and asks before it
  // runs each tool.
  wayfinder: {
    environment: "wayfinder.ai, free credits",
    context: () => walletBrowser("wayfinder"),
    fresh: async (page) => {
      await page.goto("https://wayfinder.ai/app/shells", { waitUntil: "domcontentloaded", timeout: 30_000 });
      await page.waitForTimeout(6_000);
      for (const name of ["Got it", "Reject"]) await page.getByRole("button", { name }).first().click({ timeout: 2_000 }).catch(() => undefined);
      await page.mouse.click(917, 115); // the new-chat button of the agent panel
      await page.waitForTimeout(2_000);
    },
    box: (page) => page.getByPlaceholder("Plan, Build", { exact: false }).first(),
    clip: { x: 893, y: 55, width: 330, height: 840 },
    // A step is approved only when it is a script whose name says it reads (a balance, a quote, a
    // screen). Anything that names a trade, order, swap or transfer is left waiting.
    during: async (page) => {
      const approve = page.getByRole("button", { name: "Approve once" }).first();
      if (!(await approve.isVisible().catch(() => false))) return;
      const request = await page.evaluate(() => document.body.innerText);
      const script = /"script_path":\s*"([^"]+)"/.exec(request)?.[1] ?? "";
      if (/check|bal|quote|price|screen|scan|read|fetch|funding|rates|lookup|resolve/i.test(script) && !/trade|order|swap|transfer|send|exec|bridge|deposit|withdraw|buy|sell/i.test(script)) await approve.click();
    },
  },
};

// Sends one prompt and waits until the page's text has not changed for a while. Products that plan
// in several steps go quiet between steps, so the quiet has to be long.
const QUIET_MS = 20_000;
async function ask(page: Page, flow: Flow, prompt: string) {
  const box = flow.box(page);
  await box.fill(prompt);
  const started = performance.now();
  await box.press("Enter");
  let last = "";
  let stableSince = performance.now();
  let answered = started;
  while (performance.now() - started < 240_000) {
    await page.waitForTimeout(500);
    await flow.during?.(page);
    const text = await page.evaluate(() => document.body.innerText);
    if (text !== last) {
      last = text;
      stableSince = performance.now();
      answered = stableSince;
    } else {
      // A page that says it is still working is never taken as finished, however quiet it is.
      const reply = text.slice(text.lastIndexOf(prompt));
      if (flow.busy?.test(reply)) continue;
      if (performance.now() - stableSince > (flow.done?.test(reply) ? 3_000 : QUIET_MS)) break;
    }
  }
  return Math.round(answered - started) / 1000;
}

const agent = process.argv[2] ?? "";
const flow = FLOWS[agent];
if (!flow) throw new Error(`no flow for "${agent}"; known: ${Object.keys(FLOWS).join(", ")}`);
const asked = process.argv.slice(3);
const ids = (Object.keys(PROMPTS) as PromptId[]).filter((id) => asked.length === 0 || asked.includes(id));
if (ids.length === 0 || asked.some((id) => !(id in PROMPTS))) throw new Error(`prompts are: ${Object.keys(PROMPTS).join(", ")}`);
mkdirSync(path.join(ROOT, "samples"), { recursive: true });
const file = path.join(ROOT, "samples", `${agent}.json`);
const samples: Sample[] = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
const context = await flow.context();
await Promise.all(ids.map(async (id) => {
  const page = await context.newPage();
  await flow.fresh(page);
  const seconds = await ask(page, flow, PROMPTS[id].prompt);
  const screenshot = `${agent}-${id}.png`;
  await page.screenshot({ path: path.join(ROOT, "samples", screenshot), clip: flow.clip });
  const sample = { agent, ...PROMPTS[id], environment: flow.environment, recordedAt: new Date().toISOString(), seconds, screenshot, executed: false, passed: null, verdict: "", said: "" };
  samples.splice(0, samples.length, ...samples.filter((kept) => kept.screenshot !== screenshot), sample);
  writeFileSync(file, JSON.stringify(samples, null, 1));
  await page.close();
}));
await context.close();
await context.browser()?.close();
console.log(`recorded ${ids.length} screenshots from ${agent}`);
