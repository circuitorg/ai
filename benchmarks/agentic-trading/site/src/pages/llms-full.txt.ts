// Full single-fetch plain-text reference of the benchmark, leaderboard figures, intervals, capabilities, and articles.
import { OPERATOR, SITE } from "../../../config";
import { articles, day } from "../articles";
import { agents, latest, number, suiteOf, suites } from "../data";
import { issues } from "../news";
import { platforms, STATUS_LABELS } from "../platforms";
import type { Suite } from "../../../pipeline/schema";

const COLUMNS: Suite[] = ["execution-coverage", "execution-accuracy", "execution-latency", "research-accuracy", "research-latency"];

export function GET() {
  const row = (agent: string, suite: Suite) => latest.rows.find((stat) => stat.agent === agent && stat.suite === suite && stat.split === "all");
  const measured = agents
    .filter((agent) => latest.rows.some((stat) => stat.agent === agent.slug && stat.split === "all" && stat.n > 0))
    .sort((a, b) => a.name.localeCompare(b.name));

  const lines: string[] = [
    `# ${SITE.name} (Full Reference)`,
    "",
    `> Empirical benchmark of agentic trading platforms across real onchain execution and live market research questions.`,
    "",
    `- Canonical origin: ${SITE.origin}/`,
    `- Operator: ${OPERATOR.name}, makers of ${OPERATOR.product} (${OPERATOR.circuitUrl}; disclosure: ${SITE.origin}/disclosure)`,
    `- Latest closed cycle: ${latest.cycle}`,
    `- Method version: ${latest.methodology}`,
    `- Changelog: ${SITE.origin}/changelog`,
    `- Total recorded runs: ${latest.counts.runs} (${latest.counts.publicTasks} public tasks, ${latest.counts.heldOutTasks} held-out tasks)`,
    `- Machine-readable data: ${SITE.origin}/data/edition.json, ${SITE.origin}/data/leaderboard.csv, ${SITE.origin}/data/runs-${latest.cycle}.jsonl, ${SITE.origin}/data/tasks-${latest.cycle}.jsonl, ${SITE.origin}/data/journal-${latest.cycle}.jsonl, ${SITE.origin}/data/agents.json, ${SITE.origin}/data/weekly-ledger.json, ${SITE.origin}/data/weekly-ledger.csv`,
    "",
    "## Measured Platforms (Cycle " + latest.cycle + ", Alphabetical)",
    "",
    "| Platform | Interface | Venues | Execution coverage | Execution reliability (95% CI) | Median execution time (95% CI) | Research accuracy (95% CI) | Median research time (95% CI) |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
  ];

  const fmtCell = (suite: Suite, stat: ReturnType<typeof row>) => {
    if (!stat || stat.n === 0 || stat.value === null) return "none";
    const unit = suiteOf(suite).unit;
    const base = number(stat.value, unit);
    if (stat.lo === null && stat.hi === null) return `${base} (n=${stat.n})`;
    const lo = stat.lo === null ? "0" : number(stat.lo, unit);
    const hi = stat.hi === null ? "over 120 s" : number(stat.hi, unit);
    return `${base} (n=${stat.n}, 95% ${lo} to ${hi})`;
  };

  for (const agent of measured) {
    const cells = COLUMNS.map((suite) => fmtCell(suite, row(agent.slug, suite)));
    lines.push(`| ${agent.name} | ${agent.interface}${agent.driver ? ` (${agent.driver})` : ""} | ${agent.venues.join(", ")} | ${cells.join(" | ")} |`);
  }

  lines.push(
    "",
    "## Execution Capabilities Tested (" + latest.legs.length + " legs)",
    "",
    ...latest.legs.map((leg) => `- ${leg.name} (\`${leg.id}\`)`),
    "",
    "## Research and Execution Suites",
    "",
    ...suites.map((suite) => `- **${suite.name}** (\`${suite.slug}\`): ${suite.question} Metric: ${suite.metric} (${suite.unit}).`),
    "",
    "## Reference Articles and Guides",
    "",
    ...articles.flatMap((article) => [
      `### ${article.title}`,
      `- URL: ${new URL(`/articles/${article.slug}`, SITE.origin).href}`,
      `- Updated: ${day(article.updated)}`,
      `- Summary: ${article.description}`,
      ...article.faq.map(({ q, a }) => `- Q: ${q} A: ${a}`),
      "",
    ]),
    "## Tracked Platforms Directory (" + platforms.length + " Dossiers, Alphabetical)",
    "",
    `- Directory: ${SITE.origin}/platforms`,
    "",
    "| Platform | Architecture | Custody | Benchmark status | News mentions | URL |",
    "| --- | --- | --- | --- | --- | --- |",
    ...platforms.map(
      (platform) =>
        `| ${platform.name} | ${platform.executionModel} | ${platform.custodyModel} | ${STATUS_LABELS[platform.benchmarkStatus]} | ${platform.mentions.length} | ${new URL(`/platforms/${platform.slug}`, SITE.origin).href} |`,
    ),
    "",
    "## Industry News",
    "",
    `- Archive: ${SITE.origin}/news`,
    `- RSS feed: ${SITE.origin}/news/rss.xml`,
    `- Weekly ledger: ${SITE.origin}/data/weekly-ledger.json, ${SITE.origin}/data/weekly-ledger.csv`,
    "",
    ...issues.slice(0, 4).flatMap((item) => [
      `### ${item.title} (${item.dateline})`,
      `- URL: ${new URL(`/news/${item.slug}`, SITE.origin).href}`,
      `- Published: ${day(item.published)}`,
      `- Window: ${item.window}`,
      `- Summary: ${item.description}`,
      ...(item.parsed.summaryRows.length > 0
        ? item.parsed.summaryRows.map((row) => `- ${row.entity}: ${row.development} (${row.impactText})`)
        : []),
      "",
    ]),
  );

  return new Response(`${lines.join("\n").trim()}\n`, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
