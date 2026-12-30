export interface EquityPoint {
  t: string;
  equity_usd: number;
}

export interface PnlDecomposition {
  gross_price_or_yield_usd: number;
  funding_or_borrow_usd: number;
  fees_usd: number;
  slippage_and_other_costs_usd: number;
  net_pnl_usd: number;
  convention_note: string;
}

export interface AuditCorrectionNote {
  raw_published_return_pct: number;
  corrected_return_pct: number;
  reason: string;
}

export interface BacktestMetrics {
  schema: "circuit-strategy-benchmark/v1";
  slug: string;
  name: string;
  archetype: string;
  venue: string;
  report_url: string;
  agent_id: string;
  window_start: string;
  window_end: string;
  window_days: number;
  deposit_usd: number;
  end_equity_usd: number;
  net_return_pct: number;
  annualized_cagr_pct: number | null;
  max_drawdown_pct: number;
  curve_max_drawdown_pct: number;
  sharpe: number | null;
  win_rate_pct: number | null;
  trades_count: number;
  baseline_name: string;
  baseline_return_pct: number;
  baseline_max_drawdown_pct: number;
  decomposition: PnlDecomposition;
  audit_correction?: AuditCorrectionNote;
  long_horizon_proxy?: {
    window: string;
    venue_proxy: string;
    prod_with_halt_return_pct: number;
    no_halt_return_pct: number;
    max_drawdown_pct: number;
    halted_date: string | null;
    time_in_cash_pct: number;
  };
  provenance: {
    source_kind: string;
    verified_ledger_id: string;
  };
}

export interface StrategyParams {
  slug: string;
  name: string;
  venue: string;
  markets: string[];
  deposit_usd: number;
  rebalance_cadence: string;
  risk_controls: Record<string, string | number | boolean>;
  settings: Record<string, string | number | boolean>;
}

export interface PaperSnapshot {
  as_of_utc: string;
  slug: string;
  agent_id: string;
  track: "live_paper_session" | "paper_lending_benchmark" | "live_paper_highlight";
  env: "production" | "staging" | "local_replay_pr9421_pr9433";
  status: string;
  window_label: string;
  paper_net_apr_pct: number | null;
  paper_return_pct: number | null;
  source_ref: string;
  notes: string;
}

export interface CanaryWalletRegistry {
  schema: "circuit-canary-wallets/v1";
  track: "Track C (Live On-Chain Canary)";
  status: "pending_wallet_approval" | "active";
  proposed_budget_usd: string;
  proposed_wallet_count: string;
  approved_by_owner: boolean;
  wallets: Array<{
    slug: string;
    network: string;
    address: string;
    explorer_url: string;
    deposit_usd: number;
    activated_utc: string;
  }>;
  policy_note: string;
}

export interface ReconcileRow {
  slug: string;
  name: string;
  venue: string;
  track_a_backtest_return_pct: number;
  track_a_window_days: number;
  track_a_max_dd_pct: number;
  track_b_paper_status: string;
  track_b_paper_metric: string;
  track_c_onchain_status: string;
  implementation_shortfall_bps: number | null;
}

export interface ReconcileReport {
  schema: "circuit-reconcile/v1";
  generated_from_committed_artifacts: boolean;
  tracks_live: string[];
  tracks_pending: string[];
  strategies: ReconcileRow[];
}
