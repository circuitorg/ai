// Checks, from the committed files alone and with no key, account or held-out folder, that every
// published figure follows from the recorded runs and that nothing the platforms were asked is missing
// from the record without a stated reason.
//   bun run verify [--site https://agentictrading.xyz] [--findings <cycle>]
// For each closed cycle it
//   1. checks the sha256 of every file its manifest lists, and that the manifest lists every file the
//      edition reads or writes;
//   2. recomputes the edition with pipeline/score.ts from the recorded tasks and runs, less the tasks
//      the manifest excludes, and compares it with the committed edition value by value (the held-out
//      digests need the private salt, so only their number is checked);
//   3. reconciles the trade journal with the run records (pipeline/journal.ts) and fails on a finding
//      the manifest does not declare, and on a declaration that matches no finding;
// then 4. checks that spec/method-<version>.json is what the current code writes, and with --site,
// 5. that the site serves the same bytes as `bun run site-data` writes here.
// --findings <cycle> prints that cycle's journal findings in the manifest's `declared` shape.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { METHODOLOGY } from "../config";
import { type CellMeta, loadJournal, reconcile, setupMap } from "./journal";
import { ROOT } from "./paths";
import { Edition, FINDINGS, type FindingKind, Spec } from "./schema";
import { digestedTemplates, score } from "./score";
import { buildSpec, serialize, specFile } from "./spec";
import { counted, cycles, editionInputs, loadManifest, loadMeasured, manifestFile, sha256Of } from "./store";

const { values } = parseArgs({ options: { site: { type: "string" }, findings: { type: "string" } } });
const failures: string[] = [];
const fail = (text: string) => failures.push(text);

// Every path at which two JSON values differ, up to `limit`.
function differences(a: unknown, b: unknown, at: string, found: string[], limit = 10): string[] {
  if (found.length >= limit) return found;
  if (Array.isArray(a) !== Array.isArray(b)) {
    found.push(`${at}: array vs object`);
  } else if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) found.push(`${at}: ${a.length} entries, committed ${b.length}`);
    else a.forEach((value, index) => differences(value, b[index], `${at}[${index}]`, found, limit));
  } else if (a !== null && b !== null && typeof a === "object" && typeof b === "object") {
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)]))
      differences((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key], `${at}.${key}`, found, limit);
  } else if (a !== b) found.push(`${at}: recomputed ${JSON.stringify(a)}, committed ${JSON.stringify(b)}`);
  return found;
}

function journalFindings(cycle: string, setupByCell?: ReadonlyMap<string, CellMeta>) {
  const open = loadMeasured(cycle, "public");
  const hidden = loadMeasured(cycle, "held-out");
  return reconcile(loadJournal(cycle), [...open.tasks, ...hidden.tasks], [...open.runs, ...hidden.runs], setupByCell).findings;
}

if (values.findings) {
  const manifest = loadManifest(values.findings);
  const specPath = manifest ? path.join(ROOT, manifest.spec.file) : path.join(ROOT, specFile(METHODOLOGY));
  const spec = existsSync(specPath) ? Spec.parse(JSON.parse(readFileSync(specPath, "utf8"))) : null;
  const found = Map.groupBy(journalFindings(values.findings, spec ? setupMap(spec) : undefined), (finding) => finding.kind);
  console.log(JSON.stringify([...found].map(([kind, list]) => ({ kind, reason: FINDINGS[kind], keys: list.map((finding) => finding.key) })), null, 1));
  process.exit(0);
}

const measuredCycles = cycles();
if (measuredCycles.length === 0) fail("no measured cycles found in measured/");
for (const directory of ["editions", "manifests"]) {
  const full = path.join(ROOT, directory);
  if (!existsSync(full)) continue;
  for (const file of readdirSync(full).filter((name) => name.endsWith(".json"))) {
    const cycle = file.replace(/\.json$/, "");
    if (!measuredCycles.includes(cycle)) fail(`${directory}/${file} has no matching cycle in measured/`);
  }
}

for (const cycle of measuredCycles) {
  const manifest = loadManifest(cycle);
  if (!manifest) {
    fail(`${cycle}: no ${manifestFile(cycle)}; the cycle has not been closed with \`bun run edition\``);
    continue;
  }
  const before = failures.length;
  // 1. Metadata and file integrity.
  if (manifest.cycle !== cycle) fail(`${cycle}: manifest.cycle is ${manifest.cycle}`);
  if (manifest.spec.file !== specFile(manifest.methodology)) fail(`${cycle}: manifest.spec.file ${manifest.spec.file} does not match methodology ${manifest.methodology}`);
  for (const file of editionInputs(cycle)) if (!(file in manifest.files)) fail(`${cycle}: ${file} is not in the manifest`);
  for (const [file, sha256] of Object.entries(manifest.files)) {
    if (!existsSync(path.join(ROOT, file))) fail(`${cycle}: ${file} is in the manifest and missing`);
    else if (sha256Of(file) !== sha256) fail(`${cycle}: ${file} has changed since the edition was closed (sha256 ${sha256Of(file).slice(0, 12)}, manifest ${sha256.slice(0, 12)})`);
  }
  const specPath = path.join(ROOT, manifest.spec.file);
  const editionPath = path.join(ROOT, "editions", `${cycle}.json`);
  if (!existsSync(specPath)) {
    fail(`${cycle}: ${manifest.spec.file} is missing`);
    continue;
  }
  if (sha256Of(manifest.spec.file) !== manifest.spec.sha256) fail(`${cycle}: ${manifest.spec.file} has changed since the edition was closed`);
  if (!existsSync(editionPath)) {
    fail(`${cycle}: editions/${cycle}.json is missing`);
    continue;
  }
  const spec = Spec.parse(JSON.parse(readFileSync(specPath, "utf8")));
  if (spec.methodology !== manifest.methodology) fail(`${cycle}: ${manifest.spec.file} has methodology ${spec.methodology}, manifest says ${manifest.methodology}`);
  const agentSet = new Set(manifest.agents);
  if (agentSet.size !== manifest.agents.length) fail(`${cycle}: manifest.agents contains duplicate slugs`);
  // 2. Raw measured consistency (no orphan runs, duplicate IDs, or visibility/cycle mismatches).
  const recorded = new Set<string>();
  for (const visibility of ["public", "held-out"] as const) {
    const raw = loadMeasured(cycle, visibility);
    const taskIds = new Set<string>();
    for (const task of raw.tasks) {
      if (taskIds.has(task.id)) fail(`${cycle}: duplicate ${visibility} task ${task.id}`);
      taskIds.add(task.id);
      recorded.add(task.id);
      if (task.cycle !== cycle) fail(`${cycle}: ${visibility} task ${task.id} has cycle ${task.cycle}`);
      if (task.visibility !== visibility) fail(`${cycle}: ${visibility} task ${task.id} has visibility ${task.visibility}`);
    }
    const runIds = new Set<string>();
    for (const run of raw.runs) {
      if (runIds.has(run.id)) fail(`${cycle}: duplicate ${visibility} run ${run.id}`);
      runIds.add(run.id);
      if (run.cycle !== cycle) fail(`${cycle}: ${visibility} run ${run.id} has cycle ${run.cycle}`);
      if (run.visibility !== visibility) fail(`${cycle}: ${visibility} run ${run.id} has visibility ${run.visibility}`);
      if (!taskIds.has(run.taskId)) fail(`${cycle}: orphan ${visibility} run ${run.id} references missing task ${run.taskId}`);
    }
  }
  // 3. Figures.
  for (const { task } of manifest.excluded) if (!recorded.has(task)) fail(`${cycle}: the manifest excludes ${task}, which is not a recorded task`);
  const excluded = new Set(manifest.excluded.map((entry) => entry.task));
  const open = counted(cycle, "public", excluded);
  const hidden = counted(cycle, "held-out", excluded);
  for (const run of [...open.runs, ...hidden.runs]) {
    if (!agentSet.has(run.agent)) fail(`${cycle}: counted run ${run.id} belongs to agent ${run.agent}, which is absent from manifest.agents`);
  }
  const recomputed = score({ cycle, methodology: manifest.methodology, agents: manifest.agents, suites: spec.suites, legs: spec.trades.legs, public: open, heldOut: hidden });
  const committed = Edition.parse(JSON.parse(readFileSync(editionPath, "utf8")));
  const digests = digestedTemplates(hidden.runs).length;
  if (committed.heldOutDigests.length !== digests) fail(`${cycle}: ${committed.heldOutDigests.length} held-out digests, and ${digests} held-out patterns have runs`);
  for (const difference of differences({ ...recomputed, heldOutDigests: null }, { ...committed, heldOutDigests: null }, "edition", [])) fail(`${cycle}: ${difference}`);
  // 4. Journal.
  const findings = journalFindings(cycle, setupMap(spec));
  const declared = new Map<string, FindingKind>();
  for (const { kind, keys } of manifest.declared) {
    for (const key of keys) {
      const id = `${kind} ${key}`;
      if (declared.has(id)) fail(`${cycle}: duplicate declaration in manifest for ${id}`);
      declared.set(id, kind);
    }
  }
  for (const finding of findings) if (!declared.delete(`${finding.kind} ${finding.key}`)) fail(`${cycle}: undeclared ${finding.kind}: ${finding.key} (${finding.detail})`);
  for (const key of declared.keys()) fail(`${cycle}: the manifest declares ${key}, which the journal no longer shows`);
  const kinds = Map.groupBy(findings, (finding) => finding.kind);
  const count = (kind: FindingKind) => kinds.get(kind)?.length ?? 0;
  console.log(
    `${cycle}: ${failures.length === before ? "verified" : "FAILED"}. ${Object.keys(manifest.files).length} files checked; edition recomputed from ${open.runs.length + hidden.runs.length} runs (${recomputed.rows.length} rows, ${recomputed.trades.length} trades, ${recomputed.answers.length} answers); ` +
      `${manifest.excluded.length} recorded task(s) excluded with a reason; journal: ${findings.length} finding(s), ${count("unrecorded-send")} sent and unrecorded, ${count("record-differs")} record(s) differing, ${count("no-journal")} run(s) with no journal.`,
  );
  for (const { task, reason } of manifest.excluded) console.log(`  excluded ${task}: ${reason}`);
  for (const { kind, keys, reason } of manifest.declared) console.log(`  declared ${kind} x${keys.length}: ${reason}`);
}

// 5. The spec of the current method.
const current = specFile(METHODOLOGY);
if (!existsSync(path.join(ROOT, current))) fail(`${current} is missing; run \`bun run spec\` (a new method version needs its own spec)`);
else if (readFileSync(path.join(ROOT, current), "utf8") !== serialize(buildSpec())) fail(`${current} differs from what the code writes: run \`bun run spec\`, and raise METHODOLOGY in config.ts if the benchmark itself changed`);
else console.log(`spec: ${current} matches the code`);

// 6. The live site.
if (values.site) {
  const origin = values.site.replace(/\/$/, "");
  const data = path.join(ROOT, "site", "public", "data");
  if (!existsSync(data)) fail("no site/public/data: run `bun run site-data` first");
  else {
    const files = readdirSync(data, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => path.relative(data, path.join(entry.parentPath, entry.name)));
    if (files.length === 0) fail("site/public/data is empty: run `bun run site-data` first");
    let same = 0;
    for (const file of files.sort()) {
      const response = await fetch(`${origin}/data/${file}`);
      const served = response.ok ? new Bun.CryptoHasher("sha256").update(await response.arrayBuffer()).digest("hex") : null;
      if (served === null) fail(`site: ${origin}/data/${file} returns ${response.status}`);
      else if (served !== sha256Of(path.join("site", "public", "data", file))) fail(`site: ${origin}/data/${file} differs from the file publish.ts writes`);
      else same++;
    }
    console.log(`site: ${same} of ${files.length} data files served by ${origin} are byte-identical to this checkout`);
  }
}

if (failures.length) {
  console.error(`\n${failures.length} problem(s):\n${failures.join("\n")}`);
  process.exit(1);
}
console.log("verify: every check passed");
