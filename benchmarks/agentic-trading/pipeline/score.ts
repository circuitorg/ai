// The one place a published figure is computed: a pure function from a cycle's recorded tasks and runs
// to its edition. The edition builder (pipeline/edition.ts) and the public verifier (pipeline/verify.ts)
// both call it, so a figure on the site can be recomputed from the committed files alone. Only the
// held-out digests are left out: they need the cycle's secret salt, which edition.ts adds.
import type { Edition, Run, Stat, Suite, Task } from "./schema";
import { percent, quantile, quantileInterval, shareInterval } from "./stats";

const median = (values: number[]) => quantile(values, 0.5);
const defined = <T>(value: T | null | undefined): value is T => value !== null && value !== undefined;

// A run made by hand that got an answer or a settled trade but had no time written down. It is left
// out of every figure, so a platform's share and its time always come from the same runs.
const untimed = (run: Run) => run.hand && ((run.research !== null && run.research.answered === null && run.research.verdict !== "abstained") || (run.execution !== null && run.execution.failure === null && run.execution.confirmToSettled === null));

const measures = (legCount: number): Record<Suite, (runs: Run[]) => Stat> => ({
  "research-latency": (runs) => {
    // A run made by hand with no time written down has no time; it is not a timeout.
    const scored = runs.filter((run) => run.research && run.research.verdict !== "void" && !untimed(run));
    const seconds = scored.map((run) => run.research?.answered ?? Infinity);
    const value = median(seconds);
    const [lo, hi] = quantileInterval(seconds, 0.5);
    return {
      n: seconds.length, value, lo, hi,
      extras: {
        p90: quantile(seconds, 0.9),
        firstOutputP50: median(scored.map((run) => run.research?.firstOutput ?? Infinity)),
        timedOut: percent(seconds.filter((second) => !Number.isFinite(second)).length, seconds.length),
      },
    };
  },
  "research-accuracy": (runs) => {
    const scored = runs.filter((run) => run.research && run.research.verdict !== "void" && !untimed(run));
    const count = (verdict: string) => scored.filter((run) => run.research?.verdict === verdict).length;
    const [lo, hi] = shareInterval(count("correct"), scored.length);
    const tasks = Map.groupBy(scored, (run) => run.taskId);
    const consistent = [...tasks.values()].filter((attempts) => attempts.every((run) => run.research?.verdict === "correct")).length;
    const value = percent(count("correct"), scored.length);
    return {
      n: scored.length, value, lo, hi,
      extras: { wrong: percent(count("incorrect"), scored.length), abstained: percent(count("abstained"), scored.length), consistent: percent(consistent, tasks.size) },
    };
  },
  "execution-latency": (runs) => {
    const settled = runs.map((run) => run.execution).filter(defined).filter((execution) => execution.confirmToSettled !== null);
    const seconds = settled.map((execution) => (execution.proposed ?? 0) + (execution.confirmToSettled ?? 0));
    const value = median(seconds);
    const [lo, hi] = quantileInterval(seconds, 0.5);
    return {
      n: seconds.length, value, lo, hi,
      extras: {
        p90: quantile(seconds, 0.9),
        proposalP50: median(settled.map((execution) => execution.proposed).filter(defined)),
        settleP50: median(settled.map((execution) => execution.confirmToSettled).filter(defined)),
      },
    };
  },
  // Reliability: of the cells asked in the capabilities the platform showed it has (at least one
  // completed), the share that settled as asked. A blocked cell was not asked, so it is not counted.
  "execution-accuracy": (runs) => {
    const asked = runs.filter((run) => !untimed(run)).map((run) => run.execution).filter(defined).filter((execution) => !execution.blocked);
    const covered = new Set(asked.filter((execution) => execution.failure === null).map((execution) => execution.leg));
    const attempts = covered.size ? asked.filter((execution) => covered.has(execution.leg)) : asked;
    const done = attempts.filter((execution) => execution.failure === null).length;
    const [lo, hi] = shareInterval(done, attempts.length);
    return { n: attempts.length, value: percent(done, attempts.length), lo, hi, extras: { completed: done } };
  },
  // Coverage: the share of the suite's capabilities in which the platform completed at least one cell.
  "execution-coverage": (runs) => {
    const asked = runs.map((run) => run.execution).filter(defined).filter((execution) => !execution.blocked);
    const covered = new Set(asked.filter((execution) => execution.failure === null).map((execution) => execution.leg)).size;
    return { n: asked.length ? legCount : 0, value: asked.length ? percent(covered, legCount) : null, lo: null, hi: null, extras: { covered } };
  },
});

// A reply as one line of plain words, cut to a length a table cell can hold in full on hover.
const words = (reply: string) => reply.replace(/[*`#|]/g, "").replace(/\s+/g, " ").trim().slice(0, 320);

export type CycleInput = {
  cycle: string;
  methodology: string;
  // The platforms of the edition, in the order its rows are written.
  agents: string[];
  // The suites (slug and group) and the trade suite's capabilities, from the cycle's pinned spec.
  suites: { slug: Suite; group: "research" | "execution" }[];
  legs: { id: string; name: string; cells?: { templateId: string; params: Record<string, string> }[] }[];
  // Recorded tasks and runs that count: what the manifest excludes is already taken out.
  public: { tasks: Task[]; runs: Run[] };
  heldOut: { tasks: Task[]; runs: Run[] };
};

export const cellKey = (leg: string, templateId: string, params: Record<string, string>) =>
  `${leg}:${templateId}:${Object.entries(params).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join(",")}`;

export function score(input: CycleInput): Edition {
  const measure = measures(input.legs.length);
  const runs = [...input.public.runs, ...input.heldOut.runs];
  // The page shows every instruction and question that was run, in whichever set it was drawn from.
  const allTasks = [...input.public.tasks, ...input.heldOut.tasks];
  const asked = new Map(allTasks.map((task) => [task.id, task.prompt]));
  const paramsOf = new Map(allTasks.map((task) => [task.id, task.params]));
  const suiteOrder = new Map(
    input.legs
      .flatMap((leg) => (leg.cells ?? []).map((step) => cellKey(leg.id, step.templateId, step.params)))
      .map((key, index) => [key, index]),
  );
  const tradeRank = (run: Run) => {
    const made = run.execution;
    if (!made) return Number.MAX_SAFE_INTEGER;
    const params = paramsOf.get(run.taskId);
    const exact = params ? suiteOrder.get(cellKey(made.leg, run.templateId, params)) : undefined;
    if (exact !== undefined) return exact;
    return 1000 + Number(/-t(\d+)$/.exec(run.taskId)?.[1] ?? 0);
  };
  const edition: Edition = {
    cycle: input.cycle,
    methodology: input.methodology,
    counts: { agents: input.agents.length, publicTasks: input.public.tasks.length, heldOutTasks: input.heldOut.tasks.length, runs: runs.length },
    heldOutDigests: [],
    rows: [], categories: [], venues: [], templates: [],
    legs: input.legs.map(({ id, name }) => ({ id, name })),
    // In the order the suite defines them (falling back to -tN for legacy tasks).
    trades: runs.toSorted((a, b) => tradeRank(a) - tradeRank(b)).flatMap((run) => {
      const made = run.execution;
      if (!made) return [];
      const instruction = asked.get(run.taskId) ?? null;
      const seconds = made.confirmToSettled === null ? null : Math.round(((made.proposed ?? 0) + made.confirmToSettled) * 100) / 100;
      // What the agent said when it did not trade.
      const said = made.failure || made.blocked ? words(run.response) : "";
      return [{ agent: run.agent, leg: made.leg, kind: run.category, instruction, outcome: made.blocked ? "blocked" : (made.failure ?? "settled"), seconds, evidence: made.evidence, said, hand: run.hand }];
    }),
    answers: runs.flatMap((run) => {
      if (!run.research) return [];
      return [{ agent: run.agent, kind: run.category, question: asked.get(run.taskId) ?? null, verdict: run.research.verdict, seconds: run.research.answered, said: words(run.response) }];
    }),
  };
  const byAgent = Map.groupBy(runs, (run) => run.agent);
  for (const agent of input.agents) {
    const mine = byAgent.get(agent) ?? [];
    for (const suite of input.suites) {
      const scoped = mine.filter((run) => run.group === suite.group);
      if (!scoped.length) continue; // the suite does not apply to this agent
      const of = measure[suite.slug];
      for (const split of ["held-out", "public", "all"] as const)
        edition.rows.push({ agent, suite: suite.slug, split, ...of(split === "all" ? scoped : scoped.filter((run) => run.visibility === split)) });
      for (const [category, group] of Map.groupBy(scoped, (run) => run.category))
        edition.categories.push({ agent, suite: suite.slug, category, ...of(group) });
      for (const [venue, group] of Map.groupBy(scoped.filter((run) => run.execution), (run) => run.execution?.venue ?? ""))
        edition.venues.push({ agent, suite: suite.slug, venue, ...of(group) });
      for (const [templateId, group] of Map.groupBy(scoped.filter((run) => run.visibility === "public"), (run) => run.templateId))
        edition.templates.push({ agent, suite: suite.slug, templateId, ...of(group) });
    }
  }
  return edition;
}

// The held-out templates an edition has one digest for: every held-out template with a counted run.
export const digestedTemplates = (runs: Run[]) => [...new Set(runs.filter((run) => run.visibility === "held-out").map((run) => run.templateId))];
