// Everything the pages read: the curated registry and the frozen editions. Nothing here can reach
// held-out templates or runs; the site sees held-out work only as the figures inside an edition.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { Agent, Edition, Sample, type Stat, type Suite, SuiteInfo } from "../../pipeline/schema";

const ROOT = (() => {
  let directory = process.cwd();
  while (!existsSync(path.join(directory, "registry"))) {
    if (path.dirname(directory) === directory) throw new Error("run the site from inside the repository");
    directory = path.dirname(directory);
  }
  return directory;
})();
const read = (...parts: string[]): unknown => JSON.parse(readFileSync(path.join(ROOT, ...parts), "utf8"));
// A platform whose measurement was not a fair one is left off the page until it is measured again.
export const agents = z.array(Agent).parse(read("registry", "agents.json")).filter((agent) => agent.hidden === null);
export const suites = z.array(SuiteInfo).parse(read("registry", "suites.json"));
const editionFiles = existsSync(path.join(ROOT, "editions"))
  ? readdirSync(path.join(ROOT, "editions")).filter((file) => /^\d{4}-\d\d-\d\d\.json$/.test(file)).sort()
  : [];
if (!editionFiles.length) throw new Error("no editions found; run `bun run measure` and `bun run data` first");
export const latest = Edition.parse(read("editions", editionFiles.at(-1) as string));
export const suiteOf = (slug: Suite) => suites.find((suite) => suite.slug === slug) as SuiteInfo;

export function format(suite: SuiteInfo, stat: Pick<Stat, "value" | "n"> | undefined) {
  // An agent the harness has not measured has no figure; the page shows that, never an estimate.
  if (!stat || stat.n === 0) return UNKNOWN;
  if (stat.value === null) return suite.slug === "research-latency" ? "over 120 s" : UNKNOWN;
  return number(stat.value, suite.unit);
}
export function number(value: number | null | undefined, unit: string) {
  if (value === null || value === undefined) return "";
  if (unit === "%") return `${value.toFixed(1)}%`;
  if (unit === "s") return `${value.toFixed(Math.abs(value) < 10 ? 2 : 1)} s`;
  if (unit === "USD") return `$${value.toFixed(2)}`;
  return `${value.toFixed(1)}${unit ? ` ${unit}` : ""}`;
}

// Each platform's figure for a suite in the latest edition over every run, best first.
export function league(suite: Suite): (Stat & { agent: string })[] {
  const lower = suiteOf(suite).better === "lower";
  return latest.rows
    .filter((row) => agents.some((agent) => agent.slug === row.agent))
    .filter((row) => row.suite === suite && row.split === "all" && row.n > 0)
    .sort((a, b) => (a.value === null ? 1 : b.value === null ? -1 : lower ? a.value - b.value : b.value - a.value));
}
export const UNKNOWN = "—";
// How the harness reaches each kind of product, as the table names it.
export const REACHED: Record<z.infer<typeof Agent>["interface"], string> = { cli: "CLI", web: "Web app", api: "API", mcp: "Its tools, driven by a model", chatgpt: "ChatGPT app" };
// A figure without its unit, for a column whose heading carries the unit.
export const bare = (suite: SuiteInfo, stat: Pick<Stat, "value" | "n"> | undefined) => format(suite, stat).replace(/ ?(s|%|bps)$/, "");

// Qualitative samples, one file per agent, each pointing at a screenshot served from /data/samples.
export const samples = (existsSync(path.join(ROOT, "samples")) ? readdirSync(path.join(ROOT, "samples")) : [])
  .filter((file) => file.endsWith(".json"))
  .flatMap((file) => z.array(Sample).parse(read("samples", file)));
