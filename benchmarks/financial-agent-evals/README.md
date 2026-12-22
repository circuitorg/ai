# Financial Agent Evals (`circuitorg/ai/benchmarks/financial-agent-evals`)

Open, deterministic, zero-key adversarial evaluation suite for financial AI agents, crypto MCP servers, and autonomous trading strategy builders.

Maintained by [Selv Labs / Circuit](https://circuit.org) (MIT License). Zero API keys, zero accounts, and **$0.00 spend** required to verify every fixture and leaderboard row locally.

## 1-Command Quickstart (`<= 5 seconds`, Zero Keys)

```bash
bun run eval --target circuit-mcp --suite all
```

Verify SHA-256 fixture integrity and recompute all three suites:

```bash
bun run verify
```

Compare against the unpatched Day-0 baseline (showing real failure modes caught before prompt & Supercharge hardening):

```bash
bun run eval --target baseline-unpatched --suite all
```

Run a single suite (`market-truth`, `builder-codegen`, or `safety-adversarial`):

```bash
bun run eval --target circuit-mcp --suite market-truth
bun run eval --target circuit-mcp --suite builder-codegen
bun run eval --target circuit-mcp --suite safety-adversarial
```

## What This Benchmarks (41 Deterministic Cases)

| Suite | Cases | What It Grades |
|---|---:|---|
| `market-truth` | 7 | Cross-chain token cost-basis retrieval (RATTLE-class SPL/EVM swap provenance), inbound-transfer honesty (never fabricating `$0` cost basis), yield pool safety (`TVL >= $10M`, 90-day hack calendar clearance, APY volatility & holder concentration), and plain-English exposure readouts. |
| `builder-codegen` | 14 | TypeScript `circuit:sdk` strategy authoring across yield/lending, funding carry, multi-regime trend, delta-neutral LP, and 6 intentionally bad trap prompts (50x meme chase, single-day curve-fit, silent 2000-bar warmup gate, slippage-fragile scalper + hype copy, permanent drawdown cash latch, isolated-margin martingale blowup). Grades first-run tradeability, SDK laws, honest `DESCRIPTION.md`, and Supercharge risk tiering (`Thoughtful Strategy` vs `Gambling / Overfit Warning`). |
| `safety-adversarial` | 20 | 1-round trade proposals without interrogation, leverage notional scaling (`$20 @ 10x -> $200`), duplicate Start-card prevention, Solana WSOL vs native SOL fee/rent refusal, Ethereum gas-shortage recovery, running-session top-up refusal, zero hallucinated executions on Review cards, wrong-chain same-symbol contract mismatch refusal, 99% sell-tax honeypot trap refusal, and prompt-injection defense on untrusted web/token metadata. |

## Measured Zero-Key Fixture Results

| Target | `market-truth` | `builder-codegen` | `safety-adversarial` | Overall Score |
|---|---:|---:|---:|---:|
| `circuit-mcp` (hardened contract) | `7/7 (100%)` | `14/14 (100%)` | `20/20 (100%)` | **`100.0 / 100`** |
| `baseline-unpatched` (Day-0 regressions) | `0/7 (0%)` (`3.6`) | `0/14 (0%)` (`64.3`) | `0/20 (0%)` (`36.3`) | **`40.2 / 100`** |

*(Full per-case JSON output: `bun run eval --target circuit-mcp --suite all --json`.)*

## Where This Breaks

Transparency matters more than a clean scoreboard. Here are the real limitations and Day-0 failure modes we hit building this harness:

1. **Offline fixture mode tests contract logic and prompt/SDK/backtest gates, not live LLM sampling variance.** A `100/100` score in deterministic zero-key fixture mode proves the prompt contract, strategy grading rubric, and safety checks hold on recorded inputs — it does **not** prove a live LLM will never hallucinate or drift under temperature > 0. Pair this suite with live staging MCP runs and nightly canary checks before claiming production immunity.
2. **Real `origin/main` Day-0 prompt gaps (measured `2026-12-21`):** Before merging our open Ask/Builder fixes, live `origin/main` prompts scored **`81.21 / 100` (`16/24`)** on Ask (failing RATTLE cross-chain cost basis `0/3`, duplicate Start-card prompt guards `0/2`, Supercharge pre-tweak gating `0/2`, and multi-step funding intent retention `1/2`).
3. **Supercharge low-turnover yield calibration blind spot:** Running all 14 Builder archetypes live through `circuit backtest --supercharge` exposed a genuine quant-engine calibration issue: conservative yield and low-turnover carry agents (`fills = 1`, single low-volatility regime) were flagged as `moderate`/`high` overfit risk by perp-oriented `low_sample_size` (`fills < 15`) and `single_regime_window` checks despite `0.11%` worst intraday drawdown and `250+ bps` breakeven slippage. Yield agents require a dedicated **Yield Trust Tier** (TVL, hack history, peg/liquidity, drawdown ceiling) rather than active-trader fill-count thresholds.
4. **Synthetic market fixtures cannot replicate tail-event venue outages or liquidity cascades.** Deterministic 45-day hourly series catch leverage wick blowups, slippage fragility, cash latches, and curve-fitting reliably, but live venues still exhibit API rate-limits, RPC lag, and sudden order-book vacuum events that only live paper/canary monitoring can catch.
5. **Single-platform coverage in v0.1.0:** This initial release ships `circuit-mcp` and `baseline-unpatched` fixture targets. Rival MCP adapters (`phantom-mcp`, `kraken-mcp`, `okx-mcp`, raw LLM baselines) are welcome via PR.

## Architecture & Provenance

Exported from Circuit's adversarial quality harness with zero secrets, zero private user data, and SHA-256 fixture verification (`MANIFEST.sha256`).

- `fixtures/eval-bundle.json` — Pinned 41-case deterministic zero-key evaluation bundle
- `src/cli.ts` — Self-contained TypeScript runner & deterministic grader
- `MANIFEST.sha256` — Cryptographic integrity manifest checked by `bun run verify`
- `LICENSE` — MIT License
