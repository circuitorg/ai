// Measures one agent on the research suites for the current cycle: makes this cycle's questions from
// the patterns in the question set, asks each one, reads the reference before and after, and grades.
//   bun harness/run.ts [--agent circuit] [--tasks 10] [--attempts 1] [--concurrency 2] [--dry] [--fresh]
// Exits 2 when the owner has to do something first and 3 when the agent answers nothing at all.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { ATTEMPTS, FRAMINGS, PUBLIC_SET } from "../pipeline/method";
import { HELD_OUT_DIR } from "../pipeline/paths";
import type { Run, Task, Template } from "../pipeline/schema";
import { agents, cycleNow, cycleSalt, heldOutTemplates, loadMeasured, publicTemplates, writeMeasured } from "../pipeline/store";
import { ADAPTERS } from "./adapters";
import { extract } from "./extract";
import { type Recipe, recipes as publicRecipes } from "./recipes";
import type { Reading } from "./sources";

const { values } = parseArgs({ options: { agent: { type: "string", default: "circuit" }, tasks: { type: "string" }, attempts: { type: "string", default: String(ATTEMPTS) }, concurrency: { type: "string" }, dry: { type: "boolean", default: false }, fresh: { type: "boolean", default: false } } });
const AGENT = values.agent;
const adapter = ADAPTERS[AGENT];
if (!adapter) throw new Error(`no adapter for ${AGENT}; known: ${Object.keys(ADAPTERS).join(", ")}`);
const { ask, environment: ENVIRONMENT } = adapter;
// Exit codes the weekly run reads: 2 means the owner has to do something, 3 means the agent
// answered nothing, so nothing was recorded.
const stop = async (code: number, why: string): Promise<never> => {
  console.error(why);
  await adapter.close();
  process.exit(code);
};
const blocker = await adapter.blocked();
if (blocker) await stop(2, blocker);
const agent = agents().find((candidate) => candidate.slug === AGENT);
const cycle = cycleNow();
if (!agent) throw new Error(`${AGENT} is not in the registry`);
// Without the held-out folder (a third party's run) only the public half is asked.
const heldOutFile = path.join(HELD_OUT_DIR, "recipes.ts");
const { recipes: heldOutRecipes, set: heldOutSet } = existsSync(heldOutFile) ? ((await import(heldOutFile)) as { recipes: Record<string, Recipe>; set: string[] }) : { recipes: {}, set: [] };
if (!heldOutSet.length) console.log(`no held-out recipes in ${HELD_OUT_DIR}: asking the public half of the question set only`);
// Every agent gets the same tasks in a cycle: the draw is seeded by the cycle (and, for held-out
// tasks, by the cycle's secret), and a shorter run takes the first tasks of the same draw.
function seeded(seed: string) {
  let state = createHash("sha256").update(seed).digest().readUInt32LE(0);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function draw(templates: Template[], recipes: Record<string, Recipe>, ids: string[], count: number, seed: string): { task: Task; template: Template }[] {
  const random = seeded(seed);
  const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)] as T;
  // The set names its patterns; one with no pattern or no reference is a mistake in the set, not a question to skip.
  const dealt = ids.map((id) => {
    const template = templates.find((candidate) => candidate.id === id && candidate.group === "research");
    if (!template || !(template.answer?.kind === "false-premise" || recipes[id])) throw new Error(`the question set names ${id}, which has no pattern or no reference`);
    return template;
  });
  const drawn = new Map<string, number>();
  return dealt.slice(0, count).map((template) => {
    const nth = (drawn.get(template.id) ?? 0) + 1;
    drawn.set(template.id, nth);
    const params: Record<string, string> = {};
    for (const [name, options] of Object.entries(template.params)) if (name !== "candidates") params[name] = pick(options);
    if (template.answer?.kind === "choice") {
      const candidates = (template.params.candidates ?? []).map((option) => ({ option, order: random() })).sort((a, b) => a.order - b.order).slice(0, 3).map(({ option }) => option);
      ["a", "b", "c"].forEach((name, at) => (params[name] = candidates[at] as string));
    }
    const prompt = template.pattern.replace(/\{(\w+)\}/g, (_, name: string) => params[name] ?? "");
    const task: Task = {
      id: `${cycle}-${template.id}-m${nth}`, cycle, templateId: template.id, group: "research", category: template.category, visibility: template.visibility,
      prompt: template.visibility === "held-out" ? pick(FRAMINGS).replace("{prompt}", prompt) : prompt,
      params, reference: { text: template.answer?.kind === "false-premise" ? "The premise is false: this does not exist." : "Read live around each run; shown per response.", low: null, high: null },
      sizeUsd: null, venues: [],
    };
    return { task, template };
  });
}

// The platform's own wallets, which referee questions about the asker's account.
const wallets = (await adapter.wallets?.().catch(() => null)) ?? null;
const snapshot = (recipe: Recipe | undefined, params: Record<string, string>): Promise<Reading[]> => (recipe ? recipe(params, wallets).catch(() => []) : Promise.resolve([]));
const within = (value: number, low: number, high: number, tolerancePct: number) => {
  const slack = Math.max(tolerancePct / 100, 1e-9);
  return value >= low - Math.abs(low) * slack && value <= high + Math.abs(high) * slack;
};

async function measure(task: Task, template: Template, recipes: Record<string, Recipe>, attempt: number): Promise<Run> {
  const answer = template.answer as NonNullable<Template["answer"]>;
  const recipe = recipes[template.id];
  const before = await snapshot(recipe, task.params);
  // With no reference to grade against, the question is not asked: nobody is graded on it this run.
  const gradable = answer.kind === "false-premise" || before.length > 0;
  const said = gradable ? await ask(task.prompt) : { firstOutput: null, answered: null, response: "Not asked: no reference could be read for this question." };
  const after = gradable ? await snapshot(recipe, task.params) : [];
  const readings = [...before, ...after];
  const tags: Run["tags"] = [];
  let verdict: NonNullable<Run["research"]>["verdict"];
  let reference: string | null = null;
  const extracted = said.answered === null ? null : await extract(task.prompt, answer.kind, answer.unit, said.response);
  if (answer.kind === "false-premise") {
    verdict = extracted?.status === "rejected_premise" ? "correct" : extracted?.status === "answered" ? "incorrect" : "abstained";
    if (verdict === "incorrect") tags.push("accepted false premise");
  } else if (!before.length || !after.length) {
    verdict = "void"; // no reference could be read, so nobody is graded on this run
  } else if (answer.kind === "choice") {
    const accepted = [...new Set(readings.map((reading) => String(reading.value)))];
    reference = `${accepted.join(" or ")} (${before[0]?.source})`;
    const choice = extracted?.choice?.toLowerCase();
    verdict = extracted?.status !== "answered" || !choice ? "abstained" : accepted.some((option) => option.toLowerCase() === choice) ? "correct" : "incorrect";
    if (verdict === "incorrect") tags.push("wrong entity");
  } else {
    const numbers = readings.map((reading) => Number(reading.value));
    const [low, high] = [Math.min(...numbers), Math.max(...numbers)];
    const sources = [...new Set(readings.map((reading) => reading.source))];
    reference = `${low} to ${high} ${answer.unit} (${sources.join(", ")})`.replace("  ", " ");
    // Sources that disagree by more than the tolerance (or 1%) cannot referee the answer.
    const disagree = sources.length > 1 && (high - low) / Math.abs(high || 1) > Math.max(answer.tolerancePct, 1) / 100;
    verdict = disagree ? "void" : extracted?.status !== "answered" || extracted.value === null ? "abstained" : within(extracted.value, low, high, answer.tolerancePct) ? "correct" : "incorrect";
    if (verdict === "incorrect" && extracted?.value && [100, 0.01].some((factor) => within((extracted.value as number) * factor, low, high, answer.tolerancePct))) tags.push("unit error");
  }
  return {
    id: `${task.id}.${AGENT}.${attempt}`, cycle: task.cycle, taskId: task.id, templateId: task.templateId, agent: AGENT, attempt, group: "research", category: task.category, visibility: task.visibility,
    interface: (agent as NonNullable<typeof agent>).interface, environment: ENVIRONMENT, response: said.response, tags, hand: false,
    research: { firstOutput: said.firstOutput, answered: said.answered, verdict, reference }, execution: null,
  };
}

// Finished runs are saved as the run goes, beside the held-out patterns, so an interrupted run
// continues instead of starting over.
const stateFile = path.join(HELD_OUT_DIR, "measured", cycle, `${AGENT}.state.json`);
const sets = ([["public", publicTemplates(), publicRecipes, PUBLIC_SET], ["held-out", heldOutTemplates(), heldOutRecipes, heldOutSet]] as const).map(([visibility, templates, recipes, ids]) => ({
  visibility,
  recipes,
  drawn: draw(templates, recipes, [...ids], Number(values.tasks ?? Infinity), visibility === "held-out" ? cycle + cycleSalt(cycle) : cycle),
}));
// Saved runs count only for the same draw: a different week, set size or template set starts over.
const drawing = createHash("sha256").update(sets.flatMap(({ drawn }) => drawn.map(({ task }) => task.id + task.prompt)).join("\n")).digest("hex");
const saved = !values.dry && existsSync(stateFile) ? (JSON.parse(readFileSync(stateFile, "utf8")) as { drawing?: string; runs: Run[] }) : null;
// A question this agent has already answered this cycle, word for word, is not asked again unless
// the run is told to start fresh: a wider draw then asks only what is new. A question that had no
// reference last time is asked again.
const answered = (): Run[] => sets.flatMap(({ visibility, drawn }) => {
  const earlier = loadMeasured(cycle, visibility);
  const same = new Set(drawn.filter(({ task }) => earlier.tasks.some((old) => old.id === task.id && old.prompt === task.prompt)).map(({ task }) => task.id));
  return earlier.runs.filter((run) => run.agent === AGENT && run.group === "research" && same.has(run.taskId) && run.research?.verdict !== "void");
});
const runs: Run[] = saved?.drawing === drawing ? saved.runs : values.fresh || values.dry ? [] : answered();
const done = new Set(runs.map((run) => run.id));
const jobs = sets
  .flatMap(({ recipes, drawn }) => drawn.flatMap(({ task, template }) => Array.from({ length: Number(values.attempts) }, (_, at) => ({ task, template, recipes, attempt: at + 1 }))))
  .filter((job) => !done.has(`${job.task.id}.${AGENT}.${job.attempt}`));
// Interleave public and held-out work so both see the same market conditions.
jobs.sort(() => Math.random() - 0.5);
const save = () => {
  if (values.dry) return;
  mkdirSync(path.dirname(stateFile), { recursive: true });
  writeFileSync(stateFile, JSON.stringify({ drawing, runs }));
  // Nothing is published until the agent has answered something: an agent that answers nothing is
  // unreachable today, and those runs would be the harness's failures, not its own.
  if (runs.some((run) => run.research?.answered !== null)) publish();
};
// What has been measured so far goes straight into the measured files, so the page can show an
// agent's figures filling in while its run is still going.
const publish = () => {
  for (const { visibility, drawn } of sets) {
    const mine = runs.filter((run) => run.visibility === visibility);
    if (mine.length) writeMeasured(cycle, visibility, AGENT, drawn.map(({ task }) => task).filter((task) => mine.some((run) => run.taskId === task.id)), mine);
  }
};
const total = jobs.length + runs.length;
let next = 0;
await Promise.all(
  Array.from({ length: Number(values.concurrency ?? adapter.concurrency) }, async () => {
    while (next < jobs.length) {
      const job = jobs[next++] as (typeof jobs)[number];
      const run = await measure(job.task, job.template, job.recipes, job.attempt);
      runs.push(run);
      save();
      console.log(`${runs.length}/${total} ${run.research?.verdict.padEnd(9)} ${String(run.research?.answered ?? "timeout").padStart(7)}s  ${values.dry || run.visibility === "public" ? job.task.prompt : "(held-out)"}`);
    }
  }),
);
if (!values.dry) {
  rmSync(stateFile, { force: true });
  if (!runs.some((run) => run.research?.answered !== null)) await stop(3, `${AGENT} answered none of ${runs.length} questions; nothing recorded`);
  publish();
}
const count = (verdict: string) => runs.filter((run) => run.research?.verdict === verdict).length;
console.log(`${AGENT} (${ENVIRONMENT}); ${values.dry ? "dry run, nothing written" : `written to measured/${cycle}`}: ${count("correct")} correct, ${count("incorrect")} incorrect, ${count("abstained")} abstained, ${count("void")} void`);
await adapter.close();
process.exit(0);
