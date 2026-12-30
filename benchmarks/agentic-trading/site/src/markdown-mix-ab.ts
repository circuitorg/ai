// Mix AB markup for an article's rendered Markdown, in generic rules so that any article text gets it. A plain
// string transform of the HTML that the Markdown module compiles (articles/[slug].astro):
// - the answer that opens an article: its first sentence is set in <strong>;
// - each table: a TABLE label before it (an empty span; the label is CSS generated content), data-label on each
//   cell for the phone layout, and the layout classes from tableLayout (also used by the .astro pages);
// - an ordered list of steps gets class "steps"; a paragraph that starts with "Sources" gets class "sources".
// No text is added or changed.

// Widths per character at a 390px screen, measured: Archivo 14px capitals 9.2, digits 8, other letters 7.1 (4% more
// in the bold first column); IBM Plex Mono 13px 8; the 11px mono column heads 7.
const archivo = (text: string, bold: boolean) =>
  [...text].reduce((sum, ch) => sum + (/[A-Z]/.test(ch) ? 9.2 : /\d/.test(ch) ? 8 : /[a-z]/.test(ch) ? 7.1 : 5), 0) * (bold ? 1.04 : 1);
const widest = (text: string, width: (word: string) => number) => Math.max(0, ...text.split(/\s+/).map(width));

// How a table is laid out, from its head and cell texts:
// - num: a column of figures (every cell starts with a digit, at most two letters per digit), set in the mono;
// - fit: on a phone (a 358px column) the table stays a table only when it fits with no word broken: each column
//   as wide as its widest unbreakable piece (a word of its head or cells; a whole figure cell, since figures never
//   wrap) plus its padding, 356px in all; and the full cells no more than two lines across. Else it stacks;
// - short: when stacked, a column whose cells are all short (18 characters, 26 for the row's name) takes half a line.
export const tableLayout = (heads: string[], rows: string[][]) => {
  const cellsOf = (column: number) => rows.map((row) => row[column] ?? "");
  const num = heads.map((_, column) => {
    const cells = cellsOf(column).filter(Boolean);
    const text = cells.join(" ");
    return cells.length > 0 && cells.every((cell) => /^\d/.test(cell)) && (text.match(/[a-z]/gi)?.length ?? 0) <= 2 * (text.match(/\d/g)?.length ?? 0);
  });
  const width = (cell: string, column: number) => (num[column] ? cell.length * 8 : archivo(cell, column === 0));
  const pad = (column: number) => (column === 0 ? 10 : 6);
  const least = heads.map((head, column) => Math.max(widest(head, (word) => word.length * 7),
    ...cellsOf(column).map((cell) => (num[column] ? cell.length * 8 : widest(cell, (word) => archivo(word, column === 0))))) + pad(column));
  const most = heads.map((_, column) => Math.max(least[column]!, ...cellsOf(column).map((cell) => width(cell, column) + pad(column))));
  const fit = least.reduce((sum, w) => sum + w, 0) <= 356 && most.reduce((sum, w) => sum + w, 0) <= 716;
  const short = heads.map((_, column) => Math.max(0, ...cellsOf(column).map((cell) => cell.length)) <= (column === 0 ? 26 : 18));
  return {
    fit,
    cell: heads.map((_, column) => [num[column] && "num", short[column] && "short"].filter(Boolean).join(" ") || undefined),
  };
};

// The visible text of an HTML fragment: tags dropped, the common entities read back.
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const textOf = (html: string) =>
  html.replace(/<[^>]+>/g, "").replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (entity, code: string) =>
    code[0] === "#" ? String.fromCodePoint(Number.parseInt(code.slice(code[1] === "x" || code[1] === "X" ? 2 : 1), code[1] === "x" || code[1] === "X" ? 16 : 10)) : ENTITIES[code] ?? entity).trim();
const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Adds a class to the opening tag of an element.
const withClass = (open: string, name: string) =>
  /\sclass="/.test(open) ? open.replace(/\sclass="([^"]*)"/, (_, names: string) => ` class="${names} ${name}"`) : open.replace(/^<(\w+)/, `<$1 class="${name}"`);

// The first sentence of a paragraph: from its start to the first ".", "?" or "!" followed by whitespace or the end of
// the paragraph, outside inline elements (so <strong> never cuts a link or code in two) and skipping common abbreviations.
const ABBREV = /(?:^|\s)(?:e\.g|i\.e|vs|U\.S|[A-Z])\.$/;
const boldAnswer = (paragraph: string) => {
  const matched = paragraph.match(/^(<p\b[^>]*>)([\s\S]*)(<\/p>)$/);
  if (!matched) return paragraph;
  const [, open, inner, close] = matched;
  let depth = 0;
  for (const part of inner!.matchAll(/<\/?[a-z][^>]*>|[^<]+/gi)) {
    const token = part[0];
    if (token.startsWith("</")) depth--;
    else if (token.startsWith("<")) depth += /\/>$|^<(br|img|wbr)\b/i.test(token) ? 0 : 1;
    else if (depth === 0) {
      for (const hit of token.matchAll(/[.?!](?=\s|$)/g)) {
        const prefix = textOf(inner!.slice(0, part.index! + hit.index! + 1));
        if (ABBREV.test(prefix)) continue;
        const at = part.index! + hit.index! + 1;
        return `${open}<strong>${inner!.slice(0, at)}</strong>${inner!.slice(at)}${close}`;
      }
    }
  }
  return paragraph;
};

const layTable = (table: string) => {
  const headSource = table.match(/<thead\b[^>]*>[\s\S]*?<\/thead>/i)?.[0] ?? table.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/i)?.[0] ?? "";
  const heads = [...headSource.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)].map((th) => textOf(th[1]!));
  const rows = [...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((tr) => [...tr[1]!.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((td) => textOf(td[1]!))).filter((cells) => cells.length);
  const layout = tableLayout(heads, rows);
  const laid = table.replace(/^<table\b[^>]*>/i, (open) => (layout.fit ? withClass(open, "fit") : open)).replace(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi, (row) => {
    let column = -1;
    return row.replace(/<td\b[^>]*>/gi, (open) => {
      column++;
      const name = layout.cell[column];
      return (name ? withClass(open, name) : open).replace(/>$/, ` data-label="${escape(heads[column] ?? "")}">`);
    });
  });
  return `<span class="fig" data-table aria-hidden="true"></span>${laid}`;
};

// Scan top-level HTML blocks with tag depth tracking so nested same-tag blocks (e.g. nested <ul>/<ol>) stay whole.
const BLOCK_TAGS = /^(?:h[1-6]|p|ol|ul|table|pre|blockquote|div|figure)$/i;
const mapTopLevelBlocks = (html: string, transform: (block: string, tag: string) => string) => {
  const parts: string[] = [];
  let cursor = 0;
  const openRe = /<(h[1-6]|p|ol|ul|table|pre|blockquote|div|figure)\b[^>]*>/gi;
  while (cursor < html.length) {
    openRe.lastIndex = cursor;
    const start = openRe.exec(html);
    if (!start) { parts.push(html.slice(cursor)); break; }
    const tag = start[1]!.toLowerCase();
    if (!BLOCK_TAGS.test(tag)) { cursor = openRe.lastIndex; continue; }
    parts.push(html.slice(cursor, start.index));
    const tagRe = new RegExp(`<(/?)(${tag})\\b[^>]*>`, "gi");
    tagRe.lastIndex = openRe.lastIndex;
    let depth = 1;
    let end = html.length;
    for (let m = tagRe.exec(html); m; m = tagRe.exec(html)) {
      if (m[1] === "/") depth--;
      else if (!m[0].endsWith("/>")) depth++;
      if (depth === 0) { end = tagRe.lastIndex; break; }
    }
    parts.push(transform(html.slice(start.index, end), tag));
    cursor = end;
  }
  return parts.join("");
};

export const mixAbArticle = (html: string) => {
  let first = true;
  let section = "";
  let lead = "";
  return mapTopLevelBlocks(html, (block, tag) => {
    let out = block;
    if (first && tag === "p") out = boldAnswer(out);
    first = false;
    if (tag === "h2") section = textOf(block);
    if (tag === "p" && /^Sources\b/.test(textOf(block))) out = out.replace(/^<p\b[^>]*>/i, (open) => withClass(open, "sources"));
    // A list of steps: its section asks "How do/does…", or the line before it speaks of steps, stages or an order.
    if (tag === "ol" && (/^How (do|does) /.test(section) || /\b(step|stage|in order|same order)/i.test(lead))) out = out.replace(/^<ol\b[^>]*>/i, (open) => withClass(open, "steps"));
    if (tag === "table") out = layTable(out);
    lead = tag === "p" ? textOf(block) : "";
    return out;
  });
};
