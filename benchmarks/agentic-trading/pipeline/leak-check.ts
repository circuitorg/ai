// Build hygiene guard: fails if unrun held-out wording, secrets, private/local paths,
// preview/staging hosts, or unverified claims reach the built static site.
// Intentional, disclosed Selv Labs and Circuit attribution and cross-promotion links are allowed
// alongside transparent editorial and methodological disclosures on /disclosure.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { ROOT } from "./paths";
import { cycles, heldOutTemplates, loadMeasured, publicTemplates } from "./store";

export type PatternRule = {
  name: string;
  pattern: RegExp;
};

// Secrets and credential formats that must never appear anywhere in site/dist.
export const SECRET_PATTERNS: PatternRule[] = [
  { name: "Anthropic API key", pattern: /\bsk-ant-[A-Za-z0-9_-]{16,}\b/ },
  { name: "OpenAI-style secret key", pattern: /\bsk-(?:proj-|live-|test-)?[A-Za-z0-9]{24,}\b/ },
  { name: "GitHub token", pattern: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{24,}\b/ },
  { name: "GitHub fine-grained PAT", pattern: /\bgithub_pat_[A-Za-z0-9_]{24,}\b/ },
  { name: "AWS access key", pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "Slack token", pattern: /\bxox[baprs]-[A-Za-z0-9-]{16,}\b/ },
  { name: "Private key block", pattern: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/ },
];

// Local filesystem paths and internal/preview hosts that must never leak into built pages.
export const PRIVATE_PATH_AND_HOST_PATTERNS: PatternRule[] = [
  { name: "Local Linux home path", pattern: /(?:^|[\s"'`(>])\/home\/[A-Za-z0-9._-]+\// },
  { name: "Local macOS home path", pattern: /(?:^|[\s"'`(>])\/Users\/[A-Za-z0-9._-]+\// },
  { name: "Cloudflare workers.dev host", pattern: /\bworkers\.dev\b/i },
  { name: "Cloudflare pages.dev host", pattern: /\bpages\.dev\b/i },
  { name: "Internal staging host", pattern: /\b(?:staging|dev)\.circuit\.org\b/i },
  { name: "Staging env directive", pattern: /\bMEASURE_ENV\s*=\s*staging\b/i },
  { name: "Localhost URL", pattern: /\bhttps?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\b/i },
];

// Unverified promotional claims banned from non-data pages (worded to avoid matching educational scam warnings).
export const UNVERIFIED_CLAIM_PATTERNS: PatternRule[] = [
  { name: "Guaranteed returns promotion", pattern: /\b(?:earn|deliver|generate|get|offers?|provides?)\s+guaranteed\s+(?:profit|returns?|yield|apy)\b/i },
  { name: "Risk-free trading promotion", pattern: /\b(?:risk[-\s]free|zero[-\s]risk)\s+(?:trading|returns?|profit|yield)\b/i },
  { name: "100% win rate claim", pattern: /\b100%\s+win\s+rate\b/i },
];

export const DISCLOSURE_PATHS = new Set([
  path.join("site", "dist", "disclosure.html"),
  path.join("site", "dist", "disclosure", "index.html"),
]);

export const INDEX_DISCOVERY_FILES = [
  path.join("site", "dist", "sitemap.xml"),
  path.join("site", "dist", "llms.txt"),
  path.join("site", "dist", "llms-full.txt"),
];

export const hasNoindexMeta = (html: string) =>
  /<meta\b[^>]*\bname=["']robots["'][^>]*\bcontent=["'][^"']*\bnoindex\b[^"']*["'][^>]*>/i.test(html) ||
  /<meta\b[^>]*\bcontent=["'][^"']*\bnoindex\b[^"']*["'][^>]*\bname=["']robots["'][^>]*>/i.test(html);

export function headerRuleHasDisclosureNoindex(headersText: string): string | null {
  let activeRoute: string | null = null;
  for (const rawLine of headersText.split(/\r?\n/)) {
    const line = rawLine.trimEnd();
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      const route = line.trim();
      activeRoute = route === "/*" || /^\/disclosure(?:\.html|\/|\*|$)/i.test(route) ? route : null;
      continue;
    }
    if (activeRoute && /^\s+X-Robots-Tag:.*\bnoindex\b/i.test(line)) {
      return activeRoute;
    }
  }
  return null;
}

export function scanBuiltText(rel: string, text: string, opts: { isData: boolean; isDisclosure: boolean }): string[] {
  const issues: string[] = [];

  for (const rule of SECRET_PATTERNS) {
    if (rule.pattern.test(text)) {
      issues.push(`${rel}: matched secret pattern "${rule.name}"`);
    }
  }

  if (!opts.isData) {
    for (const rule of PRIVATE_PATH_AND_HOST_PATTERNS) {
      if (rule.pattern.test(text)) {
        issues.push(`${rel}: matched private/internal pattern "${rule.name}"`);
      }
    }

    for (const rule of UNVERIFIED_CLAIM_PATTERNS) {
      if (rule.pattern.test(text)) {
        issues.push(`${rel}: matched unverified claim pattern "${rule.name}"`);
      }
    }

    if (opts.isDisclosure) {
      if (hasNoindexMeta(text)) {
        issues.push(`${rel}: disclosure page must stay indexable (no noindex robots meta)`);
      }
      if (!/\bselv labs\b/i.test(text) || !/\bcircuit\b/i.test(text)) {
        issues.push(`${rel}: disclosure page must explicitly state Selv Labs and Circuit stewardship`);
      }
      if (!/bun run verify/i.test(text)) {
        issues.push(`${rel}: disclosure page must include public replay verification instructions`);
      }
    }

    if (rel === path.join("site", "dist", "_headers")) {
      const blockedRoute = headerRuleHasDisclosureNoindex(text);
      if (blockedRoute) {
        issues.push(`${rel}: disclosure page must not set X-Robots-Tag: noindex for ${blockedRoute}`);
      }
    }

    if (rel.endsWith("_redirects") && /(?:https?:)?\/\/[^/\s]*circuit\.org/i.test(text)) {
      issues.push(`${rel}: contains cross-domain redirect to circuit.org`);
    }
  }

  return issues;
}

function files(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const file = path.join(directory, name);
    return statSync(file).isDirectory() ? files(file) : [file];
  });
}

if (import.meta.main) {
  // A stretch of wording that a public template also uses is not a leak, so those are not searched for.
  const open = publicTemplates().map((template) => template.pattern);
  const run = new Set(cycles().flatMap((cycle) => loadMeasured(cycle, "held-out").tasks.map((task) => task.templateId)));
  const needles = new Set<string>();
  for (const template of heldOutTemplates().filter((unused) => !run.has(unused.id)))
    for (const literal of template.pattern.split(/\{\w+\}/).map((part) => part.trim()))
      if (literal.length >= 24 && !open.some((pattern) => pattern.includes(literal))) needles.add(literal);
  const escaped = (text: string) => text.replaceAll("&", "&amp;").replaceAll("'", "&#39;").replaceAll('"', "&quot;");

  const built = files(path.join(ROOT, "site", "dist"));
  if (!built.length) throw new Error("nothing built; run `bun run build` first");
  const builtRelSet = new Set(built.map((file) => path.relative(ROOT, file)));

  const leaks: string[] = [];
  const hygieneIssues: string[] = [];
  let disclosureChecked = false;

  // Screenshots and fonts are binary; scan every text artifact in site/dist.
  for (const file of built.filter((name) => !name.endsWith(".png") && !name.endsWith(".woff2"))) {
    const rel = path.relative(ROOT, file);
    const text = readFileSync(file, "utf8");
    for (const needle of needles) if (text.includes(needle) || text.includes(escaped(needle))) leaks.push(`${rel}: "${needle}"`);

    const isData = rel.startsWith(path.join("site", "dist", "data") + path.sep);
    const isDisclosure = DISCLOSURE_PATHS.has(rel);
    if (isDisclosure) disclosureChecked = true;
    hygieneIssues.push(...scanBuiltText(rel, text, { isData, isDisclosure }));
  }

  if (!disclosureChecked) {
    hygieneIssues.push("site/dist/disclosure.html (or disclosure/index.html) is missing");
  }
  for (const discovery of INDEX_DISCOVERY_FILES) {
    if (!builtRelSet.has(discovery)) {
      hygieneIssues.push(`${discovery} is missing`);
    }
  }

  if (leaks.length) {
    console.error(`wording that has not been run reached the site:\n${leaks.slice(0, 20).join("\n")}`);
    process.exit(1);
  }
  if (hygieneIssues.length) {
    console.error(`site security/hygiene leak check failed:\n${hygieneIssues.slice(0, 20).join("\n")}`);
    process.exit(1);
  }
  console.log(
    `leak check: ${needles.size} unrun held-out strings, ${SECRET_PATTERNS.length} secret patterns, ${PRIVATE_PATH_AND_HOST_PATTERNS.length} private-path/host rules, ${UNVERIFIED_CLAIM_PATTERNS.length} unverified-claim rules, and transparent /disclosure verified across ${built.length} built files`,
  );
}
