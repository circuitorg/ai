// Writes the site's data files (site/public/data) from what is committed, without the held-out folder:
// for each closed cycle its edition, the tasks and runs that count, the trade journal, the leaderboard,
// the manifest and the spec it pins; and the registry. It is what a deploy runs and what `bun run data`
// ends with. It computes nothing: `bun run verify` checks that the editions follow from the runs.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { journalFile } from "./journal";
import { ROOT } from "./paths";
import { Edition } from "./schema";
import { agents, counted, cycles, loadManifest, manifestFile, publicTemplates, suites } from "./store";

const dataDirectory = path.join(ROOT, "site", "public", "data");
rmSync(dataDirectory, { recursive: true, force: true });
mkdirSync(dataDirectory, { recursive: true });
const csv = (rows: (string | number | null)[][]) => rows.map((row) => row.map((cell) => (cell === null ? "" : String(cell))).join(",")).join("\n") + "\n";
const lines = (rows: unknown[]) => rows.map((row) => JSON.stringify(row)).join("\n") + "\n";
const published: Edition[] = [];

for (const cycle of cycles()) {
  const manifest = loadManifest(cycle);
  if (!manifest) throw new Error(`${cycle} has no ${manifestFile(cycle)}; close it with \`bun run edition\``);
  const edition = Edition.parse(JSON.parse(readFileSync(path.join(ROOT, "editions", `${cycle}.json`), "utf8")));
  const excluded = new Set(manifest.excluded.map((entry) => entry.task));
  const open = counted(cycle, "public", excluded);
  const hidden = counted(cycle, "held-out", excluded);
  published.push(edition);
  writeFileSync(path.join(dataDirectory, `edition-${cycle}.json`), JSON.stringify(edition, null, 1));
  writeFileSync(path.join(dataDirectory, `runs-${cycle}.jsonl`), lines([...open.runs, ...hidden.runs]));
  writeFileSync(path.join(dataDirectory, `tasks-${cycle}.jsonl`), lines([...open.tasks, ...hidden.tasks]));
  if (existsSync(path.join(ROOT, journalFile(cycle)))) copyFileSync(path.join(ROOT, journalFile(cycle)), path.join(dataDirectory, `journal-${cycle}.jsonl`));
  copyFileSync(path.join(ROOT, manifestFile(cycle)), path.join(dataDirectory, `manifest-${cycle}.json`));
  copyFileSync(path.join(ROOT, manifest.spec.file), path.join(dataDirectory, path.basename(manifest.spec.file)));
  writeFileSync(
    path.join(dataDirectory, `leaderboard-${cycle}.csv`),
    csv([["agent", "suite", "split", "n", "value", "lo", "hi"], ...edition.rows.map((row) => [row.agent, row.suite, row.split, row.n, row.value, row.lo, row.hi])]),
  );
}
const latest = published.at(-1);
if (!latest) throw new Error("no committed editions to publish");
for (const [from, to] of [[`edition-${latest.cycle}.json`, "edition.json"], [`leaderboard-${latest.cycle}.csv`, "leaderboard.csv"]] as const)
  writeFileSync(path.join(dataDirectory, to), readFileSync(path.join(dataDirectory, from)));
writeFileSync(path.join(dataDirectory, "editions.json"), JSON.stringify(published.map(({ cycle, methodology, counts, heldOutDigests }) => ({ cycle, methodology, counts, heldOutDigests })), null, 1));
// Sample screenshots are served beside the data files. Start from nothing, so a screenshot that was
// withdrawn is not served from an earlier build.
const sampleDirectory = path.join(ROOT, "samples");
if (existsSync(sampleDirectory)) {
  rmSync(path.join(dataDirectory, "samples"), { recursive: true, force: true });
  mkdirSync(path.join(dataDirectory, "samples"), { recursive: true });
  for (const file of readdirSync(sampleDirectory).filter((name) => name.endsWith(".png")).sort()) copyFileSync(path.join(sampleDirectory, file), path.join(dataDirectory, "samples", file));
}
writeFileSync(path.join(dataDirectory, "agents.json"), JSON.stringify(agents(), null, 1));
writeFileSync(path.join(dataDirectory, "templates.json"), JSON.stringify(publicTemplates(), null, 1));
writeFileSync(path.join(dataDirectory, "suites.json"), JSON.stringify(suites(), null, 1));
console.log(`published: ${published.map((edition) => `${edition.cycle} (${edition.counts.runs} runs)`).join(", ")}`);
