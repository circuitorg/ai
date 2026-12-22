import * as fs from "node:fs";
import * as path from "node:path";
import {
  REPO_ROOT,
  formatPct,
  listStrategySlugs,
  readJson,
  readJsonl,
  recomputeFromCurve,
  round2,
} from "./stats";
import type {
  BacktestMetrics,
  CanaryWalletRegistry,
  EquityPoint,
  PaperSnapshot,
  ReconcileReport,
  ReconcileRow,
} from "./types";

export function buildReconcileReport(): ReconcileReport {
  const slugs = listStrategySlugs();
  const snapshots = readJsonl<PaperSnapshot>("live-tracks/paper-snapshots.jsonl");
  const wallets = readJson<CanaryWalletRegistry>("live-tracks/wallets.json");

  const latestPaperBySlug = new Map<string, PaperSnapshot>();
  for (const snap of snapshots) {
    const prev = latestPaperBySlug.get(snap.slug);
    if (!prev || snap.as_of_utc >= prev.as_of_utc) {
      latestPaperBySlug.set(snap.slug, snap);
    }
  }

  const walletBySlug = new Map(wallets.wallets.map((w) => [w.slug, w]));
  const rows: ReconcileRow[] = slugs.map((slug) => {
    const metrics = readJson<BacktestMetrics>(`strategies/${slug}/backtest-metrics.json`);
    const curve = readJsonl<EquityPoint>(`strategies/${slug}/equity.jsonl`);
    const calc = recomputeFromCurve(curve, metrics);
    const paper = latestPaperBySlug.get(slug);
    const wallet = walletBySlug.get(slug);

    const paperMetric = paper
      ? paper.paper_net_apr_pct !== null
        ? `${formatPct(paper.paper_net_apr_pct)} net APR (${paper.window_label})`
        : paper.paper_return_pct !== null
          ? `${formatPct(paper.paper_return_pct)} (${paper.window_label})`
          : `${paper.status} (${paper.window_label})`
      : "tracked in nightly feed";

    const trackCStatus = wallet
      ? `active (${wallet.network})`
      : `pending owner wallet approval (${wallets.proposed_budget_usd})`;

    return {
      slug,
      name: metrics.name,
      venue: metrics.venue,
      track_a_backtest_return_pct: round2(calc.netReturnPct),
      track_a_window_days: metrics.window_days,
      track_a_max_dd_pct: metrics.max_drawdown_pct,
      track_b_paper_status: paper ? paper.status : "untracked",
      track_b_paper_metric: paperMetric,
      track_c_onchain_status: trackCStatus,
      implementation_shortfall_bps: null,
    };
  });

  return {
    schema: "circuit-reconcile/v1",
    generated_from_committed_artifacts: true,
    tracks_live: [
      "Track A: Deterministic Historical Replay",
      "Track B: Live Paper Track (monorepo #9421/#9433 & staging soak)",
    ],
    tracks_pending:
      wallets.status === "active"
        ? []
        : [
            `Track C: Live On-Chain Canary Wallets (${wallets.proposed_budget_usd}, pending owner wallet approval)`,
          ],
    strategies: rows,
  };
}

if (import.meta.main) {
  const report = buildReconcileReport();
  const writeFlag = process.argv.includes("--write");
  if (writeFlag) {
    fs.writeFileSync(
      path.join(REPO_ROOT, "live-tracks/reconcile.json"),
      `${JSON.stringify(report, null, 2)}\n`,
    );
    console.log(`Wrote live-tracks/reconcile.json (${report.strategies.length} strategies).`);
  } else {
    console.log(JSON.stringify(report, null, 2));
  }
}
