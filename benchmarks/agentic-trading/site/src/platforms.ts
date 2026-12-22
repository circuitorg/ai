// Living platform dossiers: joins decoupled site/src/platform-profiles.json (read-only) with
// registry/agents.json, the latest closed edition, and all site/src/news/issue-*.md dispatches.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { SITE } from "../../config";
import { DEADLINE_SECONDS } from "../../pipeline/method";
import { Agent, type Stat, type Suite } from "../../pipeline/schema";
import { day } from "./articles";
import { latest, number, suiteOf } from "./data";
import { issueCode, issues } from "./news";
import type { PlatformLinkTarget } from "./news-parse";
import rawProfiles from "./platform-profiles.json";

export const PlatformCategory = z.enum(["cloud-bot", "open-source", "smart-account", "mcp-cli", "hosted-agent"]);
export type PlatformCategory = z.infer<typeof PlatformCategory>;

export const BenchmarkStatus = z.enum(["tested", "held-back", "blocked", "unbenchmarked"]);
export type BenchmarkStatus = z.infer<typeof BenchmarkStatus>;

const ProfileSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  registrySlug: z.string().nullable(),
  category: PlatformCategory,
  executionModel: z.string().min(1),
  custodyModel: z.string().min(1),
  custodyDetail: z.string().min(1),
  interface: z.string().min(1),
  venues: z.array(z.string().min(1)).min(1),
  testingMode: z.string().min(1),
  pricing: z.string().min(1),
  website: z.url(),
  docsUrl: z.url().nullable(),
  links: z.array(z.object({ label: z.string().min(1), url: z.url() })).optional(),
  summary: z.string().min(1),
  benchmarkStatus: BenchmarkStatus,
  benchmarkNote: z.string().nullable(),
  profileUpdated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  newsAliases: z.array(z.string().min(1)).min(1),
});

export type PlatformProfile = z.infer<typeof ProfileSchema>;

export const CATEGORY_LABELS: Record<PlatformCategory, string> = {
  "hosted-agent": "Hosted AI agents",
  "mcp-cli": "MCP & CLI kits",
  "smart-account": "Smart accounts",
  "open-source": "Open-source frameworks",
  "cloud-bot": "Cloud exchange bots",
};

export const STATUS_LABELS: Record<BenchmarkStatus, string> = {
  tested: "Tested",
  "held-back": "Held back",
  blocked: "Blocked",
  unbenchmarked: "Unbenchmarked",
};

export type NewsMention = {
  issue: number;
  issueSlug: string;
  issueCode: string;
  issueTitle: string;
  dateline: string;
  published: string;
  section: string;
  itemId: string;
  url: string;
  excerpt: string;
  dateText: string | null;
};

export type BenchmarkMetricRow = {
  suite: Suite;
  name: string;
  formatted: string;
  n: number;
  intervalText: string;
  value: number | null;
  lo: number | null;
  hi: number | null;
};

export type PlatformDossier = PlatformProfile & {
  registryAgent: z.infer<typeof Agent> | null;
  metrics: BenchmarkMetricRow[];
  mentions: NewsMention[];
  lastUpdated: string;
};

// Read full registry/agents.json (including hidden agents) strictly read-only.
const ROOT = (() => {
  let directory = process.cwd();
  while (!existsSync(path.join(directory, "registry"))) {
    if (path.dirname(directory) === directory) throw new Error("run the site from inside the repository");
    directory = path.dirname(directory);
  }
  return directory;
})();
const allRegistryAgents = z.array(Agent).parse(JSON.parse(readFileSync(path.join(ROOT, "registry", "agents.json"), "utf8")));
const registryMap = new Map(allRegistryAgents.map((agent) => [agent.slug, agent]));

const SUITES_ORDER: Suite[] = [
  "execution-coverage",
  "execution-accuracy",
  "execution-latency",
  "research-accuracy",
  "research-latency",
];

function formatMetric(suite: Suite, stat: Stat | undefined): BenchmarkMetricRow {
  const info = suiteOf(suite);
  if (!stat || stat.n === 0) {
    return { suite, name: info.name, formatted: "—", n: 0, intervalText: "Not measured", value: null, lo: null, hi: null };
  }
  const formatted =
    stat.value === null
      ? suite === "research-latency"
        ? `over ${DEADLINE_SECONDS} s`
        : "—"
      : number(stat.value, info.unit);
  let intervalText = `n=${stat.n}`;
  if (stat.lo !== null || stat.hi !== null) {
    const high = stat.hi === null ? `over ${DEADLINE_SECONDS} s` : number(stat.hi, info.unit);
    const range = stat.lo === null ? `95% below ${high}` : `95% ${number(stat.lo, info.unit)} to ${high}`;
    intervalText = `n=${stat.n}, ${range}`;
  }
  return { suite, name: info.name, formatted, n: stat.n, intervalText, value: stat.value, lo: stat.lo, hi: stat.hi };
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function aliasMatches(text: string, alias: string): boolean {
  const re = new RegExp(`(?<![A-Za-z0-9_])${escapeRegex(alias)}(?![A-Za-z0-9_])`, "i");
  return re.test(text);
}

const parsedProfiles = z.array(ProfileSchema).parse(rawProfiles).sort((a, b) => a.name.localeCompare(b.name));

// Guard against duplicate slugs at build time.
const seenSlugs = new Set<string>();
for (const profile of parsedProfiles) {
  if (seenSlugs.has(profile.slug)) throw new Error(`duplicate platform profile slug: ${profile.slug}`);
  seenSlugs.add(profile.slug);
}

export const platforms: PlatformDossier[] = parsedProfiles.map((profile) => {
  const registryAgent = profile.registrySlug ? (registryMap.get(profile.registrySlug) ?? null) : null;
  if (profile.registrySlug && !registryAgent) {
    throw new Error(`platform profile "${profile.slug}" references unknown registrySlug "${profile.registrySlug}"`);
  }

  const hasMeasuredRows =
    profile.registrySlug !== null &&
    registryAgent?.hidden === null &&
    latest.rows.some((row) => row.agent === profile.registrySlug && row.split === "all" && row.n > 0);

  if (profile.benchmarkStatus === "tested" && !hasMeasuredRows) {
    throw new Error(`platform profile "${profile.slug}" is marked tested but has no published Cycle ${latest.cycle} rows`);
  }

  const metrics: BenchmarkMetricRow[] = hasMeasuredRows
    ? SUITES_ORDER.map((suite) => {
        const stat = latest.rows.find((row) => row.agent === profile.registrySlug && row.suite === suite && row.split === "all");
        return formatMetric(suite, stat);
      })
    : [];

  // Deterministically extract every Industry News item mentioning this platform.
  const mentions: NewsMention[] = [];
  for (const issue of issues) {
    const published = day(issue.published);
    for (const item of issue.parsed.items) {
      const haystack = item.isLead ? `${item.leadTitle ?? ""} ${item.text}` : item.text;
      if (profile.newsAliases.some((alias) => aliasMatches(haystack, alias))) {
        mentions.push({
          issue: issue.issue,
          issueSlug: issue.slug,
          issueCode: issueCode(issue.issue),
          issueTitle: issue.title,
          dateline: issue.dateline,
          published,
          section: item.section,
          itemId: item.id,
          url: `/news/${issue.slug}#${item.id}`,
          excerpt: item.excerpt,
          dateText: item.dateText,
        });
      }
    }
  }

  const latestMentionDate = mentions.map((m) => m.published).sort().at(-1);
  const lastUpdated = latestMentionDate && latestMentionDate > profile.profileUpdated ? latestMentionDate : profile.profileUpdated;

  return {
    ...profile,
    registryAgent,
    metrics,
    mentions,
    lastUpdated,
  };
});

export const platformBySlug = (slug: string) => platforms.find((p) => p.slug === slug);
export const platformByRegistrySlug = (registrySlug: string) => platforms.find((p) => p.registrySlug === registrySlug);
export const latestPlatformsDate = () => platforms.map((p) => p.lastUpdated).sort().at(-1) ?? latest.cycle;

export const CUSTODY_MODELS = [...new Set(platforms.map((p) => p.custodyModel))].sort((a, b) => a.localeCompare(b));

export function platformsMentionedInIssue(issueSlug: string): PlatformDossier[] {
  return platforms.filter((p) => p.mentions.some((m) => m.issueSlug === issueSlug));
}

export const platformLinkTargets: PlatformLinkTarget[] = platforms.map((p) => ({
  slug: p.slug,
  name: p.name,
  linkPatterns: p.newsAliases.filter((alias) => alias.length >= 4),
}));

export type WeeklyLedgerEntry = {
  issue: number;
  issueSlug: string;
  published: string;
  window: string;
  entity: string;
  platformSlug: string | null;
  development: string;
  impact: string;
  sourceLabel: string | null;
  sourceUrl: string | null;
  issueUrl: string;
};

function resolvePlatformSlug(entity: string): string | null {
  const match = platforms.find((p) => p.name.toLowerCase() === entity.toLowerCase() || p.newsAliases.some((a) => aliasMatches(entity, a)));
  return match ? match.slug : null;
}

export const weeklyLedgerRows: WeeklyLedgerEntry[] = issues.flatMap((issue) => {
  const published = day(issue.published);
  return issue.parsed.summaryRows.map((row) => ({
    issue: issue.issue,
    issueSlug: issue.slug,
    published,
    window: issue.window,
    entity: row.entity,
    platformSlug: resolvePlatformSlug(row.entity),
    development: row.development,
    impact: row.impactText,
    sourceLabel: row.sourceLabel,
    sourceUrl: row.sourceUrl,
    issueUrl: new URL(`/news/${issue.slug}${row.targetAnchor ?? ""}`, SITE.origin).href,
  }));
});
