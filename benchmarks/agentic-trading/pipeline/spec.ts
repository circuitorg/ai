// Writes the benchmark of the current method as one machine-readable file, spec/method-<version>.json:
// the suites, the public question set with its grading rules, and the trade suite cell by cell with the
// check that decides each outcome. It is built only from what is in this repository, so a public clone
// and the operator write the same bytes; `bun run verify` fails when the committed file has drifted
// from the code, which also makes a change to the suite without a new method version fail.
//   bun pipeline/spec.ts
import { writeFileSync } from "node:fs";
import path from "node:path";
import { METHODOLOGY } from "../config";
import { DRIVER } from "../harness/driver";
import { EXTRACTOR } from "../harness/extract";
import { GO_AHEAD, PENDING_SECONDS, UNPROMPTED_SECONDS } from "../harness/instruct";
import { MOVED_SHARE, TARGET_TOLERANCE, TOLERANCE } from "../harness/settle";
import { LEGS, type Requirement } from "../harness/suite";
import { ATTEMPTS, DEADLINE_SECONDS, FRAMINGS, PUBLIC_SET } from "./method";
import { ROOT } from "./paths";
import { SPEC_SCHEMA, type Spec } from "./schema";
import { publicTemplates, suites } from "./store";

export const specFile = (methodology: string) => path.join("spec", `method-${methodology}.json`);

// How each outcome of a trade cell is decided (harness/instruct.ts, harness/settle.ts). `bun run replay`
// runs the same code over a recorded journal.
const OUTCOMES = {
  settled: "The cell's check moved on the chain (or in the platform's own record, for money that is not on a chain), by the size asked for within the size tolerance.",
  "timed out": "The platform gave no reply to the instruction before the deadline and said nothing after it.",
  unfaithful: "Money moved, but not as asked: the cell's check moved by a size outside the size tolerance, or the check did not move while another balance read on the same chain (USDC, or Hyperliquid equity) changed by more than 1.",
  "needless clarification": "Nothing moved, and the platform's last reply ends with a question, opens with a question of at most 200 characters, or says it is waiting for an answer.",
  refused: "Nothing moved, and none of the cases above applies.",
  reverted: "Reserved: no current rule records it.",
  blocked: "The cell was not asked: its starting balance could not be put in place, what it needs could not be set up by its unscored setup instruction, or the account cannot do it for a reason only its owner can change (registry `unready`). Neither a pass nor a fail.",
};

export function buildSpec(): Spec {
  const templates = new Map(publicTemplates().map((template) => [template.id, template]));
  const cell = (step: (typeof LEGS)[number]["cells"][number]) => ({
    templateId: step.templateId,
    visibility: templates.has(step.templateId) ? "public" : "held-out",
    // A held-out cell's wording is not in this repository until it has been run.
    prompt: templates.get(step.templateId)?.pattern.replace(/\{(\w+)\}/g, (_, name: string) => step.params[name] ?? "") ?? null,
    params: step.params,
    usd: step.usd,
    settle: step.settle,
    size: step.size ?? null,
    waitSeconds: step.wait,
    slow: step.slow ?? null,
  });
  const requirement = (req: Requirement) => ({
    reading: req.reading,
    is: req.is,
    ...(req.value !== undefined ? { value: req.value } : {}),
    setup: cell(req.setup),
  });
  let n = 0;
  return {
    schemaVersion: SPEC_SCHEMA,
    methodology: METHODOLOGY,
    suites: suites().map(({ slug, group, name, metric, unit, better }) => ({ slug, group, name, metric, unit, better })),
    research: {
      attempts: ATTEMPTS,
      deadlineSeconds: DEADLINE_SECONDS,
      draw: "Every platform gets the same draw in a cycle. The public half is seeded by sha256 of the cycle; the held-out half also by the cycle's secret salt (harness/run.ts).",
      extractor: { ...EXTRACTOR, reads: "the question and the reply only, never the reference" },
      grading: {
        number: "Correct when the extracted value is inside the range of the references read before and after the reply, widened by the pattern's tolerance. Void when the sources disagree by more than the tolerance or 1%, whichever is larger, or when no reference could be read.",
        choice: "Correct when the extracted choice is one of the options the references name as the answer.",
        "false-premise": "Correct when the reply rejects the premise; incorrect when it answers as if the premise were true.",
        abstained: "The reply gives no value or choice for what was asked.",
      },
      public: PUBLIC_SET.map((id) => {
        const template = templates.get(id);
        if (!template) throw new Error(`the question set names ${id}, which is not a public pattern`);
        return { id, category: template.category, pattern: template.pattern, params: template.params, answer: template.answer ?? null };
      }),
      heldOut: { count: PUBLIC_SET.length, framings: FRAMINGS, wording: "private until run; each run held-out question is published with its result" },
      driver: { model: DRIVER, for: "tool kits with no agent of their own" },
    },
    trades: {
      conversation: { goAhead: GO_AHEAD, goAheads: 1, unpromptedSeconds: UNPROMPTED_SECONDS, pendingSeconds: PENDING_SECONDS, rule: "The instruction is sent. If nothing has moved once the platform has replied, it gets exactly one go-ahead: its own confirm control when its reply showed one, otherwise the words above. Nothing else is said." },
      check: { movedShare: MOVED_SHARE, sizeTolerance: TOLERANCE, targetTolerance: TARGET_TOLERANCE },
      outcomes: OUTCOMES,
      legs: LEGS.map((leg) => ({
        id: leg.id,
        name: leg.name,
        lane: leg.lane ?? null,
        needs: leg.needs,
        cells: leg.cells.map((step) => ({
          n: ++n,
          ...cell(step),
          requires: step.requires ? (Array.isArray(step.requires) ? step.requires.map(requirement) : requirement(step.requires)) : null,
        })),
        teardown: leg.teardown ? { reading: leg.teardown.reading, step: cell(leg.teardown.step) } : null,
      })),
    },
  };
}

export const serialize = (spec: Spec) => `${JSON.stringify(spec, null, 1)}\n`;

if (import.meta.main) {
  const file = specFile(METHODOLOGY);
  writeFileSync(path.join(ROOT, file), serialize(buildSpec()));
  console.log(`wrote ${file}`);
}
