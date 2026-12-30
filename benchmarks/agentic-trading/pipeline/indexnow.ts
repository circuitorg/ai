// Sitemap-driven IndexNow post-deploy ping and verification key file emitter.
// Usage:
//   bun pipeline/indexnow.ts --emit-key-file site/dist
//   bun pipeline/indexnow.ts --sitemap https://agentictrading.xyz/sitemap.xml [--fallback-sitemap site/dist/sitemap.xml] [--date YYYY-MM-DD] [--all] [--dry-run]
// Exits 0 gracefully when INDEXNOW_KEY is not configured (pending standalone Bing Webmaster setup).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { SITE } from "../config";

export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
export const MAX_INDEXNOW_URLS = 10_000;

export type SitemapEntry = {
  loc: string;
  lastmod: string | null;
};

export type IndexNowPayload = {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
};

export type IndexNowResult = {
  ok: boolean;
  status: number;
  rateLimited: boolean;
  submitted: number;
  retryAfter: string | null;
  detail: string;
};

const NOINDEX_PATH_PATTERNS = [
  /^\/404(?:\.html|\/|$)/i,
];

const KEY_RE = /^[A-Za-z0-9-]{8,128}$/;

export function validateIndexNowKey(key: string): boolean {
  return KEY_RE.test(key);
}

export function isNoindexPath(pathname: string): boolean {
  return NOINDEX_PATH_PATTERNS.some((pattern) => pattern.test(pathname));
}

function unescapeXml(text: string): string {
  return text
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'");
}

export function parseSitemapXml(xml: string): SitemapEntry[] {
  const entries: SitemapEntry[] = [];
  for (const match of xml.matchAll(/<url\b[^>]*>([\s\S]*?)<\/url>/gi)) {
    const block = match[1] ?? "";
    const locMatch = block.match(/<loc>([\s\S]*?)<\/loc>/i);
    if (!locMatch) continue;
    const loc = unescapeXml((locMatch[1] ?? "").trim());
    if (!loc) continue;
    const lastmodMatch = block.match(/<lastmod>([\s\S]*?)<\/lastmod>/i);
    const lastmodRaw = lastmodMatch ? unescapeXml((lastmodMatch[1] ?? "").trim()) : "";
    const lastmod = lastmodRaw ? lastmodRaw.slice(0, 10) : null;
    entries.push({ loc, lastmod });
  }
  return entries;
}

export function selectIndexNowUrls(
  entries: SitemapEntry[],
  options: {
    origin?: string;
    todayUtc?: string;
    submitAll?: boolean;
    alwaysIncludePaths?: string[];
  } = {},
): string[] {
  const origin = new URL(options.origin ?? SITE.origin).origin;
  const todayUtc = options.todayUtc ?? new Date().toISOString().slice(0, 10);
  const submitAll = options.submitAll ?? false;
  const alwaysInclude = options.alwaysIncludePaths ?? ["/news", "/news/rss.xml"];

  const selected = new Set<string>();

  for (const entry of entries) {
    let parsed: URL;
    try {
      parsed = new URL(entry.loc);
    } catch {
      continue;
    }
    if (parsed.origin !== origin) continue;
    if (isNoindexPath(parsed.pathname)) continue;
    parsed.hash = "";
    const canonical = parsed.href;
    if (submitAll || entry.lastmod === todayUtc) {
      selected.add(canonical);
    }
  }

  for (const extraPath of alwaysInclude) {
    if (isNoindexPath(extraPath)) continue;
    const url = new URL(extraPath, origin);
    url.hash = "";
    selected.add(url.href);
  }

  return [...selected].slice(0, MAX_INDEXNOW_URLS);
}

export function buildIndexNowPayload(origin: string, key: string, urlList: string[]): IndexNowPayload {
  if (!validateIndexNowKey(key)) {
    throw new Error("Invalid IndexNow key: must be 8 to 128 ASCII letters, digits, or hyphens");
  }
  const parsedOrigin = new URL(origin);
  const cleanedUrls = urlList.filter((rawUrl) => {
    try {
      const u = new URL(rawUrl);
      return u.origin === parsedOrigin.origin && !isNoindexPath(u.pathname);
    } catch {
      return false;
    }
  });
  return {
    host: parsedOrigin.host,
    key,
    keyLocation: `${parsedOrigin.origin}/${key}.txt`,
    urlList: cleanedUrls.slice(0, MAX_INDEXNOW_URLS),
  };
}

export function emitIndexNowKeyFile(distDir: string, key: string | undefined): { emitted: boolean; filePath: string | null } {
  const trimmed = (key ?? "").trim();
  if (!trimmed) return { emitted: false, filePath: null };
  if (!validateIndexNowKey(trimmed)) {
    throw new Error("INDEXNOW_KEY is invalid: must be 8 to 128 ASCII letters, digits, or hyphens");
  }
  mkdirSync(distDir, { recursive: true });
  const filePath = path.join(distDir, `${trimmed}.txt`);
  writeFileSync(filePath, `${trimmed}\n`, "utf8");
  return { emitted: true, filePath };
}

export async function submitIndexNow(
  payload: IndexNowPayload,
  fetchImpl: typeof fetch = fetch,
  endpoint = INDEXNOW_ENDPOINT,
): Promise<IndexNowResult> {
  if (payload.urlList.length === 0) {
    return { ok: true, status: 0, rateLimited: false, submitted: 0, retryAfter: null, detail: "no URLs selected" };
  }
  try {
    const response = await fetchImpl(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
    });
    const retryAfter = response.headers.get("retry-after");
    const bodyText = (await response.text().catch(() => "")).slice(0, 240);
    if (response.status === 200 || response.status === 202) {
      return {
        ok: true,
        status: response.status,
        rateLimited: false,
        submitted: payload.urlList.length,
        retryAfter: null,
        detail: `accepted (${response.status})`,
      };
    }
    if (response.status === 429) {
      return {
        ok: false,
        status: 429,
        rateLimited: true,
        submitted: 0,
        retryAfter,
        detail: `rate limited (429)${retryAfter ? `; retry-after=${retryAfter}` : ""}`,
      };
    }
    return {
      ok: false,
      status: response.status,
      rateLimited: false,
      submitted: 0,
      retryAfter,
      detail: `HTTP ${response.status}${bodyText ? `: ${bodyText}` : ""}`,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      rateLimited: false,
      submitted: 0,
      retryAfter: null,
      detail: error instanceof Error ? error.message : String(error),
    };
  }
}

async function loadSitemapXml(source: string, fallback?: string): Promise<{ xml: string; loadedFrom: string }> {
  if (/^https?:\/\//i.test(source)) {
    try {
      const response = await fetch(source, { headers: { accept: "application/xml,text/xml,*/*" } });
      if (response.ok) {
        return { xml: await response.text(), loadedFrom: source };
      }
      if (!fallback || !existsSync(fallback)) {
        throw new Error(`failed to fetch sitemap ${source}: HTTP ${response.status}`);
      }
    } catch (error) {
      if (!fallback || !existsSync(fallback)) throw error;
    }
    return { xml: readFileSync(fallback, "utf8"), loadedFrom: fallback };
  }
  return { xml: readFileSync(source, "utf8"), loadedFrom: source };
}

export async function runCli(argv: string[] = process.argv.slice(2)): Promise<number> {
  const { values } = parseArgs({
    args: argv,
    options: {
      "emit-key-file": { type: "string" },
      sitemap: { type: "string" },
      "fallback-sitemap": { type: "string" },
      date: { type: "string" },
      origin: { type: "string" },
      all: { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
    },
  });

  const key = (process.env.INDEXNOW_KEY ?? "").trim();

  if (values["emit-key-file"]) {
    if (!key) {
      console.log("indexnow: INDEXNOW_KEY not set; skipping key verification file emission");
      return 0;
    }
    const { emitted } = emitIndexNowKeyFile(values["emit-key-file"], key);
    if (emitted) {
      console.log(`indexnow: emitted verification key file in ${values["emit-key-file"]}`);
    }
    return 0;
  }

  if (!key) {
    console.log("indexnow: INDEXNOW_KEY not configured; skipping post-deploy IndexNow ping");
    return 0;
  }
  if (!validateIndexNowKey(key)) {
    console.error("indexnow: invalid INDEXNOW_KEY format (expected 8..128 ASCII alphanumeric or hyphen characters)");
    return 1;
  }

  const origin = values.origin ?? SITE.origin;
  const sitemapSource = values.sitemap ?? "site/dist/sitemap.xml";
  const todayUtc = values.date ?? new Date().toISOString().slice(0, 10);
  const { xml, loadedFrom } = await loadSitemapXml(sitemapSource, values["fallback-sitemap"]);
  const entries = parseSitemapXml(xml);
  const urls = selectIndexNowUrls(entries, { origin, todayUtc, submitAll: values.all });
  const payload = buildIndexNowPayload(origin, key, urls);

  if (values["dry-run"]) {
    console.log(
      `indexnow: [dry-run] loaded ${entries.length} sitemap entries from ${loadedFrom}; selected ${payload.urlList.length} URLs for ${todayUtc} (host=${payload.host})`,
    );
    for (const url of payload.urlList) console.log(`  - ${url}`);
    return 0;
  }

  const result = await submitIndexNow(payload);
  if (result.ok) {
    console.log(`indexnow: submitted ${result.submitted} URLs from ${loadedFrom} -> ${result.detail}`);
    return 0;
  }
  console.warn(`indexnow: submission unsuccessful (${result.detail}); continuing without failing deploy`);
  return 0;
}

if (import.meta.main) {
  runCli().then((code) => process.exit(code));
}
