import {
  formatPct,
  listStrategySlugs,
  readJson,
  readJsonl,
  recomputeFromCurve,
} from "./stats";
import type { BacktestMetrics, EquityPoint, StrategyParams } from "./types";

function selectSlugs(argv: string[]): string[] {
  const all = listStrategySlugs();
  if (argv.includes("--all") || argv.length === 0) return all;
  const idx = argv.indexOf("--strategy");
  if (idx !== -1 && argv[idx + 1]) {
    const slug = argv[idx + 1] as string;
    if (!all.includes(slug)) {
      throw new Error(`Unknown strategy "${slug}". Available: ${all.join(", ")}`);
    }
    return [slug];
  }
  return all;
}

export function runBacktestReplay(argv: string[] = ["--all"]): number {
  const slugs = selectSlugs(argv);
  const rows: string[] = [];
  rows.push(
    "| Strategy | Venue | Window | Start -> End | Net Return | Curve DD | Full DD | Baseline | Residual |",
  );
  rows.push("| --- | --- | ---: | --- | ---: | ---: | ---: | --- | ---: |");

  let failures = 0;
  for (const slug of slugs) {
    const params = readJson<StrategyParams>(`strategies/${slug}/params.json`);
    const metrics = readJson<BacktestMetrics>(`strategies/${slug}/backtest-metrics.json`);
    const curve = readJsonl<EquityPoint>(`strategies/${slug}/equity.jsonl`);
    const calc = recomputeFromCurve(curve, metrics);

    const retDelta = Math.abs(calc.netReturnPct - metrics.net_return_pct);
    const ddDelta = Math.abs(calc.curveMaxDrawdownPct - metrics.curve_max_drawdown_pct);
    const depositDelta = Math.abs(calc.startEquityUsd - params.deposit_usd);

    if (retDelta > 0.05 || ddDelta > 0.05 || depositDelta > 0.05 || calc.pnlResidualUsd > 0.05) {
      failures++;
      console.error(
        `FAIL ${slug}: retDelta=${retDelta.toFixed(4)} ddDelta=${ddDelta.toFixed(4)} depositDelta=${depositDelta.toFixed(4)} pnlResidual=${calc.pnlResidualUsd.toFixed(4)}`,
      );
    }

    rows.push(
      `| ${slug} | ${metrics.venue} | ${metrics.window_days}d | $${calc.startEquityUsd.toFixed(0)} -> $${calc.endEquityUsd.toFixed(2)} | ${formatPct(calc.netReturnPct)} | ${calc.curveMaxDrawdownPct.toFixed(2)}% | ${metrics.max_drawdown_pct.toFixed(2)}% | ${metrics.baseline_name} (${formatPct(metrics.baseline_return_pct)}) | $${calc.pnlResidualUsd.toFixed(4)} |`,
    );
  }

  console.log(rows.join("\n"));
  console.log(
    `\nReplayed ${slugs.length} strategies from committed raw JSONL (${failures} mismatches).`,
  );
  return failures;
}

if (import.meta.main) {
  const failures = runBacktestReplay(process.argv.slice(2));
  process.exit(failures === 0 ? 0 : 1);
}
