// The one loader for curated inputs and generated cycles. Visibility comes from where a template
// file lives: this repository holds only public templates, the sibling directory only held-out ones.
import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { journalFile } from "./journal";
import { HELD_OUT_DIR, ROOT } from "./paths";
import { Agent, Manifest, Run, SuiteInfo, Task, Template, Venue } from "./schema";

const json = (file: string): unknown => JSON.parse(readFileSync(file, "utf8"));
const registry = <T>(name: string, shape: z.ZodType<T>) =>
  z.array(shape).parse(json(path.join(ROOT, "registry", `${name}.json`)));
export const agents = () => registry("agents", Agent);
export const venues = () => registry("venues", Venue);
export const suites = () => registry("suites", SuiteInfo);

const templatesIn = (directory: string, visibility: "public" | "held-out") =>
  existsSync(directory)
    ? readdirSync(directory)
        .filter((file) => file.endsWith(".json"))
        .sort()
        .flatMap((file) =>
          z
            .array(Template.omit({ visibility: true }))
            .parse(json(path.join(directory, file)))
            .map((template): Template => ({ ...template, visibility })),
        )
    : [];
export const publicTemplates = () => templatesIn(path.join(ROOT, "templates"), "public");
export const heldOutTemplates = () => templatesIn(path.join(HELD_OUT_DIR, "templates"), "held-out");

const lines = <T>(file: string, shape: z.ZodType<T>): T[] =>
  existsSync(file)
    ? readFileSync(file, "utf8")
        .split("\n")
        .filter(Boolean)
        .map((line) => shape.parse(JSON.parse(line)))
    : [];
// A cycle is the Monday that opens its week. Cycles exist once the harness has recorded runs in them.
export const cycleOf = (day: Date) => new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() - ((day.getUTCDay() + 6) % 7))).toISOString().slice(0, 10);
// The edition a run writes to: this week's, or the one named in CYCLE. Runs are started by hand, so
// a run that continues an edition into the next week names it rather than opening a new one.
export const cycleNow = () => process.env.CYCLE?.trim() || cycleOf(new Date());
export const cycles = () => (existsSync(path.join(ROOT, "measured")) ? readdirSync(path.join(ROOT, "measured")).sort() : []);

// What the harness recorded: public tasks and runs in measured/<cycle>/, and held-out ones that
// have been run in measured/<cycle>/held-out/. Unrun templates and the cycle salt stay in HELD_OUT_DIR.
const measuredDirectory = (visibility: "public" | "held-out", cycle: string) =>
  visibility === "public" ? path.join(ROOT, "measured", cycle) : path.join(ROOT, "measured", cycle, "held-out");
export const loadMeasured = (cycle: string, visibility: "public" | "held-out") => ({
  tasks: lines(path.join(measuredDirectory(visibility, cycle), "tasks.jsonl"), Task),
  runs: lines(path.join(measuredDirectory(visibility, cycle), "runs.jsonl"), Run),
});

// A closed cycle's manifest (manifests/<cycle>.json), or null before the cycle is first closed.
export const manifestFile = (cycle: string) => path.join("manifests", `${cycle}.json`);
export function loadManifest(cycle: string): Manifest | null {
  const file = path.join(ROOT, manifestFile(cycle));
  return existsSync(file) ? Manifest.parse(json(file)) : null;
}
// The committed files an edition reads and writes, relative to the repository root, as they exist.
export const editionInputs = (cycle: string) =>
  [
    path.join("measured", cycle, "tasks.jsonl"),
    path.join("measured", cycle, "runs.jsonl"),
    path.join("measured", cycle, "held-out", "tasks.jsonl"),
    path.join("measured", cycle, "held-out", "runs.jsonl"),
    journalFile(cycle),
    path.join("editions", `${cycle}.json`),
  ].filter((file) => existsSync(path.join(ROOT, file)));
export const sha256Of = (file: string) => createHash("sha256").update(readFileSync(path.join(ROOT, file))).digest("hex");
// What counts in a cycle: every recorded task and its runs, less the tasks the manifest excludes.
export function counted(cycle: string, visibility: "public" | "held-out", excluded: ReadonlySet<string>) {
  const recorded = loadMeasured(cycle, visibility);
  const tasks = recorded.tasks.filter((task) => !excluded.has(task.id));
  const live = new Set(tasks.map((task) => task.id));
  return { tasks, runs: recorded.runs.filter((run) => live.has(run.taskId)) };
}
// Agents are measured at the same time, each in its own process, and all of them rewrite the same
// two files. A lock directory makes each rewrite wait its turn; one left by a dead process is taken over.
function locked<T>(directory: string, work: () => T): T {
  mkdirSync(directory, { recursive: true });
  const lock = path.join(directory, ".lock");
  for (;;) {
    try {
      mkdirSync(lock);
      break;
    } catch {
      if (Date.now() - statSync(lock, { throwIfNoEntry: false })?.mtimeMs! > 10_000) rmSync(lock, { recursive: true, force: true });
      else Bun.sleepSync(25);
    }
  }
  try {
    return work();
  } finally {
    rmSync(lock, { recursive: true, force: true });
  }
}
// One agent's measured work for a cycle replaces whatever it measured there before.
export function writeMeasured(cycle: string, visibility: "public" | "held-out", agent: string, tasks: Task[], runs: Run[]) {
  locked(measuredDirectory(visibility, cycle), () => rewrite(cycle, visibility, agent, tasks, runs));
}
function rewrite(cycle: string, visibility: "public" | "held-out", agent: string, tasks: Task[], runs: Run[]) {
  const before = loadMeasured(cycle, visibility);
  const keptRuns = before.runs.filter((run) => run.agent !== agent || run.group !== runs[0]?.group);
  const kept = new Set(keptRuns.map((run) => run.taskId));
  const directory = measuredDirectory(visibility, cycle);
  mkdirSync(directory, { recursive: true });
  const dump = (rows: unknown[]) => rows.map((row) => JSON.stringify(row)).join("\n") + "\n";
  // Every agent gets the same tasks in a cycle, so a task stays while any agent's runs point at it.
  const drawn = new Set(tasks.map((task) => task.id));
  writeFileSync(path.join(directory, "tasks.jsonl"), dump([...before.tasks.filter((task) => kept.has(task.id) && !drawn.has(task.id)), ...tasks]));
  writeFileSync(path.join(directory, "runs.jsonl"), dump([...keptRuns, ...runs]));
}

// The cycle's secret lives beside the held-out runs and never leaves that directory. It seeds the
// held-out draw and salts the published digests.
export function cycleSalt(cycle: string) {
  const file = path.join(HELD_OUT_DIR, "measured", cycle, "salt");
  mkdirSync(path.dirname(file), { recursive: true });
  if (!existsSync(file)) writeFileSync(file, randomBytes(32).toString("hex"));
  return readFileSync(file, "utf8");
}
