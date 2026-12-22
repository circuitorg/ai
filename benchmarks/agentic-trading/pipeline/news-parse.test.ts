import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { annotateNewsHtml, linkTrackedPlatformsInHtml, parseNewsMarkdown } from "../site/src/news-parse";

describe("site/src/news-parse", () => {
  test("parses all issue summary tables and guarantees every summary table anchor resolves to an item ID", () => {
    const issueFiles = readdirSync("site/src/news")
      .filter((name) => /^issue-\d+\.md$/.test(name))
      .sort()
      .map((name) => join("site/src/news", name));
    expect(issueFiles.length).toBeGreaterThanOrEqual(2);
    for (const file of issueFiles) {
      const raw = readFileSync(file, "utf8");
      const parsed = parseNewsMarkdown(raw);
      expect(parsed.summaryRows.length).toBeGreaterThanOrEqual(4);
      expect(parsed.items.length).toBeGreaterThanOrEqual(15);

      const ids = new Set(parsed.items.map((item) => item.id));
      expect(ids.size).toBe(parsed.items.length);

      for (const row of parsed.summaryRows) {
        expect(row.entity.length).toBeGreaterThan(0);
        expect(row.development.length).toBeGreaterThan(0);
        expect(row.sourceUrl).toMatch(/^https:\/\//);
        expect(row.targetAnchor).toMatch(/^#item-[a-z0-9-]+$/);
        expect(ids.has(row.targetAnchor!.slice(1))).toBe(true);
      }
    }
  });

  test("annotates Lead heading and bullet items with deterministic IDs and copyable anchor links", () => {
    const md = `---
title: "Sample issue"
issue: 99
window: 2026-12-10 to 2026-12-17
dateline: "Issue 099 · 10 Dec to 17 Dec 2026"
---
Lead summary paragraph.

## Lead: Wayfinder v2

Wayfinder shipped v2 on 15 Dec ([docs](https://wayfinder.ai)).

## Platforms

- Bankr updated its CLI on 14 Dec ([commit](https://github.com/BankrBot/skills)).
`;
    const parsed = parseNewsMarkdown(md);
    const html = `
      <p>Lead summary paragraph.</p>
      <h2>Lead: Wayfinder v2</h2>
      <p>Wayfinder shipped v2 on 15 Dec (<a href="https://wayfinder.ai">docs</a>).</p>
      <h2>Platforms</h2>
      <ul><li>Bankr updated its CLI on 14 Dec (<a href="https://github.com/BankrBot/skills">commit</a>).</li></ul>
    `;
    const annotated = annotateNewsHtml(html, parsed);
    expect(annotated).toContain('id="item-wayfinder-v2"');
    expect(annotated).toContain('data-copy-anchor="#item-wayfinder-v2"');
    expect(annotated).toContain('id="item-bankr-updated-cli-14"');
    expect(annotated).toContain('data-copy-anchor="#item-bankr-updated-cli-14"');
  });

  test("links first tracked platform mention in plain text without corrupting existing links, code tags, or headings", () => {
    const html = `
      <h2>Lead: Bankr update</h2>
      <p>Bankr shipped <code>Bankr</code> tools alongside <a href="https://bankr.bot">Bankr docs</a>. Bankr also added Kraken MCP support.</p>
    `;
    const linked = linkTrackedPlatformsInHtml(html, [
      { slug: "bankr", name: "Bankr", linkPatterns: ["Bankr"] },
      { slug: "kraken-mcp", name: "Kraken MCP", linkPatterns: ["Kraken MCP"] },
    ]);
    expect(linked).toContain("<h2>Lead: Bankr update</h2>");
    expect(linked).toContain('<p><a href="/platforms/bankr">Bankr</a> shipped <code>Bankr</code>');
    expect(linked).toContain('<a href="https://bankr.bot">Bankr docs</a>. Bankr also added <a href="/platforms/kraken-mcp">Kraken MCP</a> support.');
  });
});
