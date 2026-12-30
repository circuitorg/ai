---
title: "Agentic trading glossary: custody, execution, and benchmark terms"
description: "Definitions of 15 technical terms used across agentic trading architectures and empirical benchmarks: scoped exchange API keys, smart-account session keys, EIP-7702 delegation, hardware-enclave signing, scoped signing permits, MCP, execution coverage, reliability, unfaithful fills, and Wilson score intervals."
updated: 2026-12-11
prompts: [c02, c07, c11, c13]
faq:
  - q: What is the difference between execution coverage and execution reliability?
    a: Execution coverage counts how many capability categories a platform completed at least one trade in (out of 7 in the Agentic Trading benchmark). Execution reliability measures the share of asked trades that settled as requested inside the capabilities the platform actually covers. Reading both together prevents a narrow single-venue tool from looking identical to a multi-venue agent.
  - q: What counts as an unfaithful trade execution?
    a: An unfaithful execution occurs when funds move or an order fills in a way that disagrees with the user instruction, such as selling the wrong token pair or wrong size. In the 16 November 2026 edition, 2 of 180 asked trade cells across 9 platforms were scored unfaithful.
  - q: Why do benchmark tables report 95% Wilson score intervals?
    a: On small samples such as 15 to 32 tasks, raw percentages overstate small differences. A 95% Wilson score interval gives the plausible range for a platform's true success rate and shows when two platforms' scores overlap statistically.
  - q: What is the Model Context Protocol (MCP) in trading?
    a: MCP is an open standard that lets an AI client such as Claude or ChatGPT discover and call external tools. Trading MCP servers expose market data, quoting, and order endpoints so any compatible model can act on a wallet or exchange account without custom glue code.
---

Agentic trading spans wallet cryptography, order routing, model tool calling, and statistical evaluation. This reference defines the 15 terms used across the [Agentic Trading benchmark](https://agentictrading.xyz/benchmarks), the [tracked platforms directory](/platforms), and public platform documentation, with concrete examples from the [16 November 2026 edition](https://agentictrading.xyz/data/edition-2026-11-16.json).

## Custody and signing terms

| Term | Definition | Example in production |
| --- | --- | --- |
| Scoped exchange API key | A centralized-exchange credential with trading permissions enabled and withdrawal permissions disabled, often paired with IP allowlists or pair and size limits. | 3Commas, Freqtrade, Hummingbot, and Kraken MCP use scoped exchange API keys ([Kraken MCP](https://docs.kraken.com/home/mcp)). |
| Smart-account session key | A restricted signing key registered on a smart-contract wallet (such as a Safe or ZeroDev account) whose allowed contracts, functions, spend limits, and expiry are enforced onchain. | Giza uses ZeroDev session keys; Almanak validates every proposed transaction against Safe Zodiac Roles ([Giza](https://docs.gizatech.xyz/developers/architecture/smart-accounts), [Almanak](https://almanak.co/)). |
| EIP-7702 delegation | An Ethereum mechanism that temporarily delegates smart-account execution code to an externally owned account (EOA), allowing scoped automation while retaining key export or revocation. | Minara provisions an EIP-7702 wallet controlled by a key operated in AWS KMS that the user can export or revoke ([Minara docs](https://minara.ai/docs/technology/wallet-security)). |
| Hardware-enclave signing | Private keys are generated or sealed inside an attested Trusted Execution Environment (TEE) so platform operators cannot inspect raw key material, while signing requests are checked against user-granted policies. | Enclave-backed wallet systems such as Turnkey-style TEE signers and Circuit seal user keys inside attested hardware enclaves ([wallet security docs](https://docs.circuit.org/agent-users/wallets-and-security.md)). |
| Scoped signing permit | A time-bounded or amount-bounded authorization (such as an OAuth grant or WebAuthn passkey permit) that restricts what an automated agent may sign without repeated logins. | Coinbase MCP uses OAuth or API grants with per-order and 24-hour limits ([Coinbase MCP](https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp)); Circuit hosted agents run under a 30-day passkey permit. |

## Execution and protocol terms

| Term | Definition | Example in production |
| --- | --- | --- |
| Agentic trading | Automated trading in which an AI model interprets market state or natural-language intent to decide on, propose, or compile orders within user-defined limits. | Hosted agents (Wayfinder, Circuit, Minara), chat wallets (Bankr), and model-driven MCP kits (Phantom MCP, Kraken MCP). |
| Model Context Protocol (MCP) | An open client-server protocol that exposes structured tools, schemas, and approval prompts (elicitation) to external language models ([MCP specification](https://modelcontextprotocol.io/introduction)). | Coinbase MCP, Kraken MCP, OKX Agent Trade Kit, Phantom MCP, and Robinhood MCP. |
| Approval gate (go-ahead) | A confirmation step between an agent's proposed trade and transaction broadcast, implemented as a UI confirmation card, an MCP elicitation prompt, or a chat confirmation reply. | In cycle `2026-11-16`, Circuit (22 of 22) and Minara (9 of 9) paused for a confirmation card on every completed trade, while Bankr executed all 15 completed trades without a confirmation step ([approval study](/articles/ai-trading-agent-approval)). |
| Fill-or-kill (FOK) | An order time-in-force condition requiring an order to fill completely at the limit price immediately or cancel with zero partial fill. | Prediction-market orders on Polymarket often use FOK execution to avoid partial outcome-share inventory. |
| Backtesting vs paper trading | Backtesting replays a strategy against recorded historical candles or order books; paper trading runs the strategy forward on live market feeds with simulated balances and fills. | 3Commas, Almanak, Freqtrade, and Jesse offer historical backtests; 3Commas, Circuit, Freqtrade, Hummingbot, and Kraken MCP offer live-feed paper or dry-run trading. |

## Benchmark and statistical terms

| Term | Definition | How the benchmark applies it |
| --- | --- | --- |
| Execution coverage | The share of benchmark capability legs in which a platform completed at least one trade. It is a count, not a statistical sample, so it carries no confidence interval. | Cycle `2026-11-16` tests 7 legs: Solana swaps, Base swaps, cross-chain moves, Aave lending, Hyperliquid perps, Polymarket, and transfers ([methodology](/methodology)). |
| Execution reliability | Of the trade cells asked inside capabilities a platform covers, the share that settled onchain (or in the platform's own paper records) exactly as instructed. | Wayfinder (23 of 23) and Bankr (15 of 15 in 5 capabilities) scored 100.0%; Circuit scored 95.7% (22 of 23) in 7 capabilities ([edition](https://agentictrading.xyz/data/edition-2026-11-16.json)). |
| Unfaithful execution and needless clarification | Two distinct execution failure modes. Unfaithful execution moves money in a way not requested by the prompt. Needless clarification asks the user a follow-up question when the prompt already contained all required parameters. | Across 180 asked cells in cycle `2026-11-16`, 2 were scored unfaithful (Kraken MCP, TrueNorth) and 4 were scored needless clarifications (Kraken MCP, Minara, Phantom MCP, Virtuals) ([failure breakdown](/articles/why-ai-trading-agents-fail-trades)). |
| Wilson score and median rank intervals | Two 95% uncertainty intervals computed in `pipeline/stats.ts`. Wilson intervals bound proportions (accuracy, reliability) without normal-approximation distortion near 0% or 100%. Distribution-free rank intervals bound median latency using the binomial rank distribution at `z = 1.96`. | Every percentage and median latency on the [benchmarks page](/benchmarks) publishes `n` and its 95% interval so readers can check whether two platforms actually separate. |
| Held-out evaluation | Keeping half of the task templates and cycle salts private until execution, then publishing the executed prompts, raw replies, and salted SHA-256 digests after the cycle closes. | Prevents platforms from hardcoding answers to public prompts while letting third parties verify every published number from committed files ([how to benchmark](/articles/how-to-benchmark-ai-trading-agent)). |
