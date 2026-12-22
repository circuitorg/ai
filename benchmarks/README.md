# Circuit Open Benchmarks

All three public Circuit benchmark suites live in one repository (`github.com/circuitorg/ai`) so every figure, raw JSONL trace, and verification script can be audited offline from a single clone with zero API keys and zero accounts.

## Quick Verify (Offline, < 15 seconds)

```bash
git clone https://github.com/circuitorg/ai.git
cd ai/benchmarks
bun run verify:offline
```

To also verify the full Agentic Trading execution benchmark (requires `bun install --frozen-lockfile` inside `benchmarks/agentic-trading`):

```bash
cd agentic-trading && bun install --frozen-lockfile && cd ..
bun run verify
```

## Three Benchmark Suites

| Pillar | Path | What It Measures | Offline Verification |
| --- | --- | --- | --- |
| **Execution & research speed** | [`benchmarks/agentic-trading`](./agentic-trading) | Live market Q&A accuracy and real-money execution speed (`22/22` trades in `6.24s` median) across 14 trading agents and MCP servers, with raw JSONL logs and 95% confidence intervals ([agentictrading.xyz/benchmarks](https://agentictrading.xyz/benchmarks)). | `cd agentic-trading && bun run validate && bun run verify` |
| **Strategy & venue truth** | [`benchmarks/strategy-benchmarks`](./strategy-benchmarks) | Deterministic replay accounting (gross price/yield, funding/borrow carry, fees, slippage, max drawdown) and live paper reconciliation across 6 flagship strategies, including losing regimes and failure modes ([benchmarks.circuit.org](https://benchmarks.circuit.org)). | `cd strategy-benchmarks && bun run verify` |
| **Agent safety & codegen evals** | [`benchmarks/financial-agent-evals`](./financial-agent-evals) | Deterministic zero-key evaluation suite (`41` zero-key tasks covering market truth, strategy codegen, and adversarial safety refusals; `100.0/100` Circuit MCP vs `40.2/100` unpatched baseline). | `cd financial-agent-evals && bun run verify` |

## Transparency & Reproducibility

- Every summary table is derived directly from committed raw JSONL traces and checked against `MANIFEST.sha256` / `manifests/*.json`.
- Zero API keys, zero wallet credentials, and zero live network calls are required to reproduce all offline verification checks.
- Losing periods, funding data gaps, liquidation incidents, and drawdown halt traps are documented alongside winning runs in [`strategy-benchmarks/FAILURES.md`](./strategy-benchmarks/FAILURES.md).
