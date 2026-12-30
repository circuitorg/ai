// RSS 2.0 feed for Industry News weekly issues.
import { SITE } from "../../../../config";
import { issues } from "../../news";
import { annotateNewsHtml } from "../../news-parse";

const escapeXml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

const cdata = (html: string) => `<![CDATA[${html.replaceAll("]]>", "]]]]><![CDATA[>")}]]>`;

function absolutizeIssueFragments(html: string, issueUrl: string): string {
  return html.replace(/href="#([a-z0-9-]+)"/gi, `href="${issueUrl}#$1"`);
}

export async function GET() {
  const feedUrl = new URL("/news/rss.xml", SITE.origin).href;
  const newsUrl = new URL("/news", SITE.origin).href;
  const lastBuild = (issues[0]?.published ?? new Date()).toUTCString();

  const items = await Promise.all(
    issues.map(async (item) => {
      const link = new URL(`/news/${item.slug}`, SITE.origin).href;
      const compiled = await item.compiledContent();
      const annotated = annotateNewsHtml(compiled, item.parsed);
      const html = absolutizeIssueFragments(annotated, link);
      return [
        "    <item>",
        `      <title>${escapeXml(item.title)} (${escapeXml(item.dateline)})</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${item.published.toUTCString()}</pubDate>`,
        `      <description>${escapeXml(item.description)}</description>`,
        `      <content:encoded>${cdata(html)}</content:encoded>`,
        "    </item>",
      ].join("\n");
    }),
  );

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">',
    "  <channel>",
    `    <title>${escapeXml(SITE.name)} · Industry News</title>`,
    `    <link>${escapeXml(newsUrl)}</link>`,
    "    <description>Weekly dispatches on agentic trading platforms, venue APIs, benchmarks, regulation, and security incidents.</description>",
    "    <language>en</language>",
    `    <lastBuildDate>${lastBuild}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");

  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
}
