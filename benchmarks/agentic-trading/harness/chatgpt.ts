// Records the sample prompts in ChatGPT with the Coinbase app, by attaching to an ordinary Chrome
// the owner signed in to and left running with remote control on:
//   open -na "Google Chrome" --args --user-data-dir=<held-out>/profiles/chatgpt-chrome --remote-debugging-port=9333
// It only ever attaches. Launching that profile through Playwright starts Chrome with a test
// keychain, which drops the saved sign-in. Nothing is confirmed, so no trade is placed.
//   bun harness/chatgpt.ts [prompt...]     prompts: perp, lend, predict, research; default all
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { ROOT } from "../pipeline/paths";
import type { Sample } from "../pipeline/schema";
import { PROMPTS } from "./screenshot-prompts";

const AGENT = "coinbase-chatgpt";
// ChatGPT only answers in a tab that is really in front. `--foreground` brings its window forward,
// which takes over the owner's screen: pass it only when the owner has said to record now.
const FOREGROUND = process.argv.includes("--foreground");
const asked = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
const ids = (Object.keys(PROMPTS) as (keyof typeof PROMPTS)[]).filter((id) => asked.length === 0 || asked.includes(id));
const browser = await chromium.connectOverCDP("http://127.0.0.1:9333").catch(() => null);
if (!browser) throw new Error("the signed-in ChatGPT Chrome is not running with --remote-debugging-port=9333");
const context = browser.contexts()[0];
if (!context) throw new Error("that Chrome has no window open");
const file = path.join(ROOT, "samples", `${AGENT}.json`);
const samples: Sample[] = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
// One tab at a time: ChatGPT keeps one unsent draft, shared between tabs.
for (const id of ids) {
  // In the foreground the tab is opened the ordinary way and really brought forward, which is the
  // only way ChatGPT has been seen to finish an answer. Otherwise it opens in the background with
  // emulated focus, which so far leaves ChatGPT stuck mid-answer.
  let page;
  if (FOREGROUND) page = await context.newPage();
  else {
    const opened = context.waitForEvent("page");
    await (await browser.newBrowserCDPSession()).send("Target.createTarget", { url: "about:blank", background: true });
    page = await opened;
  }
  try {
    const session = await context.newCDPSession(page);
    await session.send("Emulation.setDeviceMetricsOverride", { width: 440, height: 900, deviceScaleFactor: 2, mobile: false });
    if (FOREGROUND) {
      const { windowId } = await session.send("Browser.getWindowForTarget");
      await session.send("Browser.setWindowBounds", { windowId, bounds: { windowState: "normal" } });
      await page.bringToFront();
    } else await session.send("Emulation.setFocusEmulationEnabled", { enabled: true });
    await page.goto("https://chatgpt.com", { waitUntil: "domcontentloaded", timeout: 30_000 });
    const box = page.locator("#prompt-textarea, [contenteditable=true]").first();
    await box.waitFor({ timeout: 20_000 });
    await box.click();
    // ChatGPT keeps an unsent draft between tabs; it is cleared so the prompt starts clean.
    await page.keyboard.press("Meta+A");
    await page.keyboard.press("Backspace");
    // The app is picked the way a person picks it: an @ mention, chosen from the list.
    await page.keyboard.type("@Coinbase");
    await page.getByText("Coinbase account workflows").first().waitFor({ timeout: 10_000 });
    await page.keyboard.press("Enter");
    await page.keyboard.type(` ${PROMPTS[id].prompt}`);
    const started = performance.now();
    await page.keyboard.press("Enter");
    // The page prints "Response complete" when a reply is done; its Stop button is no guide, since a
    // hidden one stays in the page afterwards.
    let answered = performance.now();
    while (performance.now() - started < 240_000) {
      await page.waitForTimeout(1_000);
      if ((await page.evaluate(() => document.body.innerText).catch(() => "")).includes("Response complete")) { answered = performance.now(); break; }
    }
    await page.waitForTimeout(1_500);
    const last = await page.evaluate(() => document.body.innerText);
    const screenshot = `${AGENT}-${id}.png`;
    // The capture starts below the top bar, which carries the account's own controls.
    await page.screenshot({ path: path.join(ROOT, "samples", screenshot), clip: { x: 0, y: 52, width: 440, height: 848 } });
    samples.splice(0, samples.length, ...samples.filter((kept) => kept.screenshot !== screenshot), { agent: AGENT, ...PROMPTS[id], environment: "Coinbase app in ChatGPT", recordedAt: new Date().toISOString(), seconds: Math.round(answered - started) / 1000, screenshot, executed: false, passed: null, verdict: "", said: "" });
    writeFileSync(file, JSON.stringify(samples, null, 1));
    console.log(id, last.slice(last.lastIndexOf(PROMPTS[id].prompt) + PROMPTS[id].prompt.length).replace(/\s+/g, " ").trim().slice(0, 500));
  } finally {
    await page.close();
  }
}
if (FOREGROUND) {
  // Hand the screen back: the window is minimised again once the last prompt is recorded.
  const control = await browser.newBrowserCDPSession();
  const target = (await control.send("Target.getTargets")).targetInfos.find((info) => info.type === "page");
  if (target) await control.send("Browser.setWindowBounds", { windowId: (await control.send("Browser.getWindowForTarget", { targetId: target.targetId })).windowId, bounds: { windowState: "minimized" } });
}
await browser.close();
