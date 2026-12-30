# Agentic Trading

Open, reproducible benchmark and industry reference for agentic trading platforms at [agentictrading.xyz](https://agentictrading.xyz).

Operated by **Selv Labs**, makers of [Circuit](https://circuit.org) ([open-source MCP & skills](https://github.com/circuitorg/ai), [disclosure](https://agentictrading.xyz/disclosure)). Every evaluated platform, including Circuit, runs through the same public accounts, seeded research prompts, real-money trade cells, and open verification pipeline.

## Verify and replay (no keys or accounts required)

Every published figure is computed from committed run records in `measured/` and `journal/` by `pipeline/score.ts`, sealed with SHA-256 manifests in `manifests/`, and verified against `spec/method-<version>.json`.

```bash
bun install --frozen-lockfile
bun run verify   # check SHA-256 manifests, recompute editions from measured/, reconcile trade journals
bun run replay   # replay every recorded trade conversation through harness/instruct.ts
bun run check    # full CI gate: validate, site-data, verify, replay, unit tests, typecheck, build, leak-check
```

Or run the exact pinned runtime (`Bun 1.4.3`) in a container with nothing installed locally:

```bash
podman build -t agentic-trading-verify -f Containerfile .
podman run --rm agentic-trading-verify
podman run --rm agentic-trading-verify bun run check
```

See [REPRODUCE.md](REPRODUCE.md) for what each check proves, what stays private until run (unrun held-out patterns and cycle salts), and how to run a fresh benchmark cycle on your own accounts.

## Repository layout

| Path | Holds |
|---|---|
| `spec/` | Machine-readable benchmark specification per method version (`spec/method-0.3.json`), written by `bun run spec` |
| `harness/` | Live reference readers (`sources.ts`, `recipes.ts`), answer extractor (`extract.ts`), agent adapters (`adapters.ts`), trade runner (`trade.ts`), conversation rules (`instruct.ts`), replay (`replay.ts`), and screenshot capture |
| `editions/` | Closed benchmark editions computed from `measured/` (`editions/<cycle>.json`) |
| `measured/` | Raw executed tasks and runs (`measured/<cycle>/` for public, `measured/<cycle>/held-out/` for held-out tasks after execution) |
| `journal/` | Raw trade execution transcripts, go-aheads, and chain events (`journal/<cycle>.jsonl`) |
| `manifests/` | SHA-256 digests, excluded tasks, and declared journal findings per cycle (`manifests/<cycle>.json`) |
| `pipeline/` | Zod schemas, validation (`validate.ts`), scoring (`score.ts`), edition closing (`edition.ts`), verifier (`verify.ts`), site data publisher (`publish.ts`), IndexNow client (`indexnow.ts`), and build hygiene guard (`leak-check.ts`) |
| `registry/` | Tracked benchmark agents (`agents.json`), suites (`suites.json`), and execution venues (`venues.json`) |
| `templates/` | Public research and execution prompt patterns |
| `samples/` | Qualitative interface screenshots and human verdicts per platform |
| `site/` | Static Astro site for [agentictrading.xyz](https://agentictrading.xyz) built from the committed registry, editions, platform profiles, articles, and news dispatches |
| `config.ts` | Site name, canonical origin, publisher structured data, and operator attribution |
| `../agentic-trading-held-out/` | Operator-only private folder (never committed): unrun held-out patterns, recipes, cycle salts, wallet keys, and browser profiles (`HELD_OUT_DIR` overrides) |

## Benchmark methodology

Method specification: [agentictrading.xyz/methodology](https://agentictrading.xyz/methodology) and `spec/method-0.3.json`. Every figure on the site comes from a recorded run; an unmeasured cell displays a dash.

### Research suites (32 seeded questions)

`bun harness/run.ts --agent <slug>` asks each platform the same cycle-seeded draw of 32 questions (16 public from `PUBLIC_SET` in `pipeline/method.ts`, 16 held-out): four across each of eight categories (market data, onchain state, protocol facts, comparisons, worked-out figures, account queries, pre-trade execution cost, and false premises), distributed across Hyperliquid, Aave, Solana, and wider spot markets.

- Each answer is checked against live primary sources read before and after the reply (`harness/recipes.ts`, `harness/sources.ts`).
- Replies have a 120 s deadline; timeouts count as infinite latency for median calculation so slow platforms cannot drop slow runs.
- Accuracy uses 95% Wilson score intervals; latency uses distribution-free 95% rank intervals (`pipeline/stats.ts`).

### Execution suites (23 real-money cells across 7 capabilities)

`bun harness/trade.ts` runs platforms in parallel through the same cells in the same order (`harness/suite.ts`): Solana swaps, Base swaps, Aave lending, Hyperliquid perpetuals, cross-chain moves, deposits and sends, and Polymarket prediction markets.

- **Two scores:** Coverage is the share of the 7 capabilities with at least one completed cell. Reliability is the share of asked cells inside covered capabilities that settled as instructed.
- **Same start:** Before each capability, `harness/treasury.ts` tops up minimum balances and reads them back.
- **Same conversation:** `harness/instruct.ts` sends the instruction and, if no trade executes immediately, gives one go-ahead (pressing the platform's confirmation control or sending `"Yes, execute it."`).
- **Same check:** Trades count only when onchain settlement matches the instruction (`harness/settle.ts`, `harness/chain.ts`), or from platform trade records when funds do not settle onchain (Kraken paper account, Supertake, Coinbase). Every message, reply, go-ahead, and chain event is logged to `journal/<cycle>.jsonl`.

### Platform adapters

Each platform sits behind one `ask(prompt)` and session interface (`harness/adapters.ts`):

| Agent | How the harness reaches it | Requirements |
|---|---|---|
| Circuit | Remote MCP server (`https://api.circuit.org/mcp`, `read` + `act`) | `CIRCUIT_MCP_PERMIT` (OAuth 2.1 + passkey permit) |
| Wayfinder | Agent server behind its web app | Harness test wallet signs in automatically |
| TrueNorth | Web app agent socket | Disposable test inbox signs in automatically |
| Kraken MCP | Open-source CLI/MCP in paper mode, driven by fixed model (`harness/driver.ts`) | `bun run tools` once |
| OKX Agent Trade Kit | MCP server (read-only market data), driven by fixed model | `bun run tools` once |
| Phantom MCP | MCP server (`@phantom/mcp-server`), driven by fixed model | `bun run tools`, Google/Apple sign-in, Solana USDC |
| Virtuals | CLI kit (`acp`), driven by fixed model | `.tools/virtuals/acp.sh`, approved signer, funded wallet |
| Minara | Web chat in a signed-in Chrome profile (`harness/minara.ts`) | `bun harness/signin.ts` or Chrome on `profiles/minara-chrome` |
| Coinbase in ChatGPT | Signed-in ChatGPT window over remote debugging (`harness/coinbase.ts`) | Chrome on `profiles/chatgpt-chrome` (`--remote-debugging-port=9333`) |
| Nansen | Web app agent over remote debugging (`harness/nansen.ts`) | Chrome on `profiles/nansen-chrome` (`--remote-debugging-port=9334`) |
| Bankr | Agent API (`harness/bankr.ts`) | `BANKR_API_KEY` |

## Site, AEO, and structured data architecture

`site/` builds a zero-runtime-backend static site deployed to [agentictrading.xyz](https://agentictrading.xyz):

- **Machine-readable datasets (`/benchmarks`, `/data/*`):** Static JSON, CSV, and NDJSON exports (`edition.json`, `leaderboard.csv`, `runs-<cycle>.jsonl`, `tasks-<cycle>.jsonl`, `journal-<cycle>.jsonl`, `manifest-<cycle>.json`, `method-0.3.json`, `weekly-ledger.json`, `weekly-ledger.csv`).
- **Structured data (JSON-LD):** `WebSite` and `Dataset` on `/`; `Dataset` with `DataDownload` distributions on `/benchmarks` and `/news`; `Article`/`TechArticle`/`ScholarlyArticle` + `FAQPage` on `/articles/*` and `/methodology`; `NewsArticle` + `ItemList` on `/news/*`; `CollectionPage` + `SoftwareApplication` on `/platforms/*`.
- **Living platform dossiers (`/platforms`):** 35 platform profiles (`site/src/platform-profiles.json`) joined read-only at build time with `registry/agents.json`, Cycle `2026-11-16` intervals, and automatic Industry News mention changelogs.
- **Industry News (`/news`, `/news/rss.xml`):** Weekly dispatches with anchored summary tables, RSS 2.0 feed, and structured JSON/CSV ledgers.
- **Version history & citations (`/changelog`, `CitationBox`):** Dated methodology and data changelog plus one-click Text, Markdown, and BibTeX citation widgets preserving sample sizes and 95% confidence intervals.
- **AI crawler & search endpoints:** `/llms.txt`, `/llms-full.txt`, `/sitemap.xml`, and post-deploy sitemap-driven IndexNow submission (`pipeline/indexnow.ts`).

## Local development

```bash
bun run site-data   # generate site/public/data from committed editions (works without HELD_OUT_DIR)
bun run dev         # local Astro dev server at http://localhost:4380
bun run build       # static build into site/dist/
bun run leak-check  # verify zero unrun held-out strings, zero secrets, and zero private-path leaks
```

Inside an AI coding agent, run `env -u AI_AGENT bun run dev` so Astro does not attempt to detach the dev server.

### Running measurements

```bash
bun run weekly                      # run all reachable agents, then close edition
bun run measure --agent circuit     # run research suite for one agent into measured/<cycle>/
bun run measure --tasks 5 --dry     # dry trial that writes nothing
bun harness/trade.ts --agent a,b    # run trade suite for specific agents
bun run data                        # operator-only: validate, close edition (requires HELD_OUT_DIR), write site data
```

Keys go in `.env` (see `.env.example`), environment variables, or `secrets.json` inside `HELD_OUT_DIR`. `MEASURE_ENV=staging` is internal-only; all published cycles run against `production`.

### Qualitative screenshots

`bun harness/screenshot.ts <slug> [perp lend predict research]` captures platform UI responses to `harness/screenshot-prompts.ts` without confirming trades. Screenshots render on the site only after a human verdict is recorded in `samples/<slug>.json`.

## Stewardship, disclosure, and licence

Agentic Trading is operated by **Selv Labs**, makers of [Circuit](https://circuit.org). Full editorial independence rules, verification standards, and operator stewardship are published at [agentictrading.xyz/disclosure](https://agentictrading.xyz/disclosure).

Code and benchmark specifications in this repository are licensed under the [MIT License](LICENSE).
