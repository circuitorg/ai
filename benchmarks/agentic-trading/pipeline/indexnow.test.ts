import { describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  buildIndexNowPayload,
  emitIndexNowKeyFile,
  parseSitemapXml,
  runCli,
  selectIndexNowUrls,
  submitIndexNow,
  validateIndexNowKey,
} from "./indexnow";

const SAMPLE_SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://agentictrading.xyz/</loc><lastmod>2026-12-11</lastmod></url>
  <url><loc>https://agentictrading.xyz/benchmarks</loc><lastmod>2026-11-16</lastmod></url>
  <url><loc>https://agentictrading.xyz/platforms</loc><lastmod>2026-12-11</lastmod></url>
  <url><loc>https://agentictrading.xyz/platforms/wayfinder</loc><lastmod>2026-12-11</lastmod></url>
  <url><loc>https://agentictrading.xyz/news</loc><lastmod>2026-12-11</lastmod></url>
  <url><loc>https://agentictrading.xyz/news/issue-002</loc><lastmod>2026-12-11</lastmod></url>
  <url><loc>https://agentictrading.xyz/news/issue-001</loc><lastmod>2026-12-08</lastmod></url>
  <url><loc>https://agentictrading.xyz/disclosure</loc><lastmod>2026-12-11</lastmod></url>
  <url><loc>https://agentictrading.xyz/404</loc><lastmod>2026-12-11</lastmod></url>
  <url><loc>https://agentictrading.xyz/404.html</loc><lastmod>2026-12-11</lastmod></url>
  <url><loc>https://other-host.example/news/issue-002</loc><lastmod>2026-12-11</lastmod></url>
</urlset>`;

describe("pipeline/indexnow", () => {
  test("validates IndexNow key syntax and rejects traversal or malformed strings", () => {
    expect(validateIndexNowKey("a1b2c3d4e5f6g7h8")).toBe(true);
    expect(validateIndexNowKey("abc-12345678")).toBe(true);
    expect(validateIndexNowKey("short")).toBe(false);
    expect(validateIndexNowKey("../etc/passwd")).toBe(false);
    expect(validateIndexNowKey("validkey/subpath")).toBe(false);
    expect(validateIndexNowKey("key with spaces")).toBe(false);
    expect(validateIndexNowKey("")).toBe(false);
  });

  test("parses sitemap XML and filters by deploy UTC date while strictly excluding /404 and foreign hosts", () => {
    const entries = parseSitemapXml(SAMPLE_SITEMAP);
    expect(entries.length).toBe(11);

    const selected = selectIndexNowUrls(entries, {
      origin: "https://agentictrading.xyz",
      todayUtc: "2026-12-11",
    });

    expect(selected).toContain("https://agentictrading.xyz/");
    expect(selected).toContain("https://agentictrading.xyz/platforms");
    expect(selected).toContain("https://agentictrading.xyz/platforms/wayfinder");
    expect(selected).toContain("https://agentictrading.xyz/news");
    expect(selected).toContain("https://agentictrading.xyz/news/issue-002");
    expect(selected).toContain("https://agentictrading.xyz/news/rss.xml");
    expect(selected).toContain("https://agentictrading.xyz/disclosure");

    // Older entries excluded when not submitAll
    expect(selected).not.toContain("https://agentictrading.xyz/benchmarks");
    expect(selected).not.toContain("https://agentictrading.xyz/news/issue-001");

    // Noindex /404 and cross-origin URLs strictly excluded
    expect(selected.some((u) => u.includes("/404"))).toBe(false);
    expect(selected.some((u) => u.includes("other-host.example"))).toBe(false);
  });

  test("submitAll selects all canonical URLs while still excluding /404", () => {
    const entries = parseSitemapXml(SAMPLE_SITEMAP);
    const all = selectIndexNowUrls(entries, {
      origin: "https://agentictrading.xyz",
      todayUtc: "2026-12-11",
      submitAll: true,
    });
    expect(all).toContain("https://agentictrading.xyz/benchmarks");
    expect(all).toContain("https://agentictrading.xyz/news/issue-001");
    expect(all).toContain("https://agentictrading.xyz/disclosure");
    expect(all.some((u) => u.includes("/404"))).toBe(false);
  });

  test("builds valid IndexNow payload and strips any disallowed URLs defensively", () => {
    const payload = buildIndexNowPayload("https://agentictrading.xyz", "12345678abcdef", [
      "https://agentictrading.xyz/news",
      "https://agentictrading.xyz/disclosure",
      "https://agentictrading.xyz/404",
      "https://evil.example/phish",
    ]);
    expect(payload).toEqual({
      host: "agentictrading.xyz",
      key: "12345678abcdef",
      keyLocation: "https://agentictrading.xyz/12345678abcdef.txt",
      urlList: ["https://agentictrading.xyz/news", "https://agentictrading.xyz/disclosure"],
    });
  });

  test("handles HTTP 200, 202, 429, and network failures cleanly", async () => {
    const payload = buildIndexNowPayload("https://agentictrading.xyz", "12345678abcdef", [
      "https://agentictrading.xyz/news",
      "https://agentictrading.xyz/platforms",
    ]);

    const res200 = await submitIndexNow(payload, (async () => new Response("OK", { status: 200 })) as unknown as typeof fetch);
    expect(res200.ok).toBe(true);
    expect(res200.status).toBe(200);
    expect(res200.submitted).toBe(2);

    const res202 = await submitIndexNow(payload, (async () => new Response("Accepted", { status: 202 })) as unknown as typeof fetch);
    expect(res202.ok).toBe(true);
    expect(res202.status).toBe(202);
    expect(res202.submitted).toBe(2);

    const res429 = await submitIndexNow(
      payload,
      (async () => new Response("Too Many Requests", { status: 429, headers: { "retry-after": "60" } })) as unknown as typeof fetch,
    );
    expect(res429.ok).toBe(false);
    expect(res429.rateLimited).toBe(true);
    expect(res429.retryAfter).toBe("60");

    const resErr = await submitIndexNow(payload, (async () => {
      throw new Error("ECONNRESET");
    }) as unknown as typeof fetch);
    expect(resErr.ok).toBe(false);
    expect(resErr.detail).toContain("ECONNRESET");
  });

  test("emits verification key file only when key is set and skips cleanly when unset", () => {
    const dir = mkdtempSync(join(tmpdir(), "indexnow-test-"));
    try {
      const skipped = emitIndexNowKeyFile(dir, "");
      expect(skipped.emitted).toBe(false);
      expect(skipped.filePath).toBeNull();

      const emitted = emitIndexNowKeyFile(dir, "testkey12345678");
      expect(emitted.emitted).toBe(true);
      expect(emitted.filePath).toBe(join(dir, "testkey12345678.txt"));
      expect(existsSync(emitted.filePath!)).toBe(true);
      expect(readFileSync(emitted.filePath!, "utf8")).toBe("testkey12345678\n");

      expect(() => emitIndexNowKeyFile(dir, "../badkey")).toThrow();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("CLI skips gracefully with exit 0 when INDEXNOW_KEY is unset", async () => {
    const prev = process.env.INDEXNOW_KEY;
    delete process.env.INDEXNOW_KEY;
    try {
      const code = await runCli(["--sitemap", "site/dist/sitemap.xml"]);
      expect(code).toBe(0);
    } finally {
      if (prev !== undefined) process.env.INDEXNOW_KEY = prev;
    }
  });
});
