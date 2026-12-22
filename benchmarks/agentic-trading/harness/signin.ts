// Opens a visible window on one platform's harness browser profile, for a sign-in only a person can
// finish (a robot check, a code sent to the owner). The sign-in stays in the profile; close the
// window when done.
//   bun harness/signin.ts <agent> <url>
import path from "node:path";
import { chromium } from "playwright-core";
import { HELD_OUT_DIR } from "../pipeline/paths";

import { readdirSync } from "node:fs";
import { homedir } from "node:os";

const [agent = "", url = ""] = process.argv.slice(2);
// The full Chromium that Playwright downloaded, whichever revision is installed.
const cache = path.join(homedir(), "Library", "Caches", "ms-playwright");
const build = readdirSync(cache).filter((name) => /^chromium-\d+$/.test(name)).sort().at(-1);
if (!build) throw new Error("no Chromium found: run `bunx playwright install chromium`");
const app = path.join(cache, build, "chrome-mac-arm64");
const bundle = readdirSync(app).find((name) => name.endsWith(".app")) as string;
const BROWSER = path.join(app, bundle, "Contents", "MacOS", bundle.replace(/\.app$/, ""));
if (!agent || !url) throw new Error("usage: bun harness/signin.ts <agent> <url>");
const context = await chromium.launchPersistentContext(path.join(HELD_OUT_DIR, "profiles", agent), { headless: false, executablePath: BROWSER, viewport: { width: 1280, height: 900 } });
const page = context.pages()[0] ?? (await context.newPage());
await page.goto(url, { waitUntil: "domcontentloaded" }).catch(() => undefined);
console.log(`Sign in to ${agent} in the window that opened, then close it.`);
await new Promise((done) => context.on("close", done));
