// Signs the Virtuals kit back in when its session has expired (`acp wallet balance` says so): the
// kit prints a link and waits, and the harness wallet, already known to app.virtuals.io in its own
// browser profile, approves it there.
//   bun harness/virtuals-signin.ts
import { chmodSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { ROOT } from "../pipeline/paths";
import { walletBrowser } from "./wallet";

// The kit tries to open the link in the default browser; a do-nothing `open` keeps it off the screen.
const shim = mkdtempSync(path.join(tmpdir(), "no-open-"));
writeFileSync(path.join(shim, "open"), "#!/bin/sh\nexit 0\n");
chmodSync(path.join(shim, "open"), 0o755);
const kit = Bun.spawn([path.join(ROOT, ".tools", "virtuals", "acp.sh"), "configure"], { stdout: "pipe", stderr: "pipe", env: { ...process.env, PATH: `${shim}:${process.env.PATH}` } });
let printed = "";
void (async () => { for await (const chunk of kit.stdout) printed += new TextDecoder().decode(chunk); })();
for (let waited = 0; waited < 20 && !/requestId=\w+/.test(printed); waited++) await Bun.sleep(500);
const link = /https:\/\/\S+requestId=\w+/.exec(printed)?.[0];
if (!link) throw new Error(`the kit printed no sign-in link: ${printed}`);
const context = await walletBrowser("virtuals");
const page = await context.newPage();
await page.goto(link, { waitUntil: "domcontentloaded", timeout: 30_000 });
await page.getByRole("button", { name: "Continue with this account" }).last().click({ timeout: 20_000 });
await page.getByText("Authentication Successful").waitFor({ timeout: 30_000 });
await Promise.race([kit.exited, Bun.sleep(15_000)]);
kit.kill();
await context.close();
console.log("Virtuals kit signed in");
process.exit(0);
