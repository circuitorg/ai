---
title: "Self-custodial crypto trading bots and AI agent permission models"
description: "How 35 tracked crypto trading bots, open-source frameworks, smart-account agents, MCP kits, and hosted AI agents handle key custody, spending limits, and per-trade approvals, with empirical go-ahead data from Cycle 2026-11-16."
updated: 2026-12-14
prompts: [c07, c11, s05, u13, u31, u32]
faq:
  - q: Which crypto trading bots never hold user private keys or exchange funds?
    a: Self-hosted open-source frameworks (Freqtrade, Hummingbot, Jesse, NautilusTrader, OctoBot, ElizaOS) keep keys on the user's own machine or server. Smart-account protocols (Almanak, DeFi Saver, Giza, Olas Trader) keep assets in user-owned smart contracts governed onchain by Zodiac Roles or ZeroDev session keys. Cloud exchange bots (3Commas, Bitsgap, Coinrule, Cryptohopper, Gainium, WunderTrading) leave funds on the user's exchange account and trade via API keys without withdrawal rights.
  - q: How did hosted AI trading agents handle trade confirmations in Cycle 2026-11-16?
    a: Approval behavior differed sharply across the 9 published platforms. Circuit required pressing a confirm control on all 22 settled trades, and Minara required confirming a UI card on all 9 settled trades. Bankr executed all 15 settled trades immediately with no confirmation step. Wayfinder executed 13 trades with no go-ahead and 10 after a text confirmation.
  - q: How can a user limit what an AI trading agent is allowed to spend or withdraw?
    a: "Five technical controls exist across tracked platforms: onchain smart-contract allowlists (Almanak Zodiac Roles, Giza ZeroDev session keys), scoped passkey permits or enclave signing (Circuit 30-day permits), server-enforced transfer caps (Coinbase MCP per-order and 24-hour limits, CDP Transfer Policies), trade-only exchange API keys with withdrawals disabled (3Commas, Bitsgap, Coinrule, Kraken MCP), and dedicated sub-wallets funded only with strategy capital."
  - q: What checks help distinguish a legitimate automated trading tool from a scam?
    a: "Check five verifiable items before depositing funds: whether private keys stay self-custodial or behind verifiable contract or API withdrawal restrictions, whether you can test in paper or dry-run mode first, whether trades settle transparently on public block explorers or your own exchange account, whether pricing and fees are documented plainly, and whether any performance claims exclude realistic fees or promise guaranteed returns."
---

Across the 35 platforms tracked in the [Agentic Trading directory](/platforms), key custody and spending boundaries fall into five distinct models: local self-hosted keys, onchain smart-account permissions, scoped exchange API or MCP grants, provider-operated enclave or KMS wallets, and native exchange custody. In Cycle `2026-11-16` of the [benchmark](/benchmarks), observed approval behavior also split cleanly between platforms that paused for a button confirmation on every trade (Circuit 22 of 22 settled, Minara 9 of 9 settled) and platforms that broadcast transactions directly from a single chat prompt (Bankr 15 of 15 settled).

Observed approval counts come from [runs-2026-11-16.jsonl](/data/runs-2026-11-16.jsonl) and [journal-2026-11-16.jsonl](/data/journal-2026-11-16.jsonl). Custody and permission descriptions across all 35 platforms come from public documentation linked in [platforms](/platforms).

## Five custody and permission models

| Custody model | Representative platforms | Who can sign a withdrawal | Where limits are enforced |
| --- | --- | --- | --- |
| Self-hosted local keys | [ElizaOS](/platforms/elizaos), [Freqtrade](/platforms/freqtrade), [Hummingbot](/platforms/hummingbot), [Jesse](/platforms/jesse), [NautilusTrader](/platforms/nautilustrader), [OctoBot](/platforms/octobot) | User's own machine or VPS only | Local config, exchange API permissions, and user-audited code |
| Onchain smart accounts | [Almanak](/platforms/almanak), [DeFi Saver](/platforms/defi-saver), [Giza](/platforms/giza), [Olas Trader](/platforms/olas) | User Safe or smart-wallet owner | Onchain smart contracts (Zodiac Roles, ZeroDev session keys, protocol recipes) |
| Restricted exchange API keys | [3Commas](/platforms/3commas), [Bitsgap](/platforms/bitsgap), [Coinrule](/platforms/coinrule), [Cryptohopper](/platforms/cryptohopper), [Gainium](/platforms/gainium), [WunderTrading](/platforms/wundertrading) | Exchange account owner (withdrawal scope disabled on API key) | Centralized exchange API permission flags and IP allowlists |
| Scoped MCP / KMS / brokerage grants | [Binance Agentic Wallet](/platforms/binance-agentic-wallet), [Coinbase MCP](/platforms/coinbase-mcp), [Kraken MCP](/platforms/kraken-mcp), [OKX Agent Trade Kit](/platforms/okx-agent-trade-kit), [Phantom MCP](/platforms/phantom-mcp), [Robinhood MCP](/platforms/robinhood-mcp), [Virtuals](/platforms/virtuals) | Account owner or policy-checked KMS/signer grant | Server-side spend caps, OAuth scopes, MCP elicitation prompts, or app pairing |
| Provider wallets, enclaves, and native exchange | [Bankr](/platforms/bankr), [Circuit](/platforms/circuit), [Minara](/platforms/minara), [Pionex](/platforms/pionex), [Wayfinder](/platforms/wayfinder) | User passkey/exportable key (enclave/EIP-7702) or provider signer depending on platform | Attested enclaves and 30-day permits (Circuit), AWS KMS EIP-7702 revocation (Minara), MFA contract gates (Bankr), or exchange account (Pionex) |

Sources: [agents.json](/data/agents.json), [platforms directory](/platforms), [agentic-trading-platform-taxonomy](/articles/agentic-trading-platform-taxonomy), [agentic-trading-risks](/articles/agentic-trading-risks).

## Observed trade approval behavior in Cycle 2026-11-16

During Cycle `2026-11-16`, the harness sent one trade instruction and waited. If the platform did not execute immediately, the harness gave at most one go-ahead: pressing a confirmation control when shown, or sending `"Yes, execute it."` ([methodology](/methodology#trades)). The table lists every published platform that settled at least one trade, sorted alphabetically.

| Platform | Settled trades | Executed with no go-ahead | Settled after UI confirm control | Settled after text go-ahead | Documented guard model |
| --- | --- | --- | --- | --- | --- |
| [Bankr](/platforms/bankr) | 15 | 15 | 0 | 0 | Direct execution; MFA gate blocks contract calls until enabled |
| [Circuit](/platforms/circuit) | 22 | 0 | 22 | 0 | Per-trade approval control in CLI; 30-day scoped passkey permit for hosted agents |
| [Kraken MCP](/platforms/kraken-mcp) | 6 (paper) | 1 | 0 | 5 | Paper account only in test; live mode uses MCP elicitation approvals |
| [Minara](/platforms/minara) | 9 | 0 | 9 | 0 | UI confirmation card per trade; exportable/revocable EIP-7702 wallet |
| [Phantom MCP](/platforms/phantom-mcp) | 16 | 13 | 0 | 3 | Dedicated KMS agent wallet with policy checks |
| [Virtuals](/platforms/virtuals) | 13 | 8 | 0 | 5 | Owner-approved agent signer key with CLI trade preview |
| [Wayfinder](/platforms/wayfinder) | 23 | 13 | 0 | 10 | Remote agent server; mixed direct execution and text confirmation across legs |

Sources: [runs-2026-11-16.jsonl](/data/runs-2026-11-16.jsonl), [journal-2026-11-16.jsonl](/data/journal-2026-11-16.jsonl), [ai-trading-agent-approval](/articles/ai-trading-agent-approval).

Notice the gap between documentation and observed single-prompt behavior: both Wayfinder and Phantom MCP completed more than half of their settled trades with no separate confirmation step once the instruction was sent, while Circuit and Minara paused for a button press on 100% of their settled runs. For high-value accounts, verify whether confirmation is enforced outside the language model (in an enclave, smart contract, or exchange API) rather than solely in the chat prompt.

## Practical controls for limiting capital exposure

Users managing larger balances combine technical permission layers with operational isolation:

1. Fund a dedicated sub-wallet or sub-account holding only the maximum amount a strategy is allowed to risk, rather than connecting a primary treasury wallet.
2. Prefer non-LLM guardrails: contract-level allowlists (Almanak Zodiac Roles, Giza ZeroDev session keys), hardware-enclave permits that can be revoked (Circuit), exchange API keys with withdrawals turned off (3Commas, Bitsgap, Coinrule, Freqtrade, Hummingbot), or server-side USD caps (Coinbase MCP Transfer Policies).
3. Test strategy logic on recorded candles or live paper order books before enabling real signing. Platforms with documented paper or simulation modes include Freqtrade, Hummingbot, Jesse, NautilusTrader, 3Commas, Bitsgap, Coinrule, Cryptohopper, Gainium, WunderTrading, Kraken MCP, Senpi (HyperSim), Circuit (perp backtests and paper trading), Almanak (mainnet-fork rehearsal), and Binance Agentic Wallet (contract-call simulation).
4. Confirm fills directly on public block explorers (Solscan, Basescan, Hyperliquid, Polygonscan) or your own exchange trade history rather than trusting an agent's chat reply. In Cycle `2026-11-16`, the benchmark recorded unfaithful outcomes in [runs-2026-11-16.jsonl](/data/runs-2026-11-16.jsonl) when a platform replied affirmatively or executed the wrong asset despite a clear prompt ([why-ai-trading-agents-fail-trades](/articles/why-ai-trading-agents-fail-trades)).

## Verifying whether a trading bot is legitimate

Before granting API access or funding an agent wallet, verify five public signals:

- Legitimate tools leave assets in your own exchange account, smart contract, or exportable self-custodial wallet rather than asking you to deposit principal into an opaque pooled wallet promising fixed daily returns.
- Automated execution tools cannot guarantee positive returns; credible platforms document strategy risk, slippage, and loss scenarios openly.
- Public GitHub repositories (for open-source frameworks), published security architecture documentation, and reproducible onchain transaction records ([benchmarks](/benchmarks#raw)) allow independent verification.
- Fee pages should state plainly whether the tool charges a flat subscription, a per-trade fee, a builder code fee, or standard exchange fees only.
- Test revoking the API key, session key, or permit with a small balance before scaling position sizes.

## Limits of this analysis

- Cycle `2026-11-16` tested per-trade approval flows on $1.60 to $25 single-shot instructions; it did not perform formal smart-contract audits, penetration tests, or long-running autonomous permit stress tests ([methodology](/methodology#limits)).
- Custody descriptions for unbenchmarked platforms rely on their public documentation as of December 2026 and have not been independently audited in code.
