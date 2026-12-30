import { describe, expect, test } from "bun:test";
import { scanBuiltText } from "./leak-check";

describe("pipeline/leak-check", () => {
  test("allows intentional, disclosed Selv Labs and Circuit cross-promotion links", () => {
    const html = `
      <header>Published by Selv Labs · <a href="https://circuit.org">Explore Circuit</a></header>
      <a href="https://app.circuit.org">Open Circuit App</a>
      <a href="https://docs.circuit.org">Docs</a>
      <a href="https://circuit.org/articles/safety">Safety</a>
      <a href="https://circuit.org/strategies">Live strategy reports</a>
      <a href="https://github.com/circuitorg/ai">circuitorg/ai</a>
      <a href="https://docs.kraken.com/home/mcp">Kraken MCP</a>
    `;
    expect(scanBuiltText("site/dist/index.html", html, { isData: false, isDisclosure: false })).toEqual([]);
  });

  test("blocks secrets, private local paths, staging hosts, and unverified claims", () => {
    const badSecret = `key=${["sk", "ant", "test", "a".repeat(24)].join("-")}`;
    expect(scanBuiltText("site/dist/index.html", badSecret, { isData: false, isDisclosure: false }).length).toBeGreaterThan(0);

    const badPath = "See /home/devuser/project/notes.md or /Users/alice/work/foo";
    expect(scanBuiltText("site/dist/index.html", badPath, { isData: false, isDisclosure: false }).length).toBe(2);

    const badHost = "Preview at https://staging.circuit.org and https://demo.pages.dev";
    expect(scanBuiltText("site/dist/index.html", badHost, { isData: false, isDisclosure: false }).length).toBe(2);

    const badClaim = "Earn guaranteed returns with risk-free trading and a 100% win rate.";
    expect(scanBuiltText("site/dist/index.html", badClaim, { isData: false, isDisclosure: false }).length).toBe(3);

    const warningCopy = "Watch out for tools that promise guaranteed returns.";
    expect(scanBuiltText("site/dist/index.html", warningCopy, { isData: false, isDisclosure: false })).toEqual([]);
  });

  test("requires transparent Selv Labs and Circuit stewardship on indexable /disclosure", () => {
    const okDisclosure = `<html><head><title>Disclosure</title></head><body>Operated by Selv Labs, makers of Circuit. Verify with bun run verify.</body></html>`;
    expect(scanBuiltText("site/dist/disclosure.html", okDisclosure, { isData: false, isDisclosure: true })).toEqual([]);

    const noindexDisclosure = `<html><head><meta name="robots" content="noindex, nofollow" /></head><body>Selv Labs and Circuit. bun run verify.</body></html>`;
    expect(scanBuiltText("site/dist/disclosure.html", noindexDisclosure, { isData: false, isDisclosure: true }).length).toBe(1);

    const missingStewardship = `<html><head></head><body>Independent benchmark. bun run verify.</body></html>`;
    expect(scanBuiltText("site/dist/disclosure.html", missingStewardship, { isData: false, isDisclosure: true }).length).toBe(1);
  });
});
