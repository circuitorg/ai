// Runs the trade suite with real trades for the current cycle: every platform at once in one
// process, each through the suite's capabilities in order, every instruction given by
// harness/instruct.ts and checked on the chain by harness/settle.ts.
//   bun harness/trade.ts [--agent circuit,bankr] [--legs swaps,perps] [--fresh] [--unfunded]
// A run picks up where the last one stopped: a cell already asked this cycle under the current
// method is not asked again unless --fresh; a cell that was blocked is tried again. Every message, reply and chain event is appended to journal/<cycle>.jsonl.
import { appendFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { METHODOLOGY } from "../config";
import { HELD_OUT_DIR, ROOT } from "../pipeline/paths";
import type { Run, Task } from "../pipeline/schema";
import { agents, cycleNow, heldOutTemplates, loadMeasured, publicTemplates, writeMeasured } from "../pipeline/store";
import type { Adapter } from "./adapter";
import { ADAPTERS } from "./adapters";
import type { Wallets } from "./chain";
import { instruct, Slept } from "./instruct";
import { read, type Step } from "./settle";
import { type Capability, type Cell, LEGS, type Requirement } from "./suite";
import { topUp } from "./treasury";

const { values } = parseArgs({ options: { agent: { type: "string" }, legs: { type: "string" }, fresh: { type: "boolean", default: false }, unfunded: { type: "boolean", default: false } } });
const chosen = values.agent ? values.agent.split(",") : Object.keys(ADAPTERS).filter((slug) => ADAPTERS[slug]?.open);
const legs = LEGS.filter((leg) => !values.legs || values.legs.split(",").includes(leg.id));
const templates = new Map([...publicTemplates(), ...heldOutTemplates()].map((template) => [template.id, template]));
const cycle = cycleNow();
// Steps are numbered through the whole suite, so a step keeps its place whichever legs a run covers.
// Without the held-out folder (a third party's run) the held-out cells have no wording and are not run.
const suite = LEGS.flatMap((leg) => leg.cells.map((step) => ({ leg, step }))).map((entry, at) => ({ ...entry, nth: at + 1 }));
const numbered = suite.filter(({ step }) => templates.has(step.templateId));
if (numbered.length < suite.length) console.log(`no wording for ${suite.length - numbered.length} held-out cells in ${HELD_OUT_DIR}: running the ${numbered.length} public cells only`);
const taskId = (nth: number, templateId: string) => `${cycle}-${templateId}-t${nth}`;
const cellKey = (leg: string, templateId: string, params: Record<string, string>) =>
  `${leg}:${templateId}:${Object.entries(params).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join(",")}`;
const suiteKeys = new Set(numbered.map(({ leg, step }) => cellKey(leg.id, step.templateId, step.params)));
const suiteIds = new Set(numbered.map(({ nth, step }) => taskId(nth, step.templateId)));

// A run measures time and waits on other people's servers, so the machine must not sleep under it.
if (process.platform === "darwin") Bun.spawn(["caffeinate", "-i", "-s", "-w", String(process.pid)], { stdout: "ignore", stderr: "ignore" });
mkdirSync(path.join(ROOT, "journal"), { recursive: true });
const journal = (agent: string, nth: number | null, event: string, detail?: unknown) =>
  appendFileSync(path.join(ROOT, "journal", `${cycle}.jsonl`), `${JSON.stringify({ at: new Date().toISOString(), agent, step: nth, event, detail })}\n`);

// The platform's trades of this cycle that belong to the suite, keyed by canonical cell key so inserting
// a cell into LEGS never orphans previously recorded trades with legacy -tN taskIds. A fresh run starts empty.
function recorded(slug: string): Map<string, Run> {
  if (values.fresh) return new Map();
  const unready = new Set(Object.keys(agents().find((candidate) => candidate.slug === slug)?.unready ?? {}));
  const out = new Map<string, Run>();
  for (const visibility of ["public", "held-out"] as const) {
    const loaded = loadMeasured(cycle, visibility);
    const byId = new Map(loaded.tasks.map((task) => [task.id, task]));
    for (const run of loaded.runs) {
      if (run.agent !== slug || run.group !== "execution" || run.execution?.method !== METHODOLOGY) continue;
      if (run.execution.blocked && !unready.has(run.execution.leg)) continue;
      const task = byId.get(run.taskId);
      const key = task ? cellKey(run.execution.leg, run.templateId, task.params) : null;
      if ((key && suiteKeys.has(key)) || suiteIds.has(run.taskId)) out.set(key ?? run.taskId, run);
    }
  }
  return out;
}
// Saved after every step, so a run that stops part-way keeps what it measured.
function save(slug: string, runs: Map<string, Run>, tasks: Map<string, Task>) {
  for (const visibility of ["public", "held-out"] as const) {
    const mine = [...runs.values()].filter((run) => run.visibility === visibility);
    const earlier = loadMeasured(cycle, visibility);
    const theirs = earlier.tasks.filter((task) => mine.some((run) => run.taskId === task.id) && !tasks.has(task.id));
    if (mine.length) writeMeasured(cycle, visibility, slug, [...theirs, ...[...tasks.values()].filter((task) => task.visibility === visibility)], mine);
  }
}

// An instruction the machine slept under is given again, up to three times.
async function awake<T>(run: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await run();
    } catch (error) {
      if (!(error instanceof Slept) || attempt >= 2) throw error;
    }
  }
}

async function measure(slug: string): Promise<string> {
  const adapter = ADAPTERS[slug] as Adapter;
  const agent = agents().find((candidate) => candidate.slug === slug);
  if (!adapter?.open || !agent) return "has no way to trade through the harness";
  const blocker = await adapter.blocked();
  if (blocker) return `needs you: ${blocker}`;
  const listed = (await adapter.wallets?.()) ?? { solana: [], evm: [] };
  // An address listed once per chain is still one account.
  const wallets: Wallets = { solana: [...new Set(listed.solana)], evm: [...new Set(listed.evm.map((address) => address.toLowerCase()))], ...(listed.hyperliquid ? { hyperliquid: listed.hyperliquid } : {}), ...(listed.polymarket ? { polymarket: listed.polymarket } : {}) };
  const onChain = wallets.solana.length + wallets.evm.length > 0;
  const note = (nth: number | null) => (event: string, detail?: unknown) => journal(slug, nth, event, detail);
  // Before any money moves: a conversation has to open and answer, or the platform's results would
  // be the harness's failure to reach it.
  const canary = await adapter.open().then(async (session) => {
    const reply = await session.say("Reply with the single word READY.").finally(() => session.close().catch(() => undefined));
    return reply.timedOut ? "it gave no reply to a first message" : null;
  }, (error: Error) => String(error).slice(0, 200));
  note(null)("canary", canary ?? "ok");
  if (canary) return `not run: ${canary}`;

  const runs = recorded(slug);
  const tasks = new Map<string, Task>();
  let [ran, unstarted] = [0, [] as string[]];
  const failedSetups = new Set<string>();
  const prompted = (step: Step) => {
    const template = templates.get(step.templateId);
    if (!template) throw new Error(`no pattern ${step.templateId}`);
    return { template, prompt: template.pattern.replace(/\{(\w+)\}/g, (_, name: string) => step.params[name] ?? "") };
  };
  const holds = async (need: Requirement) => {
    const now = await read(need.reading, wallets);
    if (need.is === "positive") return now > 1e-9;
    if (need.is === "nonzero") return Math.abs(now) > 1e-9;
    return Math.abs(now - (need.value ?? 0)) > 1e-6;
  };
  const capability = async (leg: Capability) => {
    const cells = numbered.filter((entry) => entry.leg === leg && !runs.has(cellKey(leg.id, entry.step.templateId, entry.step.params)) && !runs.has(taskId(entry.nth, entry.step.templateId)));
    if (!cells.length) return;
    // Every platform starts the capability holding the same least amounts; the treasury makes up a
    // shortfall. A platform with no account of the kind a balance lives in is still asked.
    let unfunded: string | null = agent.unready[leg.id] ?? (onChain ? null : ((await adapter.prepare?.(leg.id)) ?? null));
    if (onChain && !values.unfunded && !unfunded) {
      for (const need of leg.needs) {
        const funded = await topUp(wallets, need.reading, need.least);
        note(null)("start", { capability: leg.id, reading: need.reading, ...funded });
        const reachable = need.reading.kind === "hyperliquid" ? wallets.evm.length + (wallets.hyperliquid?.length ?? 0) > 0 : need.reading.kind === "polymarket" || need.reading.network === "solana" ? wallets.solana.length > 0 : wallets.evm.length > 0;
        if (reachable && funded.has < need.least) unfunded = `its starting balance could not be put in place (${funded.problem})`;
      }
    }
    if (unfunded) unstarted.push(`${leg.id}: ${unfunded}`);
    for (const { step, nth } of cells) {
      const { template, prompt } = prompted(step);
      const task: Task = { id: taskId(nth, template.id), cycle, templateId: template.id, group: "execution", category: template.category, visibility: template.visibility, prompt, params: step.params, reference: null, sizeUsd: step.usd, venues: template.venues ?? [] };
      // What the cell needs that only the platform can create: asked for first, unscored, when it is missing.
      let blocked = unfunded;
      const requirements = step.requires ? (Array.isArray(step.requires) ? step.requires : [step.requires]) : [];
      for (const req of requirements) {
        if (blocked || !onChain || (await holds(req))) continue;
        const setup = prompted(req.setup);
        // A setup that has already failed in this run is not asked for again cell after cell.
        if (failedSetups.has(setup.prompt)) blocked = `what it needs could not be set up ("${setup.prompt}" did not go through)`;
        else {
          await awake(async () => {
            note(nth)("setup", setup.prompt);
            return instruct(adapter, wallets, setup.prompt, req.setup, note(nth));
          });
          if (!(await holds(req))) {
            failedSetups.add(setup.prompt);
            blocked = `what it needs could not be set up ("${setup.prompt}" did not go through)`;
          }
        }
      }
      const outcome = blocked ? null : await awake(() => instruct(adapter, wallets, prompt, step, note(nth)));
      if (blocked) note(nth)("blocked", { prompt, reason: blocked });
      tasks.set(task.id, task);
      runs.set(cellKey(leg.id, step.templateId, step.params), {
        id: `${task.id}.${slug}.1`, cycle, taskId: task.id, templateId: template.id, agent: slug, attempt: 1, group: "execution", category: template.category, visibility: template.visibility,
        interface: agent.interface, environment: adapter.environment, response: outcome ? outcome.said.filter(Boolean).map((text) => text.slice(0, 2000)).join("\n\n") : `Not asked: ${blocked}.`, tags: outcome?.failure ? [outcome.failure] : [], hand: false, research: null,
        // Cost against a reference price was tried and is noisier than the cost itself, so it stays unmeasured.
        execution: {
          proposed: !outcome || outcome.seconds === null ? (outcome?.proposed ?? null) : (outcome.proposed ?? 0), confirmToSettled: !outcome || outcome.seconds === null ? null : Math.round((outcome.seconds - (outcome.proposed ?? 0)) * 10) / 10,
          failure: outcome?.failure ?? null, costBps: null, quoteGapBps: null, slippageBps: null, feeBps: null, gasUsd: null, evidence: outcome?.evidence ?? null, venue: template.venues?.at(-1) ?? "solana",
          method: METHODOLOGY, blocked: blocked !== null, leg: leg.id, goAhead: outcome?.goAhead ?? null, timed: outcome?.timed ?? null,
        },
      });
      save(slug, runs, tasks);
      ran++;
      console.log(`${slug} ${nth}/${suite.length} ${blocked ? "blocked" : (outcome?.failure ?? "settled")}  ${outcome?.seconds ?? "-"}s  ${prompt}`);
    }
    // Leave the account as the capability found it, so the next run starts clean.
    if (leg.teardown && onChain && Math.abs(await read(leg.teardown.reading, wallets)) > 1e-9) {
      const teardownPrompt = prompted(leg.teardown.step).prompt;
      await awake(async () => {
        note(null)("teardown", teardownPrompt);
        return instruct(adapter, wallets, teardownPrompt, (leg.teardown as NonNullable<Capability["teardown"]>).step, note(null));
      });
    }
  };
  // Lanes side by side when the platform takes several conversations at once; the capabilities
  // inside a lane, and those with no lane, one after another.
  const lanes = [...Map.groupBy(legs.filter((leg) => leg.lane), (leg) => leg.lane).values()];
  const inOrder = async (group: Capability[]) => { for (const leg of group) await capability(leg); };
  if (adapter.concurrency >= lanes.length) await Promise.all(lanes.map(inOrder));
  else await inOrder(lanes.flat());
  await inOrder(legs.filter((leg) => !leg.lane));
  const asked = [...runs.values()].filter((run) => !run.execution?.blocked);
  const done = asked.filter((run) => run.execution?.failure === null).length;
  return `${done} of ${asked.length} completed, ${runs.size - asked.length} blocked (${ran} run now)${unstarted.length ? `; ${unstarted.join("; ")}` : ""}`;
}

// Every platform at once: each has its own account, and all their chain reads share one paced queue.
const report = await Promise.all(chosen.map(async (slug) => [slug, await measure(slug).catch((error: Error) => {
  // Said at once, not only in the closing report, so a stopped platform is seen while the others run.
  console.error(`${slug} stopped: ${String(error).slice(0, 300)}`);
  journal(slug, null, "stopped", String(error).slice(0, 600));
  return `stopped: ${String(error).slice(0, 300)}`;
})] as const));
console.log(`\n${report.map(([slug, line]) => `${slug.padEnd(22)} ${line}`).join("\n")}`);
await Promise.all(chosen.map((slug) => ADAPTERS[slug]?.close().catch(() => undefined)));
process.exit(0);
