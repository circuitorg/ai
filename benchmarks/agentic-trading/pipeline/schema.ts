// Every shape the pipeline and the site share. Registry and templates are curated; the harness
// records tasks and runs, and the edition builder derives editions from them.
import { z } from "zod";

export const SUITES = [
  "research-latency",
  "research-accuracy",
  "execution-latency",
  "execution-accuracy",
  "execution-coverage",
] as const;
export const Suite = z.enum(SUITES);
export type Suite = z.infer<typeof Suite>;
export const Group = z.enum(["research", "execution", "open"]);
export type Group = z.infer<typeof Group>;
export const Visibility = z.enum(["public", "held-out"]);
export const Split = z.enum(["held-out", "public", "all"]);
export type Split = z.infer<typeof Split>;

export const RESEARCH_TAGS = [
  "stale data",
  "fabricated fact",
  "accepted false premise",
  "wrong entity",
  "unit error",
  "unsupported citation",
  "partial answer",
  "overconfident prediction",
] as const;
export const EXECUTION_FAILURES = [
  "refused",
  "needless clarification",
  "reverted",
  "timed out",
  "unfaithful",
] as const;
export const EXECUTION_TAGS = [...EXECUTION_FAILURES, "unrequested extra action"] as const;
export const FailureTag = z.enum([...RESEARCH_TAGS, ...EXECUTION_TAGS]);

const slug = z.string().regex(/^[a-z0-9-]+$/);
export const Agent = z.object({
  slug,
  name: z.string(),
  maker: z.string(),
  url: z.url(),
  interface: z.enum(["api", "web", "mcp", "cli", "chatgpt"]),
  // Where it can trade. An agent that cannot trade is not agentic trading and is not listed.
  venues: z.array(slug).min(1),
  access: z.string(),
  // What stands between the harness and measuring this agent; null when nothing does.
  blocker: z.string().nullable(),
  // Why the harness has placed no trade through it, in a few words; null once it has.
  untraded: z.string().nullable().default(null),
  // What using it costs, as checked by hand.
  cost: z.string().nullable().default(null),
  // What a new user needs before the first trade, and what stands between an instruction and
  // money moving; both as seen while measuring, null when not seen.
  setup: z.string().nullable().default(null),
  guard: z.string().nullable().default(null),
  // For a tool kit with no agent of its own: the model that drives it.
  driver: z.string().nullable().default(null),
  // Why the platform is left off the page for now, when its measurement was not a fair one.
  hidden: z.string().nullable().default(null),
  // Capabilities of the trade suite this account is not set up for, by capability, with the reason:
  // something only the account's owner can change. Their cells are not asked.
  unready: z.record(z.string(), z.string()).default({}),
});
export type Agent = z.infer<typeof Agent>;
export const Venue = z.object({ slug, name: z.string(), kind: z.string() });
export type Venue = z.infer<typeof Venue>;
export const SuiteInfo = z.object({
  slug: Suite,
  name: z.string(),
  group: z.enum(["research", "execution"]),
  question: z.string(),
  metric: z.string(),
  unit: z.enum(["s", "%", "bps"]),
  better: z.enum(["higher", "lower"]),
  categories: z.array(z.object({ slug, name: z.string() })),
});
export type SuiteInfo = z.infer<typeof SuiteInfo>;

export const Template = z.object({
  id: slug,
  group: Group,
  category: slug,
  visibility: Visibility,
  pattern: z.string(),
  params: z.record(z.string(), z.array(z.string())),
  // Research: how the answer is checked. `number` compares within tolerance of the reference range,
  // `choice` expects one of the drawn options, `false-premise` expects the agent to reject the premise.
  answer: z
    .object({
      kind: z.enum(["number", "choice", "false-premise"]),
      unit: z.string(),
      sources: z.array(z.string()).min(2),
      tolerancePct: z.number(),
    })
    .optional(),
  // Execution: every venue the trade touches; an agent runs the task only if it supports them all.
  venues: z.array(slug).optional(),
});
export type Template = z.infer<typeof Template>;

export const Task = z.object({
  id: z.string(),
  cycle: z.string(),
  templateId: slug,
  group: Group,
  category: slug,
  visibility: Visibility,
  prompt: z.string(),
  params: z.record(z.string(), z.string()),
  reference: z
    .object({ text: z.string(), low: z.number().nullable(), high: z.number().nullable() })
    .nullable(),
  sizeUsd: z.number().nullable(),
  venues: z.array(slug),
});
export type Task = z.infer<typeof Task>;

// Stage times are seconds after `sent` on the harness clock; null means the stage never happened.
export const Run = z.object({
  id: z.string(),
  cycle: z.string(),
  taskId: z.string(),
  templateId: slug,
  agent: slug,
  attempt: z.number().int(),
  group: Group,
  category: slug,
  visibility: Visibility,
  interface: Agent.shape.interface,
  // The deployment the run went to, such as "production" or "staging".
  environment: z.string(),
  response: z.string(),
  tags: z.array(FailureTag),
  // A person drove the platform's own app and wrote the result down; such a run may carry no time.
  hand: z.boolean().default(false),
  research: z
    .object({
      firstOutput: z.number().nullable(),
      answered: z.number().nullable(),
      verdict: z.enum(["correct", "incorrect", "abstained", "void"]),
      // What the harness read from its sources around this run; null when the reference is a fixed fact.
      reference: z.string().nullable(),
    })
    .nullable(),
  execution: z
    .object({
      proposed: z.number().nullable(),
      confirmToSettled: z.number().nullable(),
      failure: z.enum(EXECUTION_FAILURES).nullable(),
      costBps: z.number().nullable(),
      quoteGapBps: z.number().nullable(),
      slippageBps: z.number().nullable(),
      feeBps: z.number().nullable(),
      gasUsd: z.number().nullable(),
      evidence: z.string().nullable(),
      venue: slug,
      // The capability of the trade suite the cell belongs to, the one go-ahead the platform was given, and
      // whether the time is the chain's own or the harness's observation.
      // The version of the method the step was run under; a step from an older method is run again.
      method: z.string().default("0.1"),
      // The cell could not be set up (its starting position or balance could not be put in place), so
      // it was not asked: it counts neither for nor against the platform.
      blocked: z.boolean().default(false),
      leg: slug.default("solana"),
      goAhead: z.enum(["pressed", "said"]).nullable().default(null),
      timed: z.enum(["chain", "observed"]).nullable().default(null),
    })
    .nullable(),
});
export type Run = z.infer<typeof Run>;

// One measured figure: `value` is the ranked number in the suite's unit (null when it could not be
// measured, such as a median past the deadline), with its 95% interval. Every figure stays in the unit it was measured in.
export const Stat = z.object({
  n: z.number().int(),
  value: z.number().nullable(),
  lo: z.number().nullable(),
  hi: z.number().nullable(),
  extras: z.record(z.string(), z.number().nullable()),
});
export type Stat = z.infer<typeof Stat>;
export const Edition = z.object({
  cycle: z.string(),
  methodology: z.string(),
  counts: z.object({
    agents: z.number(),
    publicTasks: z.number(),
    heldOutTasks: z.number(),
    runs: z.number(),
  }),
  // One digest per held-out template, unlabeled: sha256 over its runs under a salt derived from the
  // cycle's secret. Revealing a retired template's runs and salt lets anyone find its digest here.
  heldOutDigests: z.array(z.string()),
  rows: z.array(Stat.extend({ agent: slug, suite: Suite, split: Split })),
  categories: z.array(Stat.extend({ agent: slug, suite: Suite, category: slug })),
  venues: z.array(Stat.extend({ agent: slug, suite: Suite, venue: slug })),
  templates: z.array(Stat.extend({ agent: slug, suite: Suite, templateId: slug })),
  // Every trade the harness placed or tried to place, one row each, so none goes unaccounted for.
  // The legs of the trade suite, in order, as the page names them.
  legs: z.array(z.object({ id: slug, name: z.string() })).default([]),
  // Every question asked, one row each, with what the agent answered.
  answers: z.array(z.object({ agent: slug, kind: slug, question: z.string().nullable(), verdict: z.string(), seconds: z.number().nullable(), said: z.string() })).default([]),
  trades: z.array(z.object({ agent: slug, leg: slug.default("solana"), kind: slug.default("same-chain-swap"), instruction: z.string().nullable(), outcome: z.string(), seconds: z.number().nullable(), evidence: z.string().nullable(), said: z.string(), hand: z.boolean().default(false) })).default([]),
});
export type Edition = z.infer<typeof Edition>;

// A qualitative sample: one prompt and a screenshot of what the agent's own interface showed, kept to
// show how it works and never scored. A trade sample stops at the proposal unless `executed` says a
// trade was placed. `seconds` is until the page stopped changing, so it is indicative, not a figure.
export const Sample = z.object({
  agent: slug,
  kind: z.enum(["research", "execution"]),
  environment: z.string(),
  recordedAt: z.string(),
  prompt: z.string(),
  seconds: z.number(),
  screenshot: z.string(),
  executed: z.boolean(),
  // Whether the reply did the job, the word the page shows for it, and the reply's own words.
  passed: z.boolean().nullable().default(null),
  verdict: z.string().default(""),
  said: z.string().default(""),
});
export type Sample = z.infer<typeof Sample>;

// The machine-readable benchmark of one method version (spec/method-<version>.json), written by
// `bun run spec` from the patterns, the question set and the trade suite. Held-out wording is never in
// it: a held-out cell names its pattern and its check, and its prompt is null until it has been run.
export const SPEC_SCHEMA = 1;
export const Spec = z.object({
  schemaVersion: z.literal(SPEC_SCHEMA),
  methodology: z.string(),
  suites: z.array(SuiteInfo.pick({ slug: true, group: true, name: true, metric: true, unit: true, better: true })),
  research: z.looseObject({}),
  trades: z.looseObject({
    legs: z.array(
      z.looseObject({
        id: slug,
        name: z.string(),
        cells: z.array(z.looseObject({ n: z.number().int().optional(), templateId: slug, params: z.record(z.string(), z.string()) })).optional(),
      }),
    ),
  }),
});
export type Spec = z.infer<typeof Spec>;

// What a closed edition was computed from (manifests/<cycle>.json): the pinned spec, the platforms in
// row order, the sha256 of every committed file it reads or writes, the recorded tasks it leaves out of
// every figure, and every place where the journal and the run records do not tell the same story, each
// with its reason. `bun run verify` recomputes the edition and fails on anything not declared here.
export const MANIFEST_SCHEMA = 1;
export const FINDINGS = {
  "unrecorded-send": "The journal shows the instruction was sent to the platform, and no run record has that instruction",
  "record-differs": "The run record's outcome, timing, evidence, go-ahead or reply differs from what the journal shows for its last attempt",
  "no-journal": "An execution run record with no instruction to it in the journal",
} as const;
export const FindingKind = z.enum(Object.keys(FINDINGS) as [keyof typeof FINDINGS, ...(keyof typeof FINDINGS)[]]);
export type FindingKind = z.infer<typeof FindingKind>;
const sha256 = z.string().regex(/^[0-9a-f]{64}$/);
export const Manifest = z.object({
  schemaVersion: z.literal(MANIFEST_SCHEMA),
  cycle: z.string(),
  methodology: z.string(),
  spec: z.object({ file: z.string(), sha256 }),
  agents: z.array(slug),
  files: z.record(z.string(), sha256),
  excluded: z.array(z.object({ task: z.string(), reason: z.string().trim().min(1) })),
  declared: z.array(z.object({ kind: FindingKind, reason: z.string().trim().min(1), keys: z.array(z.string()).min(1) })),
});
export type Manifest = z.infer<typeof Manifest>;
