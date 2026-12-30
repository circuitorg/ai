// The articles: one Markdown file each in src/articles, its question as the title and its FAQ in the front matter,
// so the page, the FAQ markup and the sitemap all read the same text.
import type { AstroComponentFactory } from "astro/runtime/server/index.js";
import { z } from "zod";

const Front = z.object({
  title: z.string(),
  description: z.string(),
  updated: z.coerce.date(),
  faq: z.array(z.object({ q: z.string(), a: z.string() })),
});
type Module = { frontmatter: unknown; Content: AstroComponentFactory };

// The order the index lists them in: the edition's results first, then taxonomy, basics, risks, method, and glossary.
const ORDER = [
  "agentic-trading-benchmark-2026-11-16",
  "agentic-trading-platform-taxonomy",
  "mcp-servers-for-crypto-trading",
  "hyperliquid-perps-ai-trading-agents",
  "defi-yield-lending-ai-agents",
  "self-custodial-ai-trading-bots",
  "what-is-agentic-trading",
  "agentic-trading-risks",
  "how-to-benchmark-ai-trading-agent",
  "agentic-trading-glossary-and-standards",
];
const rank = (slug: string) => (ORDER.includes(slug) ? ORDER.indexOf(slug) : ORDER.length);
const files = import.meta.glob<Module>("./articles/*.md", { eager: true });
export const articles = Object.entries(files)
  .map(([file, module]) => ({ slug: file.replace(/^.*\/(.+)\.md$/, "$1"), ...Front.parse(module.frontmatter), Content: module.Content }))
  .sort((a, b) => rank(a.slug) - rank(b.slug));
export const day = (date: Date) => date.toISOString().slice(0, 10);
export const longDay = (date: Date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
