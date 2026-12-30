// Working out a product's flow by hand, before it gets a flow in screenshot.ts:
//   bun harness/explore.ts <agent> <url> <step>...
// Steps: click:<text>  role:<button name>  at:<x>,<y>  fill:<placeholder>=<text>  press:<key>
//        email:<placeholder> (fills the test inbox's address)  code: (types the emailed code)
//        text:<needle> (prints the page text from that phrase on)
//        size:<w>x<h>  wait:<ms>  shot:<name>  (screenshots go to /tmp/explore-<name>.png)
import { address, code } from "./inbox";
import { walletBrowser } from "./wallet";

const [agent = "", url = "", ...steps] = process.argv.slice(2);
let sent = Date.now();
const context = await walletBrowser(agent);
const page = context.pages()[0] ?? (await context.newPage());
await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 }).catch((error) => console.log("goto:", String(error).slice(0, 120)));
await page.waitForTimeout(3_000);
for (const step of steps) {
  const [verb, ...rest] = step.split(":");
  const value = rest.join(":");
  const [first = "", second = ""] = value.split(/[,x=]/);
  try {
    if (verb === "click") await page.getByText(value, { exact: false }).first().click({ timeout: 8_000 });
    if (verb === "role") await page.getByRole("button", { name: value }).first().click({ timeout: 8_000 });
    if (verb === "at") await page.mouse.click(Number(first), Number(second));
    if (verb === "fill") await (first ? page.getByPlaceholder(first, { exact: false }).first() : page.locator("textarea, [contenteditable=true]").first()).fill(value.slice(first.length + 1), { timeout: 8_000 });
    if (verb === "press") await page.keyboard.press(value);
    if (verb === "text") {
      const all = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
      console.log("text:", all.slice(Math.max(0, all.indexOf(value)), all.indexOf(value) + 1200));
    }
    if (verb === "email") { sent = Date.now(); await page.getByPlaceholder(value, { exact: false }).first().fill(await address()); }
    if (verb === "code") {
      const digits = await code(sent);
      await page.locator("input:visible").first().click();
      await page.keyboard.type(digits, { delay: 60 });
    }
    if (verb === "size") await page.setViewportSize({ width: Number(first), height: Number(second) });
    if (verb === "wait") await page.waitForTimeout(Number(value));
    if (verb === "shot") await page.screenshot({ path: `/tmp/explore-${value}.png`, scale: "css" });
    console.log("ok", step);
  } catch (error) {
    console.log("FAILED", step, String(error).split("\n")[0]?.slice(0, 140));
  }
}
console.log("inputs", JSON.stringify(await page.evaluate(() => [...document.querySelectorAll("textarea, input:not([type=hidden]), [contenteditable=true]")].map((e) => [e.tagName, (e as HTMLInputElement).placeholder || e.getAttribute("aria-label") || "", Math.round(e.getBoundingClientRect().x), Math.round(e.getBoundingClientRect().y)]))));
console.log("pages", context.pages().map((open) => open.url()).join(" | "));
console.log((await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ").slice(0, 600));
await context.close();
