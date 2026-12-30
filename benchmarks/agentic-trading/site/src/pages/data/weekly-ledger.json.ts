// Machine-readable weekly industry news ledger generated from site/src/news/issue-*.md summary tables.
import { SITE } from "../../../../config";
import { latestNewsDate } from "../../news";
import { weeklyLedgerRows } from "../../platforms";

export function GET() {
  const payload = {
    name: `${SITE.name} Weekly Industry Ledger`,
    source: new URL("/news", SITE.origin).href,
    updated: latestNewsDate() ?? null,
    count: weeklyLedgerRows.length,
    rows: weeklyLedgerRows,
  };
  return new Response(`${JSON.stringify(payload, null, 2)}\n`, {
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}
