// Pure deterministic parser and HTML enhancer for Industry News Markdown issues.
// Shared across /news/issue-NNN pages, /data/weekly-ledger.{json,csv}, and /platforms/<slug> changelogs.

export type NewsLink = {
  label: string;
  url: string;
};

export type NewsItem = {
  id: string;
  section: string;
  isLead: boolean;
  leadTitle?: string;
  rawMarkdown: string;
  text: string;
  excerpt: string;
  dateText: string | null;
  links: NewsLink[];
};

export type SummaryTableRow = {
  entity: string;
  development: string;
  targetAnchor: string | null;
  impactText: string;
  sourceLabel: string | null;
  sourceUrl: string | null;
};

export type ParsedNewsIssue = {
  summaryRows: SummaryTableRow[];
  items: NewsItem[];
};

const STOP_WORDS = new Set([
  "the", "a", "an", "on", "in", "of", "for", "to", "and", "or", "with", "its", "their", "this", "that", "as", "by", "from", "at",
]);

export function stripMarkdownInline(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\((?:[^()\s]+|\([^()\s]*\))+\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractMarkdownLinks(text: string): NewsLink[] {
  const links: NewsLink[] = [];
  const re = /\[([^\]]+)\]\((https?:\/\/(?:[^\s()]+|\([^\s()]*\))+)\)/g;
  for (const match of text.matchAll(re)) {
    const label = stripMarkdownInline(match[1] ?? "");
    const url = match[2] ?? "";
    if (url) links.push({ label: label || url, url });
  }
  return links;
}

export function extractFirstSentence(text: string, maxLen = 220): string {
  const clean = text.replace(/\s+/g, " ").trim();
  const match = clean.match(/^.+?[.?!](?=\s|$)/);
  const sentence = match ? match[0].trim() : clean;
  if (sentence.length <= maxLen) return sentence;
  return `${sentence.slice(0, maxLen - 1).trimEnd()}…`;
}

export function extractDateMention(text: string): string | null {
  const m = text.match(/\b(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*(?:\s+\d{4})?)\b/);
  return m ? m[1]! : null;
}

/**
 * Deterministic slugifier for news items.
 * Produces stable `item-<slug>` IDs from either a Lead heading or the opening subject tokens of a bullet item.
 */
export function buildItemId(source: string, used: Set<string>): string {
  const cleaned = stripMarkdownInline(source)
    .replace(/^Lead:\s*/i, "")
    .replace(/^(?:on\s+)?\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:\s+\d{4})?,?\s+/i, "")
    .toLowerCase();
  const rawTokens = cleaned.match(/[a-z0-9]+/g) ?? [];
  const meaningful: string[] = [];
  for (const token of rawTokens) {
    if (STOP_WORDS.has(token)) continue;
    meaningful.push(token);
    if (meaningful.length >= 4) break;
  }
  const baseSlug = (meaningful.length ? meaningful : rawTokens.slice(0, 3)).join("-").slice(0, 44).replace(/-+$/, "") || "entry";
  const base = `item-${baseSlug}`;
  if (!used.has(base)) {
    used.add(base);
    return base;
  }
  let idx = 2;
  while (used.has(`${base}-${idx}`)) idx++;
  const unique = `${base}-${idx}`;
  used.add(unique);
  return unique;
}

function splitTableCells(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

export function parseNewsMarkdown(raw: string): ParsedNewsIssue {
  const body = raw.replace(/\r\n/g, "\n").replace(/^---\n[\s\S]*?\n---\n/, "");
  const lines = body.split("\n");
  const usedIds = new Set<string>();
  const summaryRows: SummaryTableRow[] = [];
  const items: NewsItem[] = [];

  // 1. Parse optional top 3-column summary table appearing before the first "## " heading.
  let idx = 0;
  while (idx < lines.length && !lines[idx]!.startsWith("## ")) {
    const line = lines[idx]!.trim();
    if (line.startsWith("|") && idx + 1 < lines.length && /^\|[\s:-]+\|/.test(lines[idx + 1]!.trim())) {
      // Skip header + separator
      idx += 2;
      while (idx < lines.length && lines[idx]!.trim().startsWith("|")) {
        const cells = splitTableCells(lines[idx]!);
        if (cells.length >= 3) {
          const entity = stripMarkdownInline(cells[0]!);
          const devRaw = cells[1]!;
          const impactRaw = cells[2]!;
          const anchorMatch = devRaw.match(/\]\((#[a-z0-9-]+)\)/i) ?? cells[0]!.match(/\]\((#[a-z0-9-]+)\)/i);
          const sourceLinks = extractMarkdownLinks(impactRaw);
          summaryRows.push({
            entity,
            development: stripMarkdownInline(devRaw),
            targetAnchor: anchorMatch ? anchorMatch[1]! : null,
            impactText: stripMarkdownInline(impactRaw),
            sourceLabel: sourceLinks[0]?.label ?? null,
            sourceUrl: sourceLinks[0]?.url ?? null,
          });
        }
        idx++;
      }
      break;
    }
    idx++;
  }

  // 2. Parse sections and items (Lead + bullet items under each ## heading).
  let currentSection = "";
  let leadHeading = "";
  let leadLines: string[] = [];

  const flushLead = () => {
    if (!leadHeading) return;
    const leadRaw = leadLines.join("\n").trim();
    const leadText = stripMarkdownInline(leadRaw);
    const id = buildItemId(leadHeading, usedIds);
    items.push({
      id,
      section: "Lead",
      isLead: true,
      leadTitle: leadHeading.replace(/^Lead:\s*/i, "").trim(),
      rawMarkdown: leadRaw,
      text: leadText,
      excerpt: extractFirstSentence(leadText),
      dateText: extractDateMention(leadText),
      links: extractMarkdownLinks(leadRaw),
    });
    leadHeading = "";
    leadLines = [];
  };

  for (const line of lines) {
    const headingMatch = line.match(/^##\s+(.+)$/);
    if (headingMatch) {
      flushLead();
      const title = headingMatch[1]!.trim();
      if (/^Lead:/i.test(title)) {
        currentSection = "Lead";
        leadHeading = title;
        leadLines = [];
      } else {
        currentSection = title;
      }
      continue;
    }

    if (currentSection === "Lead") {
      leadLines.push(line);
      continue;
    }

    if (currentSection && line.startsWith("- ")) {
      const itemRaw = line.slice(2).trim();
      const text = stripMarkdownInline(itemRaw);
      const id = buildItemId(text, usedIds);
      items.push({
        id,
        section: currentSection,
        isLead: false,
        rawMarkdown: itemRaw,
        text,
        excerpt: extractFirstSentence(text),
        dateText: extractDateMention(text),
        links: extractMarkdownLinks(itemRaw),
      });
    }
  }
  flushLead();

  return { summaryRows, items };
}

const escapeAttr = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Injects deterministic `id="item-..."` attributes and quiet copyable `#` anchor links
 * onto the Lead <h2> and every news item <li> in the rendered HTML.
 */
export function annotateNewsHtml(html: string, parsed: ParsedNewsIssue): string {
  const leadItem = parsed.items.find((item) => item.isLead);
  const bulletItems = parsed.items.filter((item) => !item.isLead);

  let out = html;

  // 1. Annotate the Lead <h2> heading with id="item-..." and a quiet copyable anchor link.
  if (leadItem) {
    out = out.replace(/<h2(\b[^>]*)>([\s\S]*?)<\/h2>/i, (full, attrs: string, inner: string) => {
      if (!/^Lead:/i.test(inner.replace(/<[^>]+>/g, "").trim())) return full;
      const cleanAttrs = attrs.replace(/\s+id="[^"]*"/i, "");
      const anchor = ` <a class="item-anchor" href="#${escapeAttr(leadItem.id)}" data-copy-anchor="#${escapeAttr(leadItem.id)}" aria-label="Copy link to ${escapeAttr(leadItem.leadTitle ?? "lead item")}" title="Copy link">#</a>`;
      return `<h2${cleanAttrs} id="${escapeAttr(leadItem.id)}" class="news-item-heading">${inner}${anchor}</h2>`;
    });
  }

  // 2. Annotate each news bullet <li> after the Lead section in exact order.
  let bulletCursor = 0;
  let inSections = false;
  out = out.replace(/<h2\b[^>]*>[\s\S]*?<\/h2>|<li(\b[^>]*)>([\s\S]*?)<\/li>/gi, (match, liAttrs?: string, liInner?: string) => {
    if (match.toLowerCase().startsWith("<h2")) {
      const headingText = match.replace(/<[^>]+>/g, "").trim();
      if (!/^Lead:/i.test(headingText)) inSections = true;
      return match;
    }
    if (!inSections || bulletCursor >= bulletItems.length) return match;
    const item = bulletItems[bulletCursor++]!;
    const attrs = (liAttrs ?? "").replace(/\s+id="[^"]*"/i, "");
    const anchor = ` <a class="item-anchor" href="#${escapeAttr(item.id)}" data-copy-anchor="#${escapeAttr(item.id)}" aria-label="Copy link to item" title="Copy link">#</a>`;
    return `<li${attrs} id="${escapeAttr(item.id)}" class="news-item">${liInner ?? ""}${anchor}</li>`;
  });

  return out;
}

export type PlatformLinkTarget = {
  slug: string;
  name: string;
  linkPatterns: string[];
};

/**
 * Links the first unlinked plain-text mention of tracked platforms inside a news issue body
 * to `/platforms/<slug>`, without touching existing <a>, <code>, <pre>, or headings.
 */
export function linkTrackedPlatformsInHtml(html: string, targets: PlatformLinkTarget[]): string {
  if (!targets.length) return html;

  // Build longest-first pattern list so "Kraken MCP" matches before "Kraken".
  const entries = targets
    .flatMap((target) => target.linkPatterns.map((pattern) => ({ slug: target.slug, pattern })))
    .sort((a, b) => b.pattern.length - a.pattern.length);

  if (!entries.length) return html;
  const escapedPatterns = entries.map((entry) => entry.pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const matcher = new RegExp(`(?<![A-Za-z0-9_/-])(${escapedPatterns.join("|")})(?![A-Za-z0-9_/-])`, "g");
  const slugByLower = new Map(entries.map((entry) => [entry.pattern.toLowerCase(), entry.slug]));

  const linkedSlugs = new Set<string>();
  let rowLinkedSlugs = new Set<string>();
  const skipTags = new Set(["a", "code", "pre", "h1", "h2", "h3", "script", "style"]);
  const stack: string[] = [];

  return html
    .split(/(<[^>]+>)/g)
    .map((part) => {
      if (!part) return part;
      if (part.startsWith("<")) {
        const closeMatch = part.match(/^<\/([a-z0-9]+)/i);
        if (closeMatch) {
          const tag = closeMatch[1]!.toLowerCase();
          if (tag === "tr") rowLinkedSlugs = new Set<string>();
          const last = stack.lastIndexOf(tag);
          if (last >= 0) stack.splice(last, 1);
          return part;
        }
        const openMatch = part.match(/^<([a-z0-9]+)/i);
        if (openMatch && !part.endsWith("/>")) {
          const tag = openMatch[1]!.toLowerCase();
          if (tag === "tr") rowLinkedSlugs = new Set<string>();
          if (!["br", "hr", "img", "meta", "link", "input"].includes(tag)) stack.push(tag);
        }
        return part;
      }
      if (stack.some((tag) => skipTags.has(tag))) return part;
      const inTableCell = stack.includes("td");
      return part.replace(matcher, (matched) => {
        const slug = slugByLower.get(matched.toLowerCase());
        if (!slug) return matched;
        if (inTableCell) {
          if (rowLinkedSlugs.has(slug)) return matched;
          rowLinkedSlugs.add(slug);
          linkedSlugs.add(slug);
          return `<a href="/platforms/${slug}">${matched}</a>`;
        }
        if (linkedSlugs.has(slug)) return matched;
        linkedSlugs.add(slug);
        return `<a href="/platforms/${slug}">${matched}</a>`;
      });
    })
    .join("");
}
