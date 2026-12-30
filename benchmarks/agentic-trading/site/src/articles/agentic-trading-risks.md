---
title: Agentic trading risks and how platforms handle them
description: "The risks of agentic trading sit in five places: who can sign, what the agent may do without approval, agent errors, untested strategies and market moves. Platforms answer each one differently, from scoped exchange API keys (3Commas, Freqtrade, Kraken) and server-enforced spending limits (Bankr, Coinbase) to onchain permissions (Almanak, DeFi Saver, Giza) and hardware-enclave signing (Circuit)."
updated: 2026-12-11
prompts: [c07, c11, u02]
faq:
  - q: What are the main risks of agentic trading?
    a: A stolen or misused signing key, an agent that trades more than you meant, an agent that misreads an instruction, a strategy that was never tested, and market moves or poor fills. Platforms differ most in who can sign and in what limits the agent works within.
  - q: Who holds the money when an AI agent trades for me?
    a: It depends on the design. On an exchange or broker such as Coinbase, Kraken, Pionex, or Robinhood, the venue holds the account and the agent trades through an API key or OAuth grant. Wallet platforms such as Bankr, Circuit, Minara, and Wayfinder keep funds in a wallet address of yours and differ in who operates the key. Almanak, DeFi Saver, and Giza keep funds in a smart account whose onchain rules limit the agent. Self-hosted frameworks such as Freqtrade and Hummingbot keep keys on the user's own machine.
  - q: Can an AI agent trade without my approval?
    a: On many platforms, yes, within limits you set. Robinhood's external MCP agents have trade approvals off by default and its built-in agents have them on. Bankr executes chat requests without a per-trade confirmation card under daily limits. Circuit agents trade under a 30-day permit you sign with your passkey. Kraken's MCP server asks for approval on each dangerous call unless started with a flag that turns the gate off.
  - q: How can I limit how much money an agent can use?
    a: Use the platform's limits where it has them, such as Bankr's daily and per-transaction limits ($500 each by default), Coinbase's per-order and 24-hour limits, or onchain session-key caps in Almanak and Giza. Where a platform has no per-agent limit, fund a separate wallet or subaccount with only what the agent should trade; Coinbase and Circuit both recommend that pattern.
  - q: How do I test a trading agent before risking money?
    a: Use the testing tools the platform offers. Freqtrade, Hummingbot, Jesse, 3Commas, Coinrule, Almanak, Wayfinder, Minara's Strategy Studio, and Circuit provide historical backtests; Freqtrade, Hummingbot, 3Commas, Kraken's CLI, and Circuit provide live-feed paper or dry-run modes, while Almanak supports mainnet-fork rehearsal. Lending and transfers often cannot be paper-traded, so test those with a small real amount.
---

The risks of agentic trading sit in five places: who can sign transactions, what the agent may do without the user's approval, errors by the agent, strategies that were never tested, and market moves and poor fills. Platforms answer each one differently, and no single design leads on all five. Exchange bots rely on non-withdrawal API keys, Bankr and Coinbase enforce spending limits on their servers, Almanak, DeFi Saver, and Giza put permissions onchain, self-hosted frameworks keep keys local, and Circuit signs in hardware enclaves under a passkey permit.

Each control below links to the platform's own public documentation. Evidence of agent errors comes from the [Agentic Trading benchmark](https://agentictrading.xyz/benchmarks) edition of 16 November 2026.

## Custody models

Because any signer can move funds, custody designs fall into four groups.

| Design | Examples | Who holds funds | Who can sign |
| --- | --- | --- | --- |
| Exchange or broker account | 3Commas, Coinrule, Coinbase, Kraken, Pionex, Robinhood | The exchange or broker | The agent, through an API key or OAuth grant scoped by the user |
| Wallet with a key the provider operates | Bankr, Circuit, Minara, Wayfinder | A wallet address of the user's | The provider's signing service, under the platform's own access rules |
| Smart account with onchain permissions | Almanak, DeFi Saver, Giza | A smart account or Safe the user controls | A key or recipe limited by onchain rules to set contracts and functions |
| Self-run software | Freqtrade, Hummingbot, Jesse, OctoBot | The exchange, or the user's own wallet | The user's own key, on the user's machine or server |

Sources: [3Commas](https://3commas.io/), [Almanak](https://almanak.co/), [Bankr wallets](https://docs.bankr.bot/docs/faq/wallets.md), [Circuit wallets](https://docs.circuit.org/agent-users/wallets-and-security.md), [Coinbase](https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp), [Coinrule](https://coinrule.com/), [DeFi Saver](https://docs.defisaver.com/), [Freqtrade](https://github.com/freqtrade/freqtrade), [Giza](https://docs.gizatech.xyz/developers/architecture/smart-accounts), [Hummingbot](https://hummingbot.org/), [Kraken](https://docs.kraken.com/home/mcp), [Minara](https://minara.ai/docs/technology/wallet-security), [Wayfinder](https://wayfinder.ai/).

Inside the provider-operated wallet group, key handling and export rules differ. Bankr wallets are Privy smart wallets whose keys cannot be exported. Minara creates an EIP-7702 wallet and generates and operates its controlling key in AWS KMS; the user can export the key or revoke the delegation. Wayfinder describes its wallets as non-custodial and signing remotely, so the agent never holds a private key. Circuit describes its wallets as self-custodial: keys are generated or sealed inside attested hardware enclaves, the user can export them with a passkey confirmation, and accounts are passkey-only.

In the smart-account group, limits live onchain. Giza's agent holds session keys that may call only approved protocol contracts and functions up to set amounts, and the user can revoke them. Almanak runs strategy code in a sandbox with no network, secrets, or signing, and checks every proposed action against Safe Zodiac Roles. DeFi Saver executes automated protection recipes through non-custodial smart wallets. On provider-operated wallets such as Bankr, Circuit, Minara, and Wayfinder, by contrast, permission checks run in the provider's own signing service rather than in an onchain policy.

On centralized exchanges, an API key without withdrawal rights limits the blast radius of a compromised credential. 3Commas and Coinrule cannot withdraw user funds, Coinbase's agent tools cannot send funds outside the Coinbase account, and Kraken recommends least-privilege keys. On self-hosted tools such as Freqtrade and Hummingbot, security depends on the user's server hygiene and exchange key scoping.

## Approval and spending limits

An agent with a signing path can trade more, or more often, than the user meant. Platforms limit this with approvals, spending caps, or isolated accounts.

| Platform | Approval | Spending limit |
| --- | --- | --- |
| Bankr | Chat agent acts on request; automations run on schedule | Daily and per-transaction limits ($500 each by default) enforced at broadcast; recipient allowlist; pause switch; raising limits past $1,000 or 25% price impact requires MFA |
| Circuit | Chat trades require confirmation unless Auto-approve is enabled (up to 1 hour); running agents use a 30-day passkey permit | No per-agent cap; agents on the same wallet share its funds, so funding a separate wallet caps exposure |
| Coinbase | Official ChatGPT plugin shows a confirmation card per order; custom MCP has no per-trade approval | User-set per-order and rolling 24-hour limits enforced on Coinbase servers |
| Freqtrade / Hummingbot | Unattended execution once started; optional Telegram confirmation hooks on Freqtrade | Config-level max open trades, stake amount per trade, and exchange subaccount balance limits |
| Giza | Agent acts through session keys after activation | Transaction and protocol limits enforced inside onchain session-key permissions |
| Kraken MCP | Approval on each dangerous call through MCP elicitation; `--allow-dangerous` disables the gate | Position size limits and pair allowlists configured on the API key |
| Minara | Copilot proposes and the user places; Autopilot executes within authorized scope | Not stated in public docs reviewed on 2 December 2026 |
| Robinhood | Trade approvals on by default for built-in agents, off by default for external MCP agents | Dedicated agentic or MCP account |
| Wayfinder | User approves fund-moving prompts; scheduled jobs run inside wallet limits | Not stated in public docs reviewed on 2 December 2026 |

Sources: [Bankr console](https://docs.bankr.bot/docs/security/bankr-console.md), [Bankr automations](https://docs.bankr.bot/docs/agent/automations.md), [Circuit support](https://docs.circuit.org/support.md), [Coinbase](https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp), [Freqtrade](https://www.freqtrade.io/en/stable/), [Giza](https://docs.gizatech.xyz/developers/architecture/smart-accounts), [Kraken](https://docs.kraken.com/home/mcp), [Minara Copilot](https://minara.ai/docs/trade/trading-copilot), [Robinhood](https://robinhood.com/us/en/support/articles/trading-with-your-agent), [Wayfinder](https://wayfinder.ai/).

Two of these controls have documented gaps. Kraken's approval prompt reaches the user only on clients that support MCP elicitation; on other clients a call can run when the model passes `acknowledged: true`, leaving the client's own tool confirmation as the only check. Robinhood notes that an external agent instructed to act without asking can submit orders without confirmation. Both Coinbase and Circuit recommend isolating funds in a dedicated portfolio or wallet holding only what the user is willing to risk.

How often each measured platform asked for a go-ahead in the benchmark is in [AI trading agent approval](/articles/ai-trading-agent-approval).

## Agent errors

A model can misread an instruction, act on stale data, or pick the wrong market. Robinhood warns that agents "can make errors, misinterpret instructions, act on incomplete or outdated information" ([Robinhood](https://robinhood.com/us/en/agents/)). Coinbase warns that lower-tier models may pick the wrong product, such as ETH-USD instead of ETH-USDC ([Coinbase](https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp)).

The benchmark recorded errors of three kinds across its 9 published platforms ([edition](https://agentictrading.xyz/data/edition-2026-11-16.json)):

- 2 of 180 asked trade cells were scored unfaithful: Kraken MCP sold 20 JUP for USD in its simulated paper account after the go-ahead instead of swapping $3 of JUP for USDC, and TrueNorth had one Aave cell scored unfaithful with no public balance record though its reply said it could not move funds.
- 4 of 180 asked trade cells were needless clarifications, a question back when the instruction was clear: one each for Kraken MCP, Minara, Phantom MCP, and Virtuals.
- 14 of 232 scored answers to market questions were incorrect: Bankr 5, Supertake 4, Virtuals 4, and Circuit 1. Kraken MCP, Minara, Phantom MCP, TrueNorth, and Wayfinder gave no wrong answers, though Kraken MCP (77.8% of 27), Phantom MCP (75.0% of 32), and TrueNorth (75.0% of 4) abstained on most questions.

Designs also differ in when the model runs. A chat assistant decides on every trade, so every execution is a new chance to misinterpret intent. Code-compiling platforms such as Almanak and Circuit have a model generate a strategy once as fixed code, shifting error risk to strategy logic and static validation (`almanak check` on Almanak; build and run checks on Circuit).

Pre-trade simulation reduces execution surprises. Phantom MCP exposes a `simulate` tool ([Phantom MCP](https://github.com/phantom/phantom-connect-sdk/tree/main/packages/mcp-server)), Robinhood's `review_equity_order` tool simulates equity orders and returns warnings ([Robinhood](https://robinhood.com/us/en/support/articles/trading-with-your-agent)), and Circuit previews the destination and expected simulated balance changes before raw transactions.

## Testing before real money

A backtest replays a strategy on recorded markets; paper trading runs it forward on live markets with simulated money. Platform coverage varies widely.

| Platform | Backtest | Paper or simulated run | Notable limits |
| --- | --- | --- | --- |
| 3Commas | Historical data on 1-minute candles | Paper trading accounts | Exchange spot and futures only |
| Almanak | Historical data, offline | Mainnet-fork rehearsal with simulated funds and generated Safe permissions | EVM smart-account scope |
| Circuit | Recorded Hyperliquid, Lighter, and Lighter Robinhood perp markets | Live-feed paper trading with venue fees, funding, and liquidation rules | Lending, transfers, raw transactions, and existing open perp positions cannot be paper-traded |
| Freqtrade | Vectorized historical backtesting and hyperopt | Dry-run mode on live exchange feeds | User manages historical data downloads and slippage assumptions |
| Hummingbot | V2 strategy backtesting | Paper-trade exchange connectors | User maintains local runtime and connector settings |
| Kraken MCP | Not stated in public docs | Live-price spot and futures paper trading | Paper fills model no slippage |
| Minara | Strategy Studio | Not stated in public docs | Public docs do not detail paper-trade coverage |
| Wayfinder | Included in free plan | Not stated in public docs | Public docs do not detail paper-trade coverage |

Sources: [3Commas](https://3commas.io/), [Almanak](https://almanak.co/), [Circuit running agents](https://docs.circuit.org/agent-users/running-agents.md), [Freqtrade](https://www.freqtrade.io/en/stable/), [Hummingbot](https://hummingbot.org/), [Kraken](https://docs.kraken.com/home/mcp), [Minara](https://minara.ai/docs/trade/trading-copilot), [Wayfinder](https://wayfinder.ai/), [benchmark registry](https://agentictrading.xyz/data/agents.json).

The Agentic Trading benchmark tests whether single instructions settle as asked with small trades ($1.60 to $25); it does not measure strategy returns, market impact, or large orders ([methodology](https://agentictrading.xyz/methodology)).

## Market moves and fills

A sharp move can liquidate a leveraged perpetual position, and a thin book can fill far from the quoted price. Minara's docs warn that leveraged trading "carries risk of total loss" ([Minara](https://minara.ai/docs/trade/trading-copilot)).

Exits that rest on the venue do not depend on an agent staying online. Minara Copilot plans include entry, take profit, and stop loss ([Minara](https://minara.ai/docs/trade/trading-copilot)), Robinhood agents support stop market and stop limit orders ([Robinhood](https://robinhood.com/us/en/support/articles/trading-with-your-agent)), and Circuit supports reduce-only take-profit and stop-loss orders attached to Hyperliquid and Lighter entries ([Circuit Hyperliquid](https://docs.circuit.org/agent-developers/sdk-reference/hyperliquid.md)). In the 16 November 2026 benchmark, Circuit, Virtuals, and Wayfinder placed the Hyperliquid stop loss (Wayfinder completed 6 of 6 perp tasks; Circuit, Phantom MCP, and Virtuals completed 5 of 6), while Phantom MCP could not add a stop loss because its tools lacked a trigger order type ([journal](https://agentictrading.xyz/data/journal-2026-11-16.jsonl)).

Slippage controls also diverge. Bankr rejects swaps whose estimated price impact exceeds 15% by default ([Bankr](https://docs.bankr.bot/docs/security/bankr-console.md)), and Circuit swaps default to 1% maximum slippage ([Circuit swaps](https://docs.circuit.org/agent-developers/sdk-reference/swap.md)). In the benchmark, two tool kits flagged high default slippage on previews and still broadcast transactions after the go-ahead: Phantom MCP broadcast an approval on a Base-to-Solana buy with 24.68% automatic slippage that did not complete, and Virtuals sent 2 USDC from Base where 1.969268 USDC arrived ([journal](https://agentictrading.xyz/data/journal-2026-11-16.jsonl)). Both cells were scored refused.

Stopping an agent does not always flatten open risk. Bankr's pause switch blocks outbound transactions until lifted ([Bankr](https://docs.bankr.bot/docs/security/bankr-console.md)), Giza's deactivation revokes session keys immediately ([Giza](https://docs.gizatech.xyz/developers/architecture/smart-accounts)), and stopping a Circuit agent releases allocated funds while leaving open perp, prediction, and liquidity positions until the user closes them.
