import * as fs from "node:fs";
import * as path from "node:path";
import { runBacktestReplay } from "./backtest";
import { buildManifestContent, collectManifestFiles } from "./manifest";
import { buildReconcileReport } from "./reconcile";
import { REPO_ROOT, readJson } from "./stats";
import type { CanaryWalletRegistry, ReconcileReport } from "./types";

const SECRET_PATTERNS: Array<[string, RegExp]> = [
  ["local home path", /\/home\/[a-z0-9_-]+\//i],
  ["private key hex", /\b0x[a-fA-F0-9]{64}\b/],
  ["sk- api key", /\bsk-[a-zA-Z0-9]{20,}\b/],
  ["ghp token", /\bgh[ps]_[a-zA-Z0-9]{20,}\b/],
  ["AI footer", /Generated with Claude Code|Co-Authored-By:.*(?:Claude|Anthropic|OpenAI|GPT|Gemini)/i],
];

function checkHygiene(): string[] {
  const errors: string[] = [];
  for (const rel of collectManifestFiles()) {
    if (rel === "runner/verify.ts") continue;
    const text = fs.readFileSync(path.join(REPO_ROOT, rel), "utf8");
    for (const [label, re] of SECRET_PATTERNS) {
      if (re.test(text)) {
        errors.push(`Hygiene violation (${label}) in ${rel}`);
      }
    }
  }
  return errors;
}

function checkManifest(): string[] {
  const manifestPath = path.join(REPO_ROOT, "MANIFEST.sha256");
  if (!fs.existsSync(manifestPath)) {
    return ["Missing MANIFEST.sha256 (run `bun run manifest`)"];
  }
  const actual = fs.readFileSync(manifestPath, "utf8");
  const expected = buildManifestContent();
  if (actual !== expected) {
    return ["MANIFEST.sha256 mismatch against current repository files"];
  }
  return [];
}

function checkReconcile(): string[] {
  const committed = readJson<ReconcileReport>("live-tracks/reconcile.json");
  const computed = buildReconcileReport();
  if (JSON.stringify(committed) !== JSON.stringify(computed)) {
    return ["live-tracks/reconcile.json differs from recomputed output"];
  }
  const wallets = readJson<CanaryWalletRegistry>("live-tracks/wallets.json");
  if (!wallets.approved_by_owner && wallets.wallets.length > 0) {
    return ["live-tracks/wallets.json lists live wallets without approved_by_owner=true"];
  }
  return [];
}

function checkReadmeHonesty(): string[] {
  const readme = fs.readFileSync(path.join(REPO_ROOT, "README.md"), "utf8");
  const required = [
    "## Where This Breaks",
    "25%",
    "2022-12-15",
    "Track C",
    "bun run verify",
    "macro-trend",
  ];
  return required
    .filter((token) => !readme.includes(token))
    .map((token) => `README.md missing required honesty/repro token: ${token}`);
}

const started = performance.now();
const replayFailures = runBacktestReplay(["--all"]);
const errors = [
  ...(replayFailures > 0 ? [`Backtest replay reported ${replayFailures} mismatches`] : []),
  ...checkReconcile(),
  ...checkReadmeHonesty(),
  ...checkHygiene(),
  ...checkManifest(),
];

const elapsed = ((performance.now() - started) / 1000).toFixed(2);
if (errors.length > 0) {
  for (const err of errors) console.error(`VERIFY FAIL: ${err}`);
  process.exit(1);
}
console.log(
  `VERIFY OK (${collectManifestFiles().length} files SHA-256 verified, 6 strategies recomputed, 0 hygiene issues in ${elapsed}s).`,
);
