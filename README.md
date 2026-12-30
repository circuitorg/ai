<p>
  <a href="https://circuit.org">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/circuit-logo-dark.svg">
      <source media="(prefers-color-scheme: light)" srcset="./assets/circuit-logo-light.svg">
      <img alt="Circuit" src="./assets/circuit-logo-light.svg" height="36">
    </picture>
  </a>
</p>

**See it. Trade it. Run it.**

Circuit is a self-custodial trading platform for AI assistants and deterministic TypeScript agents. Connect an assistant over the Model Context Protocol (MCP), build agents with [Builder](https://app.circuit.org) or the [Circuit CLI](https://docs.circuit.org/agent-developers/getting-started/installation), test eligible strategies in paper trading or backtests, and run them on live markets.

This repository is the open-source home for Circuit's MCP manifests ([`server.json`](./server.json), [`smithery.yaml`](./smithery.yaml), [`.mcp.json`](./.mcp.json)), AI agent plugins ([Claude Code](./.claude-plugin/marketplace.json), [Cursor](./.cursor-plugin/plugin.json), [Gemini CLI](./gemini-extension.json)), [official agent skills](./skills), [reference examples](./examples), and [open benchmarks](./benchmarks). [Selv Labs, Inc.](https://selvlabs.com) maintains the trading engine, web app, hardware-enclave key service, and Circuit CLI privately.

[Website](https://circuit.org) · [App](https://app.circuit.org) · [Docs](https://docs.circuit.org) · [Benchmarks](https://circuit.org/benchmarks) · [Partner API](https://circuit.org/agentic-trading-api) · [Pricing](https://circuit.org/pricing) · [Safety](https://circuit.org/articles/safety) · [X (@CircuitAI)](https://x.com/CircuitAI) · [Telegram](https://t.me/circuitorg)

**Live Registries:** [Official MCP Registry (`io.github.circuitorg/circuit`)](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.circuitorg%2Fcircuit/versions/latest) · [skills.sh (`circuitorg/ai`)](https://skills.sh/circuitorg/ai) · [Glama MCP Connector](https://glama.ai/mcp/connectors/io.github.circuitorg/circuit) · [Awesome MCP Servers (`circuit-mcp`)](https://mcpservers.org/servers/circuit-mcp)

---

## Try BTC Momentum without an account

Explore the BTC Momentum strategy rules locally before signing in or connecting a wallet.

Open [`skills/circuit-strategy-visualizer/visualizer.html`](./skills/circuit-strategy-visualizer/visualizer.html), click GitHub's **Download raw file** button, and open the saved file in your browser. Select **`2. Already Long (Hold)`**, then move **BTC vs 24h open** to `0.0%` or below — the decision changes from **HOLD LONG** to **CLOSE LONG**. The demo uses hypothetical prices and places no orders.

[Read the strategy](./examples/btc-momentum/index.ts) · [Run it locally](./examples/btc-momentum) · [Explore the visualizer skill](./skills/circuit-strategy-visualizer/SKILL.md)

---

## What Circuit Does

- **Crypto trading MCP server across venues and chains.** One remote MCP server (`https://api.circuit.org/mcp`) and deterministic TypeScript runtime (`circuit:sdk`) covers the markets below. See the [venue and network compatibility matrix](https://docs.circuit.org/agent-developers/sdk-reference/compatibility-matrix) for the full list of supported venues, chains, order types, and simulation limits:
  - **Perpetuals** on Hyperliquid, Lighter, Lighter Robinhood, Derive, Polymarket perps, and QFEX across crypto, stocks, ETFs, indices, commodities, FX, and pre-IPO markets.
  - **Tokenized stocks** routed across Ondo, xStocks, Backpack, Coinbase, and Robinhood for best net shares on your wallet's chain family ([Swap SDK](https://docs.circuit.org/agent-developers/sdk-reference/swap)).
  - **Spot trading, options, and prediction markets** on Polymarket, Kalshi, Derive options, and connected exchange accounts (Kraken, Coinbase, OKX, Binance, Bybit).
  - **DeFi swaps, bridges, lending, and liquidity** across EVM chains and Solana (Uniswap v3/v4, Relay, Across, CoW Swap, KyberSwap, Velora, Jupiter, Aave V3/V4, Spark, Euler, Morpho, and Kamino).
- **Deterministic agents, not LLM-on-every-tick.** Language models write code well but make trading decisions inconsistently. Circuit agents are deterministic TypeScript (`circuit:sdk`), so the same inputs always produce the same orders.
- **Paper trading on live markets.** Backtest supported perpetual strategies on recorded markets. Paper trading uses live order books and supports only [eligible strategies](https://docs.circuit.org/agent-developers/sdk-reference/compatibility-matrix). For example, Derive perps support paper trading, while Derive options require a live account.
- **Self-custodial by default.** Keys live in attested hardware enclaves where agent code and Circuit staff cannot read them. Export your private keys anytime.

---

## Quickstart

### 1. Connect an AI Assistant via MCP

Connect any MCP client to **`https://api.circuit.org/mcp`** (Streamable HTTP, OAuth 2.1 + PKCE with a 30-day passkey-signed permit) for full Circuit docs, wallet reads, and trading in one connection.

> Need docs only without signing in? Connect coding agents to `https://docs.circuit.org/mcp` or read [`docs.circuit.org/llms-full.txt`](https://docs.circuit.org/llms-full.txt).

#### Paste into your assistant

```text
Connect to my Circuit account over MCP.

1. Add Circuit as a remote MCP server:
   https://api.circuit.org/mcp
2. Sign in when prompted and send me the authorization link, so I can choose which wallets you can use and approve with my passkey.

Confirm the exact details with me before you call act with anything that trades, moves funds, or starts or stops an agent.
```

#### MCP Tools

The MCP server exposes four tools backed by Circuit's Partner API (`/partner/v0.1`) and bundled documentation, with MCP read-only/destructive tool annotations:

| Tool | Mode | Purpose |
| --- | --- | --- |
| `docs` | Read-only | Browse, search (`query`), or read (`resource`) all public docs pages, the Strategy Authoring Guide (`guide`), Partner OpenAPI spec (`openapi/partner`), TypeScript SDK declarations (`sdk.d.ts`), and public capability schemas (`sdk`, `config`, `networks`, `network/*`, `data/*`, `action/*`). Omit both arguments for the full index. |
| `read` | Read-only | Read-only snapshot of permit expiry, selected wallets and holdings, running sessions (deployed `codeHash`, active wakeups), Ask Circuit chat threads/proposals (`chatId`), session activity/logs (`sessionId`), and startable agents (`include: "agents"`, including agents built via MCP). |
| `act` | State-changing | Single state-changing action with a required `idempotencyKey` (UUID): `say` (message Ask Circuit or Builder to research, quote, or create/edit/backtest private agents), `start` (start an agent on a wallet or in paper trading), `stop` (stop a session), `execute` (immediate wallet action), `approve`, or `decline` (Ask Circuit proposals). |
| `send_feedback` | Feedback | Report broken tools, confusing schemas, unhelpful errors, or missing capabilities directly to Circuit. |

---

### 2. Install Official Plugins & Agent Skills

Give any compatible AI assistant structured instructions for trading over Circuit MCP and exploring strategy rules visually.

**Claude Code** (bundles the remote MCP server and both skills):

```text
/plugin install circuit --marketplace circuitorg/ai
```

**Gemini CLI** (bundles the remote OAuth MCP server and skills):

```bash
gemini extensions install https://github.com/circuitorg/ai
```

**Cursor** (bundles the remote MCP server and both skills via [`.cursor-plugin/plugin.json`](./.cursor-plugin/plugin.json)):

Add `https://api.circuit.org/mcp` as a remote MCP server in Cursor or install the bundled skills with `npx skills add circuitorg/ai`.

**Any Agent Skills client** (Codex, Cursor, Claude Code, and others; indexed on [skills.sh/circuitorg/ai](https://skills.sh/circuitorg/ai)):

```bash
npx skills add circuitorg/ai
```

**Official MCP Registry & Directories:**

- Official MCP Registry: [`io.github.circuitorg/circuit`](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.circuitorg%2Fcircuit/versions/latest)
- Glama MCP Connector: [glama.ai/mcp/connectors/io.github.circuitorg/circuit](https://glama.ai/mcp/connectors/io.github.circuitorg/circuit)
- Awesome MCP Servers: [mcpservers.org/servers/circuit-mcp](https://mcpservers.org/servers/circuit-mcp)

| Skill | Path | Registry | What It Covers |
| --- | --- | --- | --- |
| `circuit-trading` | [`skills/circuit-trading/SKILL.md`](./skills/circuit-trading/SKILL.md) | [skills.sh](https://skills.sh/circuitorg/ai/circuit-trading) | Connecting to `https://api.circuit.org/mcp`, searching docs, inspecting state with `read`, paper trading, and passkey-scoped `act` execution. |
| `circuit-strategy-visualizer` | [`skills/circuit-strategy-visualizer/SKILL.md`](./skills/circuit-strategy-visualizer/SKILL.md) | [skills.sh](https://skills.sh/circuitorg/ai/circuit-strategy-visualizer) | Exploring strategy rules and hypothetical decisions in standalone interactive HTML. |

---

### 3. Build & Paper Trade Agents with Builder

Give **Builder** your strategy and risk limits in the [web app](https://app.circuit.org) or through an MCP assistant with `agents:write` access. Builder writes deterministic TypeScript (`circuit:sdk`). Check [venue support](https://docs.circuit.org/agent-developers/sdk-reference/compatibility-matrix) to see which strategies you can backtest or paper trade.

See [`examples/btc-momentum`](./examples/btc-momentum) for a minimal reference strategy (`index.ts` + `circuit.toml`) and [docs.circuit.org](https://docs.circuit.org) for full agent authoring documentation.

---

## Open Benchmarks

All three reproducible Circuit benchmark suites live together under [`benchmarks/`](./benchmarks) so every number can be verified offline from a single clone:

- **Execution & research speed** ([`benchmarks/agentic-trading`](./benchmarks/agentic-trading)): live Q&A and real-money trade speed (`22/22` trades in `6.24s` median) across 14 trading agents and MCP servers ([agentictrading.xyz/benchmarks](https://agentictrading.xyz/benchmarks)).
- **Strategy & venue truth** ([`benchmarks/strategy-benchmarks`](./benchmarks/strategy-benchmarks)): fee-, funding-, slippage-, and drawdown-decomposed replay plus live paper reconciliation across 6 flagship strategies ([circuit.org/benchmarks](https://circuit.org/benchmarks)).
- **Agent safety & codegen evals** ([`benchmarks/financial-agent-evals`](./benchmarks/financial-agent-evals)): deterministic zero-key benchmark covering market truth, strategy codegen, and adversarial safety refusals.

Verify offline in one command (zero API keys):

```bash
cd benchmarks && bun run verify:offline
```

---

## Security & Self-Custody

- **Your keys are yours.** Private keys are generated or sealed inside attested hardware enclaves in Circuit's isolated key service. Raw key material is never readable by Circuit staff or agent code; the engine sends only a signing digest and key reference and receives back the signature. Export self-custodial EVM and Solana keys anytime under **Account → Wallets → Export private key** with a 2-minute passkey permit.
- **Scoped passkey permits.** Passkey-only accounts with dual-control recovery (user recovery key + Selv Labs recovery key). Running a real-money agent or connecting an MCP client signs a 30-day passkey permit scoped strictly to the wallets you select — never to unselected wallets, private-key export (`wallet.export`), or account and passkey settings (`owner`, `passkey.write`).
- **Immediate revocation.** Stopping an agent revokes its permit and leaves positions open. Circuit attempts to cancel eligible resting orders. Check [what can remain open](./SECURITY.md#explicit-limits) after stopping. Connected apps can be revoked anytime under **Account → Connected apps**.
- **Explicit limits.** Circuit sets no per-agent spending cap inside an authorized wallet: an agent can spend anything in its wallet or attached exchange account. Isolate funds in a dedicated wallet when you want a hard limit.

Read [SECURITY.md](./SECURITY.md) for the full security model and responsible disclosure process.

---

## Fees

Circuit has no subscription or monthly fee.

| Surface | Circuit Fee |
| --- | --- |
| Hyperliquid perp orders & spot sells | **0.01%** ($0.10 on a $1,000 order) |
| Hyperliquid outcome (HIP-4) orders | **Up to 0.01%** |
| Swaps via Relay, Across (EVM), KyberSwap, Velora, CoW Swap, or Uniswap | **0.01%** |
| Hyperliquid spot buys, all other supported venues, other swap routes, lending, liquidity, rewards, transfers, and paper trading | **0% (Free)** |

Fees are built into the quoted order or transaction (never a separate transfer). Venue, network, router, and bridge fees still apply. Circuit shares part of its fee with agent creators, routing apps, and referrers (claimable in USDC on Base once earnings reach $5). See [circuit.org/pricing](https://circuit.org/pricing).

---

## License

MIT — see [LICENSE](./LICENSE).

<sub>Circuit (`circuit.org`) is built by Selv Labs, Inc. — the team behind Delegate and Clusters.</sub>
