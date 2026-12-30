import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import type { BacktestMetrics, EquityPoint } from "./types";

export const REPO_ROOT = path.resolve(import.meta.dir, "..");

export function readJson<T>(relPath: string): T {
  const full = path.join(REPO_ROOT, relPath);
  return JSON.parse(fs.readFileSync(full, "utf8")) as T;
}

export function readJsonl<T>(relPath: string): T[] {
  const full = path.join(REPO_ROOT, relPath);
  const raw = fs.readFileSync(full, "utf8").trim();
  if (!raw) return [];
  return raw.split("\n").map((line, idx) => {
    try {
      return JSON.parse(line) as T;
    } catch (err) {
      throw new Error(`Invalid JSONL in ${relPath}:${idx + 1}: ${String(err)}`);
    }
  });
}

export function sha256File(relPath: string): string {
  const buf = fs.readFileSync(path.join(REPO_ROOT, relPath));
  return crypto.createHash("sha256").update(buf).digest("hex");
}

export function listStrategySlugs(): string[] {
  const dir = path.join(REPO_ROOT, "strategies");
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

export interface CurveRecompute {
  points: number;
  startTimestamp: string;
  endTimestamp: string;
  startEquityUsd: number;
  endEquityUsd: number;
  netPnlUsd: number;
  netReturnPct: number;
  curveMaxDrawdownPct: number;
  pnlResidualUsd: number;
  cagrPct: number | null;
}

export function recomputeFromCurve(
  points: EquityPoint[],
  metrics: BacktestMetrics,
): CurveRecompute {
  if (points.length < 2) {
    throw new Error(`${metrics.slug}: equity.jsonl requires at least 2 points`);
  }
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) throw new Error(`${metrics.slug}: missing curve bounds`);
  let peak = first.equity_usd;
  let maxDd = 0;
  let prevMs = -Infinity;
  for (const pt of points) {
    const ms = Date.parse(pt.t);
    if (!Number.isFinite(ms) || ms < prevMs) {
      throw new Error(`${metrics.slug}: non-monotonic timestamp ${pt.t}`);
    }
    prevMs = ms;
    if (!Number.isFinite(pt.equity_usd) || pt.equity_usd <= 0) {
      throw new Error(`${metrics.slug}: invalid equity ${pt.equity_usd} at ${pt.t}`);
    }
    if (pt.equity_usd > peak) peak = pt.equity_usd;
    const dd = ((peak - pt.equity_usd) / peak) * 100;
    if (dd > maxDd) maxDd = dd;
  }
  const startEq = first.equity_usd;
  const endEq = last.equity_usd;
  const netPnl = endEq - startEq;
  const netRetPct = (netPnl / startEq) * 100;
  const d = metrics.decomposition;
  const identity =
    d.gross_price_or_yield_usd +
    d.funding_or_borrow_usd -
    Math.abs(d.fees_usd) -
    Math.abs(d.slippage_and_other_costs_usd);
  const pnlResidualUsd = Math.abs(d.net_pnl_usd - identity);
  const cagrPct =
    metrics.window_days >= 180
      ? (Math.pow(endEq / startEq, 365 / metrics.window_days) - 1) * 100
      : null;
  return {
    points: points.length,
    startTimestamp: first.t,
    endTimestamp: last.t,
    startEquityUsd: startEq,
    endEquityUsd: endEq,
    netPnlUsd: netPnl,
    netReturnPct: netRetPct,
    curveMaxDrawdownPct: maxDd,
    pnlResidualUsd,
    cagrPct,
  };
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function formatPct(n: number): string {
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(2)}%`;
}
