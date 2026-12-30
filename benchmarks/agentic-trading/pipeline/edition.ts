// Closes each cycle into an edition (editions/<cycle>.json) and its manifest (manifests/<cycle>.json).
// The figures come from pipeline/score.ts, the function `bun run verify` also calls; this script adds
// what only the operator can: the held-out digests, which need the cycle's secret salt, and the check
// that every recorded task still has its pattern. A task whose pattern was withdrawn counts only once
// the manifest excludes it with a reason, so nothing leaves the figures unseen. The site's data files
// are written by pipeline/publish.ts.
//   bun run edition [-- --cycle YYYY-MM-DD]
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { METHODOLOGY } from "../config";
import { HELD_OUT_DIR, ROOT } from "./paths";
import { Edition, MANIFEST_SCHEMA, type Manifest, Spec } from "./schema";
import { score } from "./score";
import { specFile } from "./spec";
import { agents, counted, cycleSalt, cycles, editionInputs, heldOutTemplates, loadManifest, loadMeasured, manifestFile, publicTemplates, sha256Of } from "./store";

const { values } = parseArgs({ options: { cycle: { type: "string" } } });
const allCycles = cycles();
if (values.cycle && !allCycles.includes(values.cycle)) {
  console.error(`no measured cycle ${values.cycle} in measured/`);
  process.exit(1);
}
const targetCycles = values.cycle ? [values.cycle] : allCycles;

// Without the held-out folder every held-out task would look withdrawn and the edition would shrink.
// When `--cycle <YYYY-MM-DD>` targets a public-only cycle (a third party's own run), held-out templates are not required.
if (targetCycles.some((cycle) => loadMeasured(cycle, "held-out").tasks.length > 0) && heldOutTemplates().length === 0) {
  console.error(`no held-out templates in ${HELD_OUT_DIR}: closing an edition with held-out tasks needs them. A public clone checks committed editions with \`bun run verify\`, or closes its own public-only cycle with \`bun run edition -- --cycle <YYYY-MM-DD>\`.`);
  process.exit(1);
}
const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const editionDirectory = path.join(ROOT, "editions");
mkdirSync(editionDirectory, { recursive: true });
mkdirSync(path.join(ROOT, "manifests"), { recursive: true });
// An edition exists only while its measurements do: one left behind by a cycle that was removed
// would otherwise be read as the latest. Skip pruning when closing a single `--cycle`.
if (!values.cycle) {
  for (const directory of ["editions", "manifests"])
    for (const file of readdirSync(path.join(ROOT, directory))) if (!allCycles.includes(file.replace(/\.json$/, ""))) rmSync(path.join(ROOT, directory, file));
}
const patterns = new Map([...publicTemplates(), ...heldOutTemplates()].map((template) => [template.id, template]));
const problems: string[] = [];
const built: string[] = [];

for (const cycle of targetCycles) {
  // A closed cycle keeps its method, spec and platforms; a new one takes the current ones.
  const before = loadManifest(cycle);
  const methodology = before?.methodology ?? METHODOLOGY;
  const spec = before?.spec.file ?? specFile(methodology);
  if (!existsSync(path.join(ROOT, spec))) {
    problems.push(`${cycle}: ${spec} is missing; run \`bun run spec\``);
    continue;
  }
  let cycleBad = false;
  for (const visibility of ["public", "held-out"] as const) {
    const raw = loadMeasured(cycle, visibility);
    const taskIds = new Set<string>();
    for (const task of raw.tasks) {
      if (taskIds.has(task.id)) { problems.push(`${cycle}: duplicate ${visibility} task ${task.id}`); cycleBad = true; }
      taskIds.add(task.id);
      if (task.cycle !== cycle || task.visibility !== visibility) { problems.push(`${cycle}: ${visibility} task ${task.id} has wrong cycle/visibility`); cycleBad = true; }
    }
    const runIds = new Set<string>();
    for (const run of raw.runs) {
      if (runIds.has(run.id)) { problems.push(`${cycle}: duplicate ${visibility} run ${run.id}`); cycleBad = true; }
      runIds.add(run.id);
      if (run.cycle !== cycle || run.visibility !== visibility) { problems.push(`${cycle}: ${visibility} run ${run.id} has wrong cycle/visibility`); cycleBad = true; }
      if (!taskIds.has(run.taskId)) { problems.push(`${cycle}: orphan ${visibility} run ${run.id} references missing task ${run.taskId}`); cycleBad = true; }
    }
  }
  if (cycleBad) continue;
  const excluded = before?.excluded ?? [];
  const skipped = new Set(excluded.map((entry) => entry.task));
  const open = counted(cycle, "public", skipped);
  const hidden = counted(cycle, "held-out", skipped);
  const unpatterned = [...open.tasks, ...hidden.tasks].filter((task) => {
    const template = patterns.get(task.templateId);
    return template === undefined || !Object.entries(task.params).every(([name, value]) => (template.params[name] ?? template.params.candidates ?? []).includes(value));
  });
  if (unpatterned.length) {
    for (const task of unpatterned) problems.push(`${cycle}: task ${task.id} no longer has its pattern or value; exclude it in ${manifestFile(cycle)} with the reason`);
    continue;
  }
  const { suites, trades } = Spec.parse(JSON.parse(readFileSync(path.join(ROOT, spec), "utf8")));
  const registrySlugs = agents().map((agent) => agent.slug);
  const basePlatforms = before?.agents ? [...before.agents] : registrySlugs;
  const seen = new Set(basePlatforms);
  const measuredAgents = new Set([...open.runs, ...hidden.runs].map((run) => run.agent));
  for (const slug of registrySlugs) if (measuredAgents.has(slug) && !seen.has(slug)) { basePlatforms.push(slug); seen.add(slug); }
  for (const slug of measuredAgents) if (!seen.has(slug)) { basePlatforms.push(slug); seen.add(slug); }
  const edition = score({ cycle, methodology, agents: basePlatforms, suites, legs: trades.legs, public: open, heldOut: hidden });
  edition.heldOutDigests = hidden.runs.length
    ? [...Map.groupBy(hidden.runs, (run) => run.templateId)]
        .map(([template, held]) => sha(sha(cycleSalt(cycle) + template) + held.map((run) => JSON.stringify(run)).sort().join("\n")))
        .sort()
    : [];
  Edition.parse(edition);
  writeFileSync(path.join(editionDirectory, `${cycle}.json`), JSON.stringify(edition));
  const manifest: Manifest = {
    schemaVersion: MANIFEST_SCHEMA,
    cycle,
    methodology,
    spec: { file: spec, sha256: sha256Of(spec) },
    agents: basePlatforms,
    files: Object.fromEntries(editionInputs(cycle).map((file) => [file, sha256Of(file)])),
    excluded,
    declared: before?.declared ?? [],
  };
  writeFileSync(path.join(ROOT, manifestFile(cycle)), `${JSON.stringify(manifest, null, 1)}\n`);
  built.push(cycle);
}
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
if (!built.length) throw new Error("no cycles to close; run `bun run measure` first");
console.log(`editions: ${built.join(", ")}; check them with \`bun run verify\``);
