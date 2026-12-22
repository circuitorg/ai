# Reproduce the benchmark

There are two levels. The first needs no account, key or money and checks every published figure. The
second runs a new edition against the platforms and needs accounts and a small trading budget.

## 1. Check a published edition

Needs Bun 1.4.3 (or Podman/Docker) and git.

```
git clone https://github.com/circuitorg/ai.git && cd ai/benchmarks/agentic-trading
bun install --frozen-lockfile
bun run verify        # recompute every edition from the committed runs
bun run replay        # replay every recorded trade conversation through the harness's own rule
```

Or, with the pinned runtime and nothing installed:

```
podman build -t agentic-trading-verify -f Containerfile .
podman run --rm agentic-trading-verify
podman run --rm agentic-trading-verify bun run check
```

`bun run verify` reads only committed files. For each closed cycle it:

1. Checks the sha256 of every file the cycle's manifest (`manifests/<cycle>.json`) lists: the recorded
   tasks and runs (`measured/<cycle>/`, held-out runs in `measured/<cycle>/held-out/`), the trade journal
   (`journal/<cycle>.jsonl`), the edition (`editions/<cycle>.json`) and the spec the edition pins.
2. Checks raw measured consistency (no duplicate task or run IDs, no orphan runs, matching cycle and
   visibility, every counted agent listed in `manifest.agents`) and recomputes the edition with
   `pipeline/score.ts` (the same function that made it) from the recorded tasks and runs, less the tasks
   the manifest excludes. Every leaderboard row, interval, category, venue, trade and answer must match
   the committed edition.
3. Reconciles the trade journal with the run records. It fails when an instruction was sent to a
   platform and has no run record, when a record's outcome, timing, evidence, go-ahead, blocked status
   or reply differs from the journal's last attempt, or when a trade record has no journal, unless the
   manifest declares that finding with its reason. It also fails on a declaration that no longer matches
   a finding.
4. Checks that `spec/method-<version>.json` is what the current code writes.

`bun run verify --site https://agentictrading.xyz` (after `bun run site-data`) also checks that the
site serves exactly the data files this checkout produces.

`bun run replay` gives each recorded trade conversation to `harness/instruct.ts`, the code that ran
it, through an adapter that answers with the platform's recorded replies (`harness/replay.ts`). The
replayed outcome, go-ahead and journal notes must equal the recorded ones. Failures decided by the
chain or balance check (money moved elsewhere, or a legacy settled note whose size check was not
recorded in the journal) are counted, not replayed.

### What the checks cannot show

- **Held-out digests.** Each edition has one sha256 digest per held-out pattern, salted with the cycle's
  secret. The verifier checks their number only, until the salt is published.
- **Live references and replies.** A research answer is graded against references read live from
  public APIs around the reply, and the extractor model (`claude-opus-5-5`) reads the reply. The
  verifier recomputes the figures from the recorded verdicts; it does not call the platforms, the APIs
  or the model again. A new run gives new replies and new market data.
- **Chain evidence.** Each settled on-chain trade has an explorer link in its run record (`evidence`).
  The verifier does not query the chains; anyone can open the links.

### Read a manifest

`manifests/<cycle>.json` says what the edition was computed from:

| Field | Holds |
|---|---|
| `spec` | The benchmark the edition used (`spec/method-<version>.json`) and its sha256 |
| `agents` | The platforms, in the order of the edition's rows |
| `files` | sha256 of each committed file the edition reads or writes |
| `excluded` | Recorded tasks that count in no figure, each with its reason |
| `declared` | Each place where the journal and the run records differ, grouped, with the reason |

The site serves the manifest of each cycle at `/data/manifest-<cycle>.json` and the spec at
`/data/method-<version>.json`.

## 2. Run a new edition

A new edition asks every platform the same questions and gives it the same trade instructions, with
real money on public chains. Read `spec/method-<version>.json` first: it lists each question pattern,
each trade cell with its size and the check that decides it, and how each outcome is decided.

### What you need

Copy `.env.example` to `.env` and uncomment the keys you supply. Every account below is an ordinary
public sign-up; the benchmark uses no operator or employee access to any platform (`MEASURE_ENV=staging`
is internal-only and out of scope for public runs). `bun run tools` also requires `npm` for the OKX and
Phantom MCP packages.

| Platform | How the harness reaches it | Account and cost (as checked by the operator) | Runs unattended? |
|---|---|---|---|
| All tool kits and grading | Anthropic API (`ANTHROPIC_API_KEY`) for the research extractor and the driver model | Pay as you go | Yes |
| Circuit | Its remote MCP server (`https://api.circuit.org/mcp`, `CIRCUIT_MCP_PERMIT`) | Free sign-up | Until the 30-day permit expires |
| Wayfinder | The agent server behind its web app; the harness wallet signs in | Free tier | Yes |
| TrueNorth | Its web app; a code to a disposable inbox signs in | Free credits | Yes |
| Bankr | Agent API (`BANKR_API_KEY`, read-only for research; trading permission for `harness/trade.ts`) | $20 a month; lending needs MFA set on the account | Yes |
| Minara | Its web chat in a Chrome profile a person signed in to once | $19 a month plus $0.20 a question | Until the sign-in expires |
| Phantom MCP | Its MCP server, driven by the driver model | Free; one Google or Apple sign-in | After the sign-in |
| Virtuals | Its CLI kit (`acp`), driven by the driver model | Not recorded in registry; needs an agent, an approved signer and a funded wallet | Until the sign-in expires |
| Kraken MCP | Its open-source CLI in paper mode, driven by the driver model | None (paper account) | Yes |
| Supertake | Its web app; a code emailed to the account owner | Free beta; trades need a linked brokerage | No |
| OKX Agent Trade Kit | Its MCP server, market data with no key | Trading needs a verified OKX account | Research only |
| Nansen | Its web agent in a signed-in Chrome over remote debugging | A plan with enough credits for 32 questions | No |
| Coinbase in ChatGPT | The ChatGPT window over remote debugging | ChatGPT plus an eligible US Coinbase account | No |

`registry/agents.json` keeps the current access note, cost and blocker for each platform.

**Money and operator addresses.** The trade suite moves real funds. Before each capability the treasury
(`harness/treasury.ts`) tops the platform's account up to the least balances the spec lists under each
leg's `needs`: at most 22 USDC on Solana, 12 USDC on Base and 20 USD of Hyperliquid equity, with gas
(0.09 SOL, 0.0003 ETH on Base, 0.5 POL). Cells trade 2 to 25 USD and most legs return the money to where
they found it. `bun harness/treasury.ts` shows what the treasury holds and where to fund it.

Before funding a treasury or running `harness/trade.ts` on your own accounts, replace the operator's
account addresses that are currently hardcoded in `templates/execution.json` (`transfer-send` recipient),
`harness/minara.ts`, `harness/virtuals.ts`, `harness/bankr.ts` (Polymarket wallet) and
`harness/wayfinder.ts` (Polymarket wallet) with your own account addresses. Leaving them unchanged would
top up or send funds to the operator's wallets or grade against them.

### Commands

```
bun run tools                                   # Kraken CLI (checksum-verified) + OKX and Phantom MCP via npm (Virtuals acp is separate)
bun harness/run.ts --agent <slug>               # one platform's research questions
bun harness/trade.ts                            # the trade suite, every platform at once
bun run edition -- --cycle <YYYY-MM-DD>         # close a third party's public-only cycle (operator runs `bun run data` with HELD_OUT_DIR)
bun run site-data                               # write site/public/data from committed editions
bun run verify && bun run replay                # check what you made, as above
```

`bun harness/run.ts --agent <slug> --tasks 5 --dry` asks 5 questions and writes nothing.

### The held-out half

Half of the questions and some trade cells come from held-out patterns that stay private until they
are run, so a platform cannot be tuned to them. A third party has no held-out folder: start with an
empty `HELD_OUT_DIR` (created automatically on first use), and the harness writes fresh keys into it.
Close your own cycle with `bun run edition -- --cycle <YYYY-MM-DD>`: because your cycle has no held-out
tasks, it closes without held-out templates while leaving prior committed cycles untouched. Your edition
then has the public half only; compare it with the `public` split of each published row
(`leaderboard-<cycle>.csv`, column `split`).

### Report a difference

Open an issue with the command, the commit, your `manifests/<cycle>.json` and the verifier's output.
