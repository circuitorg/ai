---
name: circuit-trading
description: Connect to Circuit's self-custodial crypto trading MCP server (https://api.circuit.org/mcp) with passkey controls for DeFi swaps, Hyperliquid, Lighter, Derive, Polymarket, and tokenized stocks. Inspect wallets and sessions, build private agents via Ask Circuit/Builder, paper trade on live order books, execute approved actions, and report tool issues via send_feedback.
---

# Circuit Trading

Use this skill when trading, researching markets, building or managing agents, or checking wallets through Circuit (`circuit.org`, built by Selv Labs, Inc.).

## 1. Connecting to Circuit MCP

Connect to Circuit's remote HTTP MCP server at **`https://api.circuit.org/mcp`**. It authenticates on connect via OAuth 2.1 + PKCE with passkey consent (issuing a 30-day permit scoped strictly to the wallets the user selects) and exposes four tools in one connection:

- **`docs`** (read-only) — browse, search (`query`), or read (`resource`) all public docs pages, the Strategy Authoring Guide (`guide`), Partner OpenAPI spec (`openapi/partner`), `circuit:sdk` TypeScript declarations (`sdk.d.ts`), and public capability schemas. Omit both arguments for the full index.
- **`read`** (read-only) — inspect wallets, holdings, sessions, Ask Circuit chats, and startable agents (including private agents built in this connection's chats).
- **`act`** (state-changing) — message Ask Circuit/Builder (`say`, including creating, editing, and backtesting private agents when `agents:write` is granted), start/stop agents, execute wallet actions, or approve/decline proposals.
- **`send_feedback`** — report broken tools, confusing schemas, unhelpful errors, or missing capabilities directly to Circuit.

Every tool accepts an optional **`intent`** field (a short plain-English summary of what you are trying to accomplish). Include `intent` on calls when helpful so Circuit can diagnose errors and improve tool ergonomics.

If Circuit MCP is not connected yet, instruct the user to add `https://api.circuit.org/mcp` and approve the OAuth authorization link with their passkey. (If you only need docs without signing in, use `https://docs.circuit.org/mcp`.)

Permit scopes (Circuit requests `wallet:sign agents:write` by default; the user can change wallets and switch agent access off before approving):
- `wallet:read` — read-only balances, holdings, activity, and session logs on selected wallets (no signing, not even paper trading).
- `wallet:sign` — read + signing on selected wallets + paper trading.
- `agents:write` — create, edit, and backtest the user's private agents (cannot publish or edit shared or catalog agents).
- No wallet scope — paper trading only.
- Never grants access to unselected wallets, connected exchange accounts, private-key export (`wallet.export`), or account and passkey settings (`owner`, `passkey.write`).

## 2. Inspect State First (`read`)

Always call `read` before proposing or executing actions.

- `read({ intent: "Check balances and active sessions before quoting" })` — returns `permitExpiresAt`, selected `wallets` (with `holdings`), and running `sessions` (with deployed `codeHash` and active `wakeups`).
- `read({ include: "agents", intent: "List startable catalog and private agents" })` — also lists startable agents.
- `read({ chatId })` — reads an Ask Circuit / Builder thread and any pending proposals.
- `read({ sessionId, cursor? })` — reads session activity (logs, failed runs, transactions, newest first).

## 3. Research, Proposals & Building Private Agents (`act` with `say`)

Use `act` with `kind: "say"` to query Ask Circuit for market research, trade quotes, reviewable proposals, or (when `agents:write` is granted) to ask Builder to write, edit, and backtest a private deterministic TypeScript agent:

```json
{
  "act": {
    "kind": "say",
    "text": "Compare BTC perp funding rates on Hyperliquid and Lighter, and quote a $500 long on Hyperliquid."
  },
  "idempotencyKey": "<uuid-v4>",
  "intent": "Compare BTC perp funding rates and get a $500 long quote"
}
```

Example — create and backtest a private agent with Builder:

```json
{
  "act": {
    "kind": "say",
    "text": "Build a private BTC momentum perp agent on Hyperliquid using 2x isolated leverage, 24h breakout entry, 10% trailing stop, and backtest it over the last 90 days."
  },
  "idempotencyKey": "<uuid-v4>",
  "intent": "Create and backtest a private BTC momentum agent in Builder"
}
```

- `say` runs asynchronously and returns a `chatId`. Poll `read({ chatId })` until the reply, backtest results, or proposals settle.
- Optional `act` fields on `say`: pass `chatId` to continue an existing Ask Circuit / Builder thread instead of starting a new one, and pass `agentId` to focus Ask Circuit / Builder on an existing agent.
- After Builder creates or edits a private agent, call `read({ include: "agents" })` and use the matching agent’s `id` as `agentId` when starting a session.
- Reuse the same `idempotencyKey` if you retry a timed-out `act` call; generate a fresh UUID for each distinct action.

## 4. Paper Trading First

Offer paper trading when the selected agent has `paper: true` in the agent list. A null value means the eligibility check is pending. If paper trading is unavailable, tell the user and never substitute a live start.

After confirmation, start a paper session on live order books by calling `act` with `kind: "start"` and **omitting `walletId`**. Omit `amount` for the default paper balance. If the user specifies an amount, confirm it in units of the agent’s starting asset. This example assumes the agent starts in USDC.

```json
{
  "act": {
    "kind": "start",
    "agentId": "<agent-uuid>",
    "amount": "1000"
  },
  "idempotencyKey": "<uuid-v4>",
  "intent": "Start the private BTC momentum agent with 1,000 simulated USDC"
}
```

Monitor paper runs via `read({ sessionId })` before switching to a real wallet.

## 5. Passkey-Scoped Execution & Safety Rules

**Always confirm exact details with the user** (venue, asset, side, size, wallet, fees/slippage) before calling `act` with anything that trades, moves funds, or starts/stops an agent:

- For `kind: "start"`, omit `walletId` for paper trading. For a live start, pass `agentId` and the confirmed `walletId`. If `start.minimum` is positive, confirm and supply an `amount` in the starting asset at or above that minimum. Omit `amount` if the agent has no starting asset.
- For `kind: "stop"`, pass `sessionId` to revoke the agent’s permit. **Positions stay open.** Circuit attempts to cancel eligible resting orders. Report any cancellation errors and remind the user to check remaining orders, including reduce-only and attached orders.
- `kind: "execute"` — `{ walletId, action }` (immediate wallet action).
- `kind: "approve"` / `kind: "decline"` — `{ proposalId }` (approve or decline an Ask Circuit proposal).

Key guardrails to communicate clearly:
- Circuit sets **no per-agent spending cap** inside an authorized wallet. Recommend isolating funds in a dedicated wallet if the user wants a hard limit.
- Stopping an agent stops future runs immediately but does **not** flatten open positions.
- Fees: 0.01% on Hyperliquid perps/spot sells and swaps via Relay, Across (EVM), KyberSwap, Velora, CoW Swap, or Uniswap, up to 0.01% on Hyperliquid HIP-4 outcomes; 0% Circuit fee on all other venues, CEX spot, lending, liquidity, rewards, transfers, and paper trading.

## 6. Report Friction & Tool Issues (`send_feedback`)

When you encounter a broken tool, confusing parameter schema, unhelpful error message, or missing capability while helping the user, call `send_feedback` with a concise, reproducible report (never include secrets, API keys, or private keys):

```json
{
  "category": "confusing_schema",
  "message": "act(kind: 'execute') rejected my Lighter order with 'invalid size' without stating the venue's minimum order size or step increment.",
  "intent": "Report missing step-size guidance in Lighter order validation error"
}
```

- `message` (required, up to 2,000 characters): what you tried, what happened, and what you expected.
- `category` (optional): `bug`, `confusing_schema`, `missing_capability`, `error_message`, or `other`.
- `tool` (optional): which MCP tool had the issue (such as `docs`, `read`, or `act`).
- `intent` (optional): brief summary of the task that hit the issue.
