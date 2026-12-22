// Every page with the date it last changed, so search and answer engines know what to read again.
import { SITE } from "../../../config";
import { articles, day } from "../articles";
import { latest } from "../data";
import { issues, latestNewsDate } from "../news";
import { latestPlatformsDate, platforms } from "../platforms";

export function GET() {
  const latestArticleDate = articles.map((article) => day(article.updated)).sort().at(-1) ?? latest.cycle;
  const newsDate = latestNewsDate() ?? latestArticleDate;
  const platformsDate = latestPlatformsDate();
  const homeDate = [latestArticleDate, newsDate, platformsDate].sort().at(-1) ?? latest.cycle;
  const disclosureDate = [latest.cycle, "2026-12-11"].sort().at(-1) ?? latest.cycle;
  const changelogDate = "2026-12-14";
  const methodologyDate = [latest.cycle, changelogDate].sort().at(-1) ?? latest.cycle;
  const pages = [
    { path: "/", updated: [homeDate, changelogDate].sort().at(-1) ?? homeDate },
    { path: "/platforms", updated: platformsDate },
    ...platforms.map((platform) => ({ path: `/platforms/${platform.slug}`, updated: platform.lastUpdated })),
    { path: "/benchmarks", updated: [latest.cycle, changelogDate].sort().at(-1) ?? latest.cycle },
    { path: "/methodology", updated: methodologyDate },
    { path: "/changelog", updated: changelogDate },
    { path: "/disclosure", updated: disclosureDate },
    { path: "/articles", updated: latestArticleDate },
    ...articles.map((article) => ({ path: `/articles/${article.slug}`, updated: day(article.updated) })),
    { path: "/news", updated: newsDate },
    ...issues.map((item) => ({ path: `/news/${item.slug}`, updated: day(item.published) })),
  ];
  const urls = pages.map(({ path, updated }) => `  <url><loc>${new URL(path, SITE.origin).href}</loc>${updated ? `<lastmod>${updated}</lastmod>` : ""}</url>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`, { headers: { "content-type": "application/xml" } });
}
