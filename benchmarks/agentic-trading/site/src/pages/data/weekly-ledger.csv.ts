// CSV export of the weekly industry news ledger generated from site/src/news/issue-*.md summary tables.
import { weeklyLedgerRows } from "../../platforms";

const csvEscape = (value: string | number | null | undefined) => {
  if (value === null || value === undefined) return "";
  const str = String(value);
  return /[",\r\n]/.test(str) ? `"${str.replaceAll('"', '""')}"` : str;
};

export function GET() {
  const headers = [
    "issue",
    "issue_slug",
    "published",
    "window",
    "entity",
    "platform_slug",
    "development",
    "impact",
    "source_label",
    "source_url",
    "issue_url",
  ];
  const lines = [
    headers.join(","),
    ...weeklyLedgerRows.map((row) =>
      [
        row.issue,
        row.issueSlug,
        row.published,
        row.window,
        row.entity,
        row.platformSlug ?? "",
        row.development,
        row.impact,
        row.sourceLabel ?? "",
        row.sourceUrl ?? "",
        row.issueUrl,
      ]
        .map(csvEscape)
        .join(","),
    ),
  ];
  return new Response(`${lines.join("\n")}\n`, {
    headers: { "content-type": "text/csv; charset=utf-8" },
  });
}
