// The unattended run: measures every agent the harness can reach, all at once, rebuilds the
// edition, and prints what needs the owner. An agent that is blocked or fails its canary keeps
// whatever it measured before; nothing is recorded for it this time.
//   bun harness/weekly.ts [agent...]
import { writeFileSync } from "node:fs";
import path from "node:path";
import { HELD_OUT_DIR, ROOT } from "../pipeline/paths";
import { agents } from "../pipeline/store";
import { ADAPTERS } from "./adapters";

const asked = process.argv.slice(2);
const OUTCOMES: Record<number, string> = { 0: "measured", 2: "needs you", 3: "answered nothing" };
// Each agent has its own account and its own process, so they run side by side; the run takes as
// long as the slowest agent.
const report = await Promise.all(
  agents()
    .filter((agent) => !asked.length || asked.includes(agent.slug))
    .map(async (agent) => {
      if (!ADAPTERS[agent.slug]) return { agent: agent.name, outcome: "cannot run", detail: agent.blocker ?? "" };
      const run = Bun.spawn(["bun", path.join(ROOT, "harness", "run.ts"), "--agent", agent.slug], { cwd: ROOT, stdout: "pipe", stderr: "pipe" });
      const [code, output, errors] = await Promise.all([run.exited, new Response(run.stdout).text(), new Response(run.stderr).text()]);
      const last = (text: string) => text.trim().split("\n").at(-1) ?? "";
      const outcome = OUTCOMES[code] ?? "crashed";
      console.log(`${agent.name}: ${outcome}`);
      return { agent: agent.name, outcome, detail: code === 0 ? last(output) : last(errors) };
    }),
);
if (report.some((line) => line.outcome === "measured")) await Bun.$`bun run data`.cwd(ROOT).quiet();
writeFileSync(path.join(HELD_OUT_DIR, "weekly.json"), JSON.stringify({ ranAt: new Date().toISOString(), report }, null, 1));
console.log(`\n${report.map((line) => `${line.agent.padEnd(22)} ${line.outcome.padEnd(18)} ${line.detail}`).join("\n")}`);
