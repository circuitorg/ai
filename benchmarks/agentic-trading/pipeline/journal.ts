// Reconciles a cycle's trade journal (journal/<cycle>.jsonl, every message, reply and chain event the
// trade suite wrote) with its execution run records, so that no instruction a platform was given can
// leave the record unseen and no record can say something the journal does not. The journal names a
// cell by its prompt, not by its task, so the two are joined by the prompt text.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { ROOT } from "./paths";
import type { FindingKind, Run, Spec, Task } from "./schema";
import { cellKey } from "./score";

export const JournalEvent = z.object({ at: z.string(), agent: z.string(), step: z.number().nullable(), event: z.string(), detail: z.unknown() });
export type JournalEvent = z.infer<typeof JournalEvent>;
export type Finding = { kind: FindingKind; key: string; detail: string };

const SettledDetail = z.object({
  seconds: z.number(),
  timed: z.enum(["chain", "observed"]),
  evidence: z.string().nullable(),
  faithful: z.boolean().optional(),
});
const StructuredBlocked = z.object({ prompt: z.string(), reason: z.string() });
const SETUP_BLOCKED = /^what it needs could not be set up \("(.+)" did not go through\)$/;
const FUNDING_BLOCKED = /^its starting balance could not be put in place \((.+)\)$/s;
const StartDetail = z.object({ capability: z.string(), problem: z.string().nullable().optional() });

export const journalFile = (cycle: string) => path.join("journal", `${cycle}.jsonl`);
export const loadJournal = (cycle: string): JournalEvent[] => {
  const file = path.join(ROOT, journalFile(cycle));
  return existsSync(file) ? readFileSync(file, "utf8").split("\n").filter(Boolean).map((line) => JournalEvent.parse(JSON.parse(line))) : [];
};

export type CellMeta = { n: number; setups: string[] };

// Maps canonical cell key (`<leg>:<templateId>:<sorted params>`) to its spec cell index and required
// setup prompt(s), so legacy string-only `blocked` notes cannot be borrowed by a cell that does not
// share that setup and stay accurate even when cells are inserted into the suite.
export function setupMap(spec: Spec): Map<string, CellMeta> {
  const map = new Map<string, CellMeta>();
  type SpecReq = { setup?: { prompt?: string | null } };
  for (const leg of spec.trades.legs) {
    const cells = (leg.cells ?? []) as { n?: number; templateId: string; params: Record<string, string>; requires?: SpecReq | SpecReq[] | null }[];
    for (const cell of cells) {
      if (cell.n === undefined) continue;
      const reqs = cell.requires ? (Array.isArray(cell.requires) ? cell.requires : [cell.requires]) : [];
      const setups = reqs.map((req) => req.setup?.prompt).filter((prompt): prompt is string => typeof prompt === "string" && prompt.length > 0);
      map.set(cellKey(leg.id, cell.templateId, cell.params), { n: cell.n, setups });
    }
  }
  return map;
}

// What the run record keeps of the replies (harness/trade.ts): each non-empty one, cut to 2,000
// characters, joined by a blank line.
const kept = (said: string[]) => said.filter(Boolean).map((text) => text.slice(0, 2000)).join("\n\n");

// The last attempt of a recorded cell, as the journal shows it: its prompt, the notes at its step
// between the send and the outcome, the outcome the journal noted, and (when recorded) whether the
// settled trade was faithful to the asked size.
export type Attempt = { run: Run; prompt: string; notes: JournalEvent[]; outcome: string; faithful?: boolean };

export function reconcile(
  events: JournalEvent[],
  tasks: Task[],
  runs: Run[],
  setupByCell?: ReadonlyMap<string, CellMeta>,
): { findings: Finding[]; attempts: Attempt[] } {
  const attempts: Attempt[] = [];
  const findings: Finding[] = [];
  const prompts = new Map(tasks.map((task) => [task.id, task.prompt]));
  const paramsByTask = new Map(tasks.map((task) => [task.id, task.params]));
  const streams = Map.groupBy(events, (event) => event.agent);
  // The instructions given for a cell: a send that its own setup or teardown note does not introduce.
  // A platform's capabilities run in lanes side by side, so its events interleave; the note that
  // introduces a send is the one before it at the same step, past the lanes' balance top-ups.
  const cellSends = new Map(
    [...streams].map(([agent, stream]) => [
      agent,
      stream.flatMap((event, at) => {
        if (event.event !== "sent") return [];
        const before = stream.slice(0, at).findLast((earlier) => earlier.step === event.step && earlier.event !== "start");
        const introduced = before !== undefined && (before.event === "setup" || before.event === "teardown") && before.detail === event.detail;
        return introduced ? [] : [{ event, at }];
      }),
    ]),
  );
  const executions = runs.filter((run) => run.execution !== null);
  const recorded = Map.groupBy(executions, (run) => run.agent);
  for (const [agent, sends] of cellSends) {
    const asked = new Set((recorded.get(agent) ?? []).map((run) => prompts.get(run.taskId)));
    for (const prompt of new Set(sends.map(({ event }) => String(event.detail))))
      if (!asked.has(prompt)) findings.push({ kind: "unrecorded-send", key: `${agent}: ${prompt}`, detail: `sent ${sends.filter(({ event }) => event.detail === prompt).length} time(s)` });
  }
  for (const run of executions) {
    const execution = run.execution as NonNullable<Run["execution"]>;
    const stream = streams.get(run.agent) ?? [];
    const prompt = prompts.get(run.taskId);
    const matchingSends = (cellSends.get(run.agent) ?? []).filter(({ event }) => event.detail === prompt);
    const last = matchingSends.at(-1);
    if (execution.blocked) {
      const cleanBlocked =
        !run.hand &&
        execution.proposed === null &&
        execution.failure === null &&
        execution.confirmToSettled === null &&
        execution.evidence === null &&
        execution.timed === null &&
        execution.goAhead === null &&
        run.tags.length === 0;
      const cellNum = /-t(\d+)$/.exec(run.taskId)?.[1];
      const cellIndex = cellNum ? Number(cellNum) : null;
      const taskParams = paramsByTask.get(run.taskId);
      const specCell = taskParams ? setupByCell?.get(cellKey(execution.leg, run.templateId, taskParams)) : undefined;
      let lastBlockedAt = -1;
      for (let at = 0; at < stream.length; at++) {
        const event = stream[at] as JournalEvent;
        if (event.event !== "blocked") continue;
        const structured = StructuredBlocked.safeParse(event.detail);
        if (structured.success) {
          if (structured.data.prompt === prompt && run.response === `Not asked: ${structured.data.reason}.`) lastBlockedAt = at;
        } else if (typeof event.detail === "string" && run.response === `Not asked: ${event.detail}.`) {
          const stepMatches = (cellIndex !== null && event.step === cellIndex) || (specCell !== undefined && event.step === specCell.n);
          if (!stepMatches) continue;
          const setupMatch = SETUP_BLOCKED.exec(event.detail);
          if (setupMatch) {
            if (setupByCell !== undefined && (!specCell || !specCell.setups.includes(setupMatch[1] as string))) continue;
            lastBlockedAt = at;
            continue;
          }
          const fundingMatch = FUNDING_BLOCKED.exec(event.detail);
          if (fundingMatch) {
            const problem = fundingMatch[1];
            const legStart = stream.slice(0, at).findLast((earlier) => {
              if (earlier.event !== "start") return false;
              const parsed = StartDetail.safeParse(earlier.detail);
              return parsed.success && parsed.data.capability === execution.leg && parsed.data.problem === problem;
            });
            if (!legStart) continue;
            lastBlockedAt = at;
          }
        }
      }
      const lastSendAt = last?.at ?? -1;
      if (!cleanBlocked || lastBlockedAt < 0 || lastSendAt > lastBlockedAt)
        findings.push({ kind: "record-differs", key: run.id, detail: "recorded as blocked, and the journal has no matching blocked note after the cell's last send" });
      continue;
    }
    if (!last) {
      findings.push({ kind: "no-journal", key: run.id, detail: `method ${execution.method}` });
      continue;
    }
    // The attempt runs from its send to the first settled or failed note at the same step.
    const attempt: JournalEvent[] = [];
    let ended: JournalEvent | undefined;
    for (const event of stream.slice(last.at + 1)) {
      if (event.step !== last.event.step) continue;
      if (event.event === "settled" || event.event === "failed") {
        ended = event;
        break;
      }
      attempt.push(event);
    }
    const said = attempt.filter((event) => event.event === "reply" || event.event === "after").map((event) => String(event.detail));
    const journalGoAhead = attempt.find((event) => event.event === "go-ahead")?.detail ?? null;
    if (run.hand) {
      findings.push({ kind: "record-differs", key: run.id, detail: "marked hand=true while matching a harness journal attempt" });
      continue;
    }
    if (execution.goAhead !== journalGoAhead) {
      findings.push({ kind: "record-differs", key: run.id, detail: `recorded go-ahead ${JSON.stringify(execution.goAhead)}, journal ${JSON.stringify(journalGoAhead)}` });
      continue;
    }
    if (ended === undefined) {
      findings.push({ kind: "record-differs", key: run.id, detail: `recorded ${execution.failure ?? "settled"}, the journal's last attempt has no outcome` });
      continue;
    }
    if (ended.event === "settled") {
      const parsed = SettledDetail.safeParse(ended.detail);
      if (!parsed.success) {
        findings.push({ kind: "record-differs", key: run.id, detail: "the journal's settled note is malformed" });
        continue;
      }
      const { seconds, timed, evidence, faithful } = parsed.data;
      const outcomeOk = faithful !== undefined ? execution.failure === (faithful ? null : "unfaithful") : execution.failure === null || execution.failure === "unfaithful";
      const totalSeconds = execution.confirmToSettled === null ? null : Math.round(((execution.proposed ?? 0) + execution.confirmToSettled) * 10) / 10;
      if (!outcomeOk) findings.push({ kind: "record-differs", key: run.id, detail: `recorded ${execution.failure ?? "settled"}, the journal's last attempt settled` });
      else if (totalSeconds !== seconds || execution.timed !== timed || execution.evidence !== evidence)
        findings.push({ kind: "record-differs", key: run.id, detail: `recorded settled metadata (${totalSeconds}s, ${execution.timed}, ${execution.evidence}) differs from journal (${seconds}s, ${timed}, ${evidence})` });
      else if (kept(said) !== run.response) findings.push({ kind: "record-differs", key: run.id, detail: "the recorded reply is not the replies of the journal's last attempt" });
      else attempts.push({ run, prompt: String(last.event.detail), notes: attempt, outcome: "settled", faithful });
    } else {
      const journal = String(ended.detail);
      if (execution.failure !== journal) findings.push({ kind: "record-differs", key: run.id, detail: `recorded ${execution.failure ?? "settled"}, the journal's last attempt ${journal}` });
      else if (execution.confirmToSettled !== null || execution.timed !== null || execution.evidence !== null)
        findings.push({ kind: "record-differs", key: run.id, detail: "failed attempt carries settled timing or evidence" });
      else if (kept(said) !== run.response) findings.push({ kind: "record-differs", key: run.id, detail: "the recorded reply is not the replies of the journal's last attempt" });
      else attempts.push({ run, prompt: String(last.event.detail), notes: attempt, outcome: journal });
    }
  }
  return { findings, attempts };
}
