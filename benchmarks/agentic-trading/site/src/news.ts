// Weekly Industry News issues: one Markdown file each in src/news (issue-NNN.md).
// Front matter matches the newsletter pipeline output so approved issues drop in cleanly.
import { z } from "zod";
import { day } from "./articles";
import { parseNewsMarkdown, type ParsedNewsIssue } from "./news-parse";

const Front = z.object({
  title: z.string(),
  issue: z.number().int().positive(),
  window: z.string(),
  dateline: z.string(),
  published: z.coerce.date().optional(),
  description: z.string().optional(),
});

type CompiledModule = {
  frontmatter: unknown;
  compiledContent: () => string | Promise<string>;
};

const stripMarkdown = (text: string) =>
  text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

const firstParagraph = (raw: string) => {
  const body = raw.replace(/\r\n/g, "\n").replace(/^---\n[\s\S]*?\n---\n/, "").trim();
  const block = body
    .split(/\n\n+/)
    .map((part) => part.trim())
    .find((part) => part.length > 0 && !part.startsWith("#") && !part.startsWith("|"));
  return block ? stripMarkdown(block) : "";
};

const windowEndDate = (window: string) => {
  const match = window.match(/\b(\d{4}-\d{2}-\d{2})\s*$/);
  if (!match) throw new Error(`news frontmatter window must end with YYYY-MM-DD: ${window}`);
  return new Date(`${match[1]}T00:00:00Z`);
};

const modules = import.meta.glob<CompiledModule>("./news/*.md", { eager: true });
const rawModules = import.meta.glob<string>("./news/*.md", { eager: true, query: "?raw", import: "default" });

export type NewsIssue = {
  slug: string;
  issue: number;
  title: string;
  window: string;
  dateline: string;
  published: Date;
  description: string;
  raw: string;
  parsed: ParsedNewsIssue;
  compiledContent: () => string | Promise<string>;
};

export const issues: NewsIssue[] = Object.entries(modules)
  .map(([file, mod]) => {
    const slug = file.replace(/^.*\/(.+)\.md$/, "$1");
    const front = Front.parse(mod.frontmatter);
    const raw = rawModules[file] ?? "";
    const published = front.published ?? windowEndDate(front.window);
    const description = front.description ?? firstParagraph(raw);
    const parsed = parseNewsMarkdown(raw);
    return {
      slug,
      issue: front.issue,
      title: front.title,
      window: front.window,
      dateline: front.dateline,
      published,
      description,
      raw,
      parsed,
      compiledContent: mod.compiledContent,
    };
  })
  .sort((a, b) => b.issue - a.issue);

export const issueCode = (n: number) => String(n).padStart(3, "0");
export const latestNewsDate = () => (issues[0] ? day(issues[0].published) : undefined);
