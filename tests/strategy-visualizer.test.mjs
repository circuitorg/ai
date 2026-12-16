// Run from the repository root with node --test tests/strategy-visualizer.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const read = file => readFileSync(new URL("../skills/circuit-strategy-visualizer/" + file, import.meta.url), "utf8");
const html = read("visualizer.html");
const btc = JSON.parse(html.match(/<script id="strategy-spec"[^>]*>([^]*?)<\/script>/)[1]);
const example = JSON.parse(read("SKILL.md").split("```json")[1].split("```")[0]);

// Exercise the template's own evaluator without loading the browser UI.
const source = html.split("<script>")[1].split("// DOM rendering")[0];
const { validateSpec, engine } = runInNewContext(source + "return { validateSpec, engine }; })()");

function scenario(spec, overrides = {}) {
  const issues = validateSpec(spec);
  assert.equal(issues.length, 0, issues.join("\n"));
  const defaults = Object.fromEntries(spec.controls.map(c => [c.id, c.default]));
  return engine(spec)({ ...defaults, ...overrides });
}

test("the shipped presets and guide example produce the documented actions", () => {
  for (const [spec, expected] of [
    [btc, ["OPEN LONG", "HOLD LONG", "CLOSE LONG", "WAIT", "WAIT"]],
    [example, ["OPEN LONG", "WAIT", "CLOSE"]]
  ]) {
    assert.deepEqual(spec.presets.map(p => {
      const result = scenario(spec, p.vals);
      assert.equal(result.errors.size, 0);
      return result.verdict.pill;
    }), expected);
  }
});

test("entry settings cannot resize existing exposure or prevent an exit", () => {
  const held = { posState: 1, usdcBal: 0 };
  assert.equal(scenario(btc, held).outcome.after, scenario(btc, { ...held, leverage: 10 }).outcome.after);
  assert.equal(scenario(btc, { ...held, btcMove: 0 }).verdict.pill, "CLOSE LONG");
  assert.equal(scenario(btc, { btcMove: 0 }).verdict.pill, "STAY FLAT");
});

const transfer = {
  name: "Transfer", thesis: "Wait for settlement before crediting funds.",
  controls: [{ id: "settled", label: "Settled", type: "toggle", group: "start", default: 0 }],
  verdicts: [
    { when: "settled == 1", pill: "CREDIT", text: "Credit funds." },
    { when: true, pill: "WAIT", text: "Transfer pending." }
  ],
  checks: [{ label: "Receipt pending", severity: "warn", expr: "settled == 1" }]
};

test("a warning reports risk without overriding a non-trading decision", () => {
  const pending = scenario(transfer);
  assert.equal(pending.verdict.pill, "WAIT");
  assert.equal(pending.checks[0].ok, false);
  const settled = scenario(transfer, { settled: 1 });
  assert.equal(settled.verdict.pill, "CREDIT");
  assert.equal(settled.checks[0].ok, true);
});

test("invalid active calculations block decisions while guarded math stays lazy", () => {
  for (const text of ["{1 / settled}", "{settled == true}", "{sqrt(-1)}"]) {
    const result = scenario({ ...transfer, verdicts: [{ when: true, pill: "SEND", text }] });
    assert.equal(result.verdict.pill, "BLOCKED");
    assert.ok(result.errors.size);
  }
  const guarded = { when: true, pill: "OK", text: "{settled == 0 ? 0 : 1 / settled}" };
  assert.equal(scenario({ ...transfer, verdicts: [guarded] }).verdict.text, "0");
});

test("curves recalculate dependencies and reject categorical sweeps", () => {
  const chart = { type: "curve", sweepControl: "move", series: [{ label: "Squared", expr: "squared" }] };
  const spec = { ...example, computed: [...example.computed, ["squared", "move * move"]], chart };
  assert.equal(scenario(spec).chart.at(-3).series[0].y, 9);
  assert.match(validateSpec({ ...spec, chart: { ...chart, sweepControl: "held" } }).join(), /continuous slider/);
});

test("a round trip preserves intermediate prices", () => {
  const chart = { type: "price", points: [100, 50, 100] };
  assert.deepEqual([...scenario({ ...transfer, chart }).chart.points], chart.points);
});

test("a stateless rule needs no position, portfolio or chart", () => {
  const spec = {
    name: "Fee alert", thesis: "Report when fees exceed the limit.",
    controls: [{ id: "fee", label: "Fee", min: 0, max: 20, default: 10 }],
    verdicts: [
      { when: "fee > 10", pill: "ALERT", text: "Over limit." },
      { when: true, pill: "QUIET", text: "Within limit." }
    ]
  };
  assert.equal(scenario(spec).verdict.pill, "QUIET");
  assert.equal(scenario(spec, { fee: 11 }).verdict.pill, "ALERT");
});
