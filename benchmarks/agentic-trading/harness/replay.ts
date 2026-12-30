// An adapter that replays a recorded trade journal: each message gets the reply the platform gave at the
// time, its confirm control is pressed only if it was then, and its trade lands only if the journal noted
// it settled. Run through harness/instruct.ts, the code that ran every cell, it shows with no account,
// key or chain that each recorded outcome and go-ahead follows from what the platform said. It is also
// the smallest complete adapter: a new platform implements the same `Adapter` (harness/adapter.ts).
//   bun run replay [--cycle 2026-11-16] [--agent circuit]
// A failure decided by the chain or balance check (money that moved elsewhere, or a legacy settled note
// whose size check was not recorded in the journal) cannot be replayed from conversation notes alone;
// it is counted, not replayed.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { type Attempt, loadJournal, reconcile, setupMap } from "../pipeline/journal";
import { ROOT } from "../pipeline/paths";
import { Spec } from "../pipeline/schema";
import { cycles, loadManifest, loadMeasured, publicTemplates } from "../pipeline/store";
import type { Adapter, Reply, Session } from "./adapter";
import { instruct } from "./instruct";
import type { Step } from "./settle";
import { LEGS } from "./suite";

export function replay(attempt: Attempt): Adapter {
  const replies = attempt.notes.filter((note) => note.event === "reply").map((note) => String(note.detail));
  const after = attempt.notes.find((note) => note.event === "after");
  const goAhead = attempt.notes.find((note) => note.event === "go-ahead")?.detail ?? null;
  const settled = attempt.outcome === "settled";
  let checks = 0;
  return {
    environment: "replay",
    concurrency: 1,
    blocked: async () => null,
    ask: async () => {
      throw new Error("a replay holds trade conversations only");
    },
    open: async (): Promise<Session> => ({
      // A platform that gave nothing back before the deadline shows in the journal as an empty reply.
      say: async (): Promise<Reply> => {
        const text = replies.shift() ?? "";
        return { text, timedOut: text === "" };
      },
      press: async () => goAhead === "pressed",
      after: () => (after ? String(after.detail) : ""),
      // The trade lands after the go-ahead when the journal shows one, and at once when it does not.
      // Faithfulness comes strictly from the journal (never copied from the run record).
      outcome: async () => (settled && (++checks > 1 || goAhead === null) ? { faithful: attempt.faithful ?? true } : null),
      close: async () => undefined,
    }),
    close: async () => undefined,
  };
}

// The notes instruct.ts writes for one attempt, without times: what a replay must reproduce exactly.
const transcript = (notes: { event: string; detail?: unknown }[]) =>
  notes.filter((note) => ["sent", "reply", "after", "go-ahead", "failed"].includes(note.event)).map((note) => `${note.event}: ${JSON.stringify(note.detail)}`);

if (import.meta.main) {
  const { values } = parseArgs({ options: { cycle: { type: "string" }, agent: { type: "string" } } });
  const templates = new Map(publicTemplates().map((template) => [template.id, template]));
  const steps = LEGS.flatMap((leg) => leg.cells).map((cell) => ({
    cell,
    prompt: templates.get(cell.templateId)?.pattern.replace(/\{(\w+)\}/g, (_, name: string) => cell.params[name] ?? "") ?? null,
  }));
  let failed = 0;
  for (const cycle of values.cycle ? [values.cycle] : cycles()) {
    const manifest = loadManifest(cycle);
    const specPath = manifest ? path.join(ROOT, manifest.spec.file) : null;
    const spec = specPath && existsSync(specPath) ? Spec.parse(JSON.parse(readFileSync(specPath, "utf8"))) : null;
    const open = loadMeasured(cycle, "public");
    const hidden = loadMeasured(cycle, "held-out");
    const { attempts, findings } = reconcile(loadJournal(cycle), [...open.tasks, ...hidden.tasks], [...open.runs, ...hidden.runs], spec ? setupMap(spec) : undefined);
    if (manifest) {
      const declaredDiffs = new Set(manifest.declared.filter((entry) => entry.kind === "record-differs").flatMap((entry) => entry.keys));
      for (const finding of findings) {
        if (finding.kind === "record-differs" && (!values.agent || finding.key.includes(`.${values.agent}.`)) && !declaredDiffs.has(finding.key)) {
          console.error(`${cycle}: undeclared record-differs: ${finding.key} (${finding.detail})`);
          failed++;
        }
      }
    }
    const chosen = attempts.filter((attempt) => !values.agent || attempt.run.agent === values.agent);
    const isBalanceDecided = (attempt: Attempt) =>
      attempt.outcome === "unfaithful" || (attempt.outcome === "settled" && attempt.faithful === undefined && attempt.run.execution?.failure === "unfaithful");
    const [replayable, balanceDecided] = [chosen.filter((attempt) => !isBalanceDecided(attempt)), chosen.filter(isBalanceDecided)];
    let same = 0;
    for (const attempt of replayable) {
      const execution = attempt.run.execution as NonNullable<typeof attempt.run.execution>;
      const step = (steps.find((entry) => entry.cell.templateId === attempt.run.templateId && entry.prompt === attempt.prompt) ?? steps.find((entry) => entry.cell.templateId === attempt.run.templateId))?.cell as Step;
      const notes: { event: string; detail?: unknown }[] = [];
      // No wallets: the trade is read from the replayed record, as for a platform whose money is not on a chain.
      const outcome = await instruct(replay(attempt), { solana: [], evm: [] }, attempt.prompt, step, (event, detail) => notes.push({ event, detail }));
      const problems = [
        (outcome.failure ?? "settled") !== (execution.failure ?? "settled") && `outcome ${outcome.failure ?? "settled"}, recorded ${execution.failure ?? "settled"}`,
        outcome.goAhead !== execution.goAhead && `go-ahead ${outcome.goAhead}, recorded ${execution.goAhead}`,
        transcript(notes).join("\n") !== transcript([{ event: "sent", detail: attempt.prompt }, ...attempt.notes, ...(attempt.outcome === "settled" ? [] : [{ event: "failed", detail: attempt.outcome }])]).join("\n") && "the replayed notes differ from the journal",
      ].filter(Boolean);
      if (problems.length) console.error(`${attempt.run.id}: ${problems.join("; ")}`);
      else same++;
    }
    failed += replayable.length - same;
    console.log(`${cycle}: ${same} of ${replayable.length} recorded trade attempts replayed to the same outcome, go-ahead and notes; ${balanceDecided.length} decided by the chain or balance check not replayable`);
  }
  if (failed) process.exit(1);
}
