---
name: circuit-strategy-visualizer
description: Turn Circuit agent source into a standalone interactive HTML visualizer for hypothetical decisions, position changes, accounting checks, and sensitivity curves.
---

# Circuit Strategy Visualizer

Show what a Circuit agent would do at one decision point, why, and what changes. Use `circuit run --simulated` for live paper trading and `circuit backtest` for historical replay.

## Workflow (4 Steps)

1. **Follow the source.** Trace the trigger, saved state, pending operations, idempotency keys, early returns, sizing and exits through `index.ts`, helpers and `circuit.toml`. Preserve decision order. Disclose simplifications. Flag missing safeguards with `checks[].severity: "warn"` without changing the action.
2. **Build around the decision.**
   - **Inputs.** Put editable prior state in `group: "start"`. Use states the agent distinguishes, such as flat/holding, pending/settled or due/already processed. Omit this group for stateless rules. Put new observations and settings in `"market"`. Changing a setting must preserve recorded history.
   - **Decision.** Lead with the action, amount where relevant, and decisive reason. Use `outcome` to show before → this check → after. Include a no-action or failure scenario when the source permits one.
   - **Effects.** Show changed exposures, costs or ordered steps when relevant. Omit empty sections.
   - **Sensitivity.** Include a chart only when it reveals a threshold, trade-off or constraint beyond the decision and its effects.
3. **Inject strict JSON into [visualizer.html](./visualizer.html):** Copy outside git (e.g. `~/.circuit/visualizers/<agent>.html`), replace only `<script id="strategy-spec" type="application/json">...</script>`, escape `</` as `<\/` (or `<` as `\u003c`), and omit secrets/wallets.
4. **Verify before sharing:** Open locally (`?preset=<id>&theme=light`, supports **Pin baseline** diffs), confirm zero validation errors, and run the checklist below.

## Spec Reference

Keep labels plain English; omit unused optional arrays. Unknown top-level keys fail validation.

| Field | Req | Key Properties & Rules |
| --- | --- | --- |
| Header | `name`, `thesis` | Optional `badge`, `cadence`, `venue`, `l1Title`, `l1Meta`. |
| `controls` | Yes | Unique `id`, `label`, finite `default`, `group` (`"start"` \| `"market"`), `fmt` (`{v:+.1f}%`). Types: `slider` (`min < max`, `step > 0`), `select` (`options: [{label, value}]`, >=2 distinct), `toggle` (`0`/`1`, `offLabel`/`onLabel`). |
| `presets` | Rec | `[{id, tab, vals}]`; optional `defaultPreset`. Values must match an option or a slider tick from `min`. |
| `computed` | No | Ordered `[[varName, expr], ...]`; reference only controls and earlier names, never shadowing. |
| `verdicts` | Yes | `[{when, pill, text, tone?, headline?, outcome?}]`. First true wins; end with `"when": true` or show `UNMATCHED`. Tones: `bull` (buy), `bear` (exit/insolvent), `warn` (wait/risky hold), `cash` (hold/flat). |
| `outcome` | No | `{before, action, after}` templates (override per verdict via `verdicts[].outcome`). |
| `gates` | No | `[{label, pass, when?, warn?, reading?, limit?, passText?, warnText?, failText?, naText?}]`. False `when` shows `N/A`. Name neutrally (`Net carry`, not `Positive carry`). Gates explain; `verdicts` decide. |
| `kpis` | No | `[{label, value, toneExpr?}]` (`'pos'`, `'neg'`, `''`). Single-number `value` enables compare deltas. |
| `checks` | No | `[{label, expr, when?, severity?, note?}]`. `"error"` (default) shows red **Invariant failed** (`curEq > 0`, `weights + cash = 100%`); `"warn"` shows amber **Strategy warning** for unguarded code risks (e.g. negative-carry new debt). |
| `book` | No | `{scaleMax, title?, meta?, note?, hdrAsset?, hdrBar?, hdrAct?, rows}`. Row: `name`, `curPct`, `tgtPct`, `when?`, `sub?`, `role?` (`asset`/`cash`/`liability`/`notional`/`equity`), `curLabel`/`tgtLabel`, `curTone`/`tgtTone` (`long`/`short`/`warn`/`flat`), `act`, `actTone` (`buy`/`exit`/`trim`/`hold`/`wait`), `actSub`, `deltaLabel`. **Prefix weights (`LONG 25%`, `BORROW 200%`, `EQUITY -12%`); bare `±%` fails.** |
| `flows`, `steps` | No | `flows`: `{label, expr, unit?, group?: "recurring"\|"one_time"\|"net", horizonNote?}`. `steps`: `{label, when?, action?, statusExpr?, toneExpr?, costExpr?, note?}` (USD). |
| `levers`, `assumptions` | No | Verified `{gate, rule}` pairs and scenario disclosures in **Rules & Assumptions**. |

- **Safe AST (no `eval`):** Numbers (`1e-6`), booleans, `'strings'`, `+ - * / %` (`+` concats text), strict `< <= > >= == !=` (type mismatches error, so `held == 1` requires numeric `held`), lazy `&&`, `||`, `?:`, `if(c,a,b)`. Guard denominators (`debt > 0 ? col/debt : 0`); invalid math returns `ERR`, blocks affected verdicts, and uses IEEE-754 floats (use integer minor units or explicit rounding to match `Dec` thresholds). Functions: `min`/`max` (>=1), `abs`/`round`/`floor`/`ceil`/`sqrt` (1), `pow` (2), `clamp` (3). Formats: `{expr}` or `{expr:+.2f}` (`0–20` decimals; `v` in slider/axis formats).
- **Charts (`chart.type`):** Circuit CSS tokens (`var(--gain)`, `var(--loss)`, `var(--warn)`, `var(--c-1)`..`var(--c-6)`) or hex; optional `hLines`, `vLines`, `markers`.
  - `"price"`: `startVal`, `endVal`, optional `points` (interior points preserved, explicit endpoints override first and last), `seriesLabel`, `xLabels`, `yFmt`, `zoneAbove`/`Below`.
  - `"curve"`: `xMin < xMax`, `yMin < yMax`, `series: [{label, expr, color?, dashed?, width?, when?}]`, `sweepControl` (or `xVar` = continuous slider ID; categorical controls require `"bars"`), `xStep` (16–240 endpoint-inclusive samples; `ERR` leaves gaps), `dangerAbove`/`Below`, `safeAbove`/`Below`.
  - `"bars"`: `min < max`, `bars: [{label, expr, curExpr?, toneExpr?, when?}]`, `vFmt`, `xFmt`; `curExpr` draws before-ticks; supports `min < 0`.

## Strategy Recipes

Use these as prompts. Only source rules decide actions. Label assumptions and independent risk checks explicitly.

| Family | Key Checks & Visualizations |
| --- | --- |
| **Perps / funding carry** | Separate margin, notional, free cash; check spot-perp delta neutrality, funding sign, and fee break-even days. |
| **Looping / lending** | Sweep collateral shock; signed equity (`collateral - debt`); separate repay vs. liquidation LTV; `"warn"` if opening debt at negative carry. |
| **Vaults / rewards** | Split base APY + rewards from gas/swap costs; finite payback only on positive incremental flow. |
| **Options / spreads** | Lock held contract (`Call`/`Put`/spread) independently of entry signals; model capped spreads too; separate expiry vs. early exit. |
| **Multi-asset baskets** | Include cash explicitly; assert `abs(weights + cash - 100) < 1e-6`; verify caps + turnover after rounding. |
| **Prediction / event markets** | Sweep odds (`0–100¢`) vs. model edge; cap stake per event; separate `$1`/`$0` settlement vs. rebound exits. |
| **Copy-trading / signals** | Show leader eligibility or filing lag, net exposure scaling, concentration caps, and stale-signal cash fallback. |
| **Swaps / bridges / staged** | Ordered approve/swap/bridge/settle steps; quoted fees vs. slippage; stranded balance states on partial failure. |

For unfamiliar strategies, identify the smallest set of inputs that can change the decision. If history matters, expose the relevant saved state and disclose any omitted path dependence.

## Example ([full `btc-momentum` spec](./visualizer.html) · [source](https://github.com/circuitorg/ai/blob/main/examples/btc-momentum/index.ts))

This simplified scenario assumes price history and market data are available, the starting amount covers the balance, and the minimum order including rounding is $12.

```json
{
  "name": "BTC Momentum",
  "thesis": "Open a BTC long above the 24h open if the order reaches $12.",
  "controls": [
    {"id":"held","group":"start","type":"toggle","label":"Starting position","offLabel":"Fresh","onLabel":"Holding long","default":0},
    {"id":"usdc","group":"start","label":"USDC","min":0,"max":300,"step":5,"default":100},
    {"id":"move","label":"BTC vs open","min":-10,"max":10,"step":0.5,"default":3.5,"fmt":"{v:+.1f}%"},
    {"id":"lev","label":"Next-entry leverage","min":1,"max":10,"default":2,"fmt":"{v}×"}
  ],
  "computed": [["size","usdc * 95 * lev / 100"]],
  "verdicts": [
    {"when":"held == 1 && move <= 0","tone":"bear","pill":"CLOSE","text":"Close the full BTC long."},
    {"when":"held == 1","tone":"cash","pill":"HOLD","text":"Keep the existing BTC long."},
    {"when":"move <= 0","tone":"cash","pill":"STAY FLAT","text":"BTC is at or below the open."},
    {"when":"size < 12","tone":"warn","pill":"WAIT","text":"The proposed ${size:.2f} is below $12."},
    {"when":true,"tone":"bull","pill":"OPEN LONG","text":"Open a ${size:.2f} isolated BTC long."}
  ],
  "presets": [{"id":"up","tab":"Uptrend","vals":{}},{"id":"small","tab":"Below minimum","vals":{"usdc":5}},{"id":"exit","tab":"Exit","vals":{"held":1,"move":-1}}]
}
```

## Pre-Share Checklist

- Compare each preset, endpoint and both sides of each threshold with source. Test relevant stale inputs, repeated events and adverse scenarios.
- Check units, signs, denominators, cash/liability/equity reconciliation, clipping notices, and `Checks OK` vs. red invariants or amber warnings.
- Test **Pin baseline**, both themes, `390px` width and any chart interactions.
