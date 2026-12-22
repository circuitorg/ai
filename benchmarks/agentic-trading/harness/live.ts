// Keeps the local page current while agents are being measured: whenever the measured files change,
// rebuild the edition the site reads. Run it beside `bun run dev`.
//   bun harness/live.ts
import { watch } from "node:fs";
import path from "node:path";
import { HELD_OUT_DIR, ROOT } from "../pipeline/paths";

let pending: Timer | null = null;
let building = false;
async function build() {
  if (building) return void (pending = setTimeout(build, 500));
  building = true;
  const made = await Bun.$`bun run edition && bun run site-data`.cwd(ROOT).nothrow().quiet();
  building = false;
  console.log(`${new Date().toISOString().slice(11, 19)} ${made.exitCode === 0 ? "page data rebuilt" : `rebuild failed: ${made.stderr.toString().trim().split("\n").at(-1)}`}`);
}
for (const directory of [path.join(ROOT, "measured"), path.join(HELD_OUT_DIR, "measured")])
  watch(directory, { recursive: true }, (_event, file) => {
    if (!file?.endsWith("runs.jsonl")) return;
    if (pending) clearTimeout(pending);
    pending = setTimeout(build, 800);
  });
console.log("watching measured runs");
await build();
