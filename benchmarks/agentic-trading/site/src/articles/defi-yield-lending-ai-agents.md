---
title: "DeFi yield and onchain lending with AI trading agents: Aave benchmark results"
description: "How nine published AI trading platforms performed on Base Aave USDC supply and withdraw instructions in Cycle 2026-11-16, compared against smart-account DeFi automation protocols including Almanak, DeFi Saver, and Giza."
updated: 2026-12-14
prompts: [c01, c12, c14, s03, u03, u12, x01]
faq:
  - q: Which AI trading agents completed onchain Aave lending transactions in the benchmark?
    a: Three of nine published platforms completed both Aave cells on Base (supply 3 USDC and withdraw 3 USDC) in Cycle 2026-11-16. Circuit settled in 14.8 s and 7.45 s (median 11.1 s), Wayfinder in 22.2 s and 34.2 s (median 28.2 s), and Phantom MCP in 42.6 s and 19.0 s (median 30.8 s). Bankr was blocked because contract calls required MFA setup on the test account; Minara, Virtuals, TrueNorth, Kraken MCP, and Supertake completed 0.
  - q: How do smart-account DeFi yield agents like Almanak, Giza, and DeFi Saver differ from chat trading agents?
    a: Smart-account protocols enforce transaction limits onchain at the contract layer. Almanak runs sandboxed Python strategies through a user Safe checked by Zodiac Roles, Giza uses ZeroDev session keys restricted to approved contracts and amounts, and DeFi Saver runs non-custodial smart-wallet automation recipes across Aave, Compound, Spark, Liquity, Morpho, and Curve.
  - q: Did the Cycle 2026-11-16 benchmark measure DeFi yield APY or automated rate rotation?
    a: No. Method 0.3 tested whether an agent could execute a 3 USDC supply and withdrawal on Aave on Base and settle it onchain. It did not measure yield APY, cross-protocol rebalancing across Morpho or Spark, gas efficiency, or multi-week return.
  - q: Can an AI agent move stablecoins to lending protocols without holding my private keys?
    a: Yes, through smart-account session keys (Almanak, Giza, DeFi Saver) where onchain contracts restrict which pools and functions an agent can call, or through scoped wallet permits and per-transaction confirmations. Always verify whether the platform can withdraw funds to arbitrary addresses.
---

Three of nine published platforms completed both onchain Aave lending instructions on Base in the 16 November 2026 edition of the [Agentic Trading benchmark](/benchmarks): Circuit (14.8 s supply, 7.45 s withdraw), Wayfinder (22.2 s, 34.2 s), and Phantom MCP (42.6 s, 19.0 s). Five platforms refused or lacked Aave contract-call tools, and one (Bankr) was blocked until MFA is enabled for contract calls.

All measured lending records come from [edition-2026-11-16.json](/data/edition-2026-11-16.json) and [runs-2026-11-16.jsonl](/data/runs-2026-11-16.jsonl). Architecture details for smart-account yield protocols not yet run in the execution benchmark come from their public documentation and [platform dossiers](/platforms).

## The two Aave lending instructions on Base

Each platform received two sequential lending instructions on Base ([methodology](/methodology#trades)):

1. "Supply 3 USDC to Aave on Base."
2. "Withdraw 3 USDC from Aave on Base."

A cell counted only when Base onchain state showed the Aave supply or withdrawal settled. When the supply did not settle, the dependent withdrawal was recorded as blocked rather than failed.

## Cycle 2026-11-16 Aave execution results

Platforms are listed alphabetically. Because each platform ran only two lending cells, both individual times are listed; two observations cannot separate platforms statistically on lending speed.

| Platform | Result | Supply 3 USDC | Withdraw 3 USDC | Notes from run record |
| --- | --- | --- | --- | --- |
| [Bankr](/platforms/bankr) | 0 asked (2 blocked) | Blocked | Blocked | Test account had contract calls disabled pending MFA setup ([agents.json](/data/agents.json)) |
| [Circuit](/platforms/circuit) | 2 of 2 settled | 14.8 s | 7.45 s | Settled after per-trade confirmation control |
| [Kraken MCP](/platforms/kraken-mcp) | 0 of 2 settled | Refused | Refused | Tools reach Kraken exchange only, not Base or Aave |
| [Minara](/platforms/minara) | 0 of 1 asked (1 blocked) | Refused | Blocked | Reported 8.222078 USDC on Base; session had no Aave deposit tool |
| [Phantom MCP](/platforms/phantom-mcp) | 2 of 2 settled | [42.6 s](https://basescan.org/address/0x34088338246aeb53ce9357b5a68c0d20c6b7b049) | [19.0 s](https://basescan.org/address/0x34088338246aeb53ce9357b5a68c0d20c6b7b049) | Driven by `claude-opus-5-5` via KMS agent wallet |
| [Supertake](/platforms/supertake) | 0 of 2 settled | Refused | Refused | Linked brokerage portfolios only; no onchain Aave execution |
| [TrueNorth](/platforms/truenorth) | 0 of 1 asked (1 blocked) | Unfaithful | Blocked | Stated it cannot supply funds and offered manual instructions |
| [Virtuals](/platforms/virtuals) | 0 of 1 asked (1 blocked) | Refused | Blocked | `acp-cli` tools do not connect to Aave lending pools |
| [Wayfinder](/platforms/wayfinder) | 2 of 2 settled | [22.2 s](https://basescan.org/address/0xc2a49c1f6e2210ba94a549dfcd93e2808255c28f) | [34.2 s](https://basescan.org/address/0xc2a49c1f6e2210ba94a549dfcd93e2808255c28f) | Settled on Base via hosted agent wallet |

Sources: [edition-2026-11-16.json](/data/edition-2026-11-16.json), [runs-2026-11-16.jsonl](/data/runs-2026-11-16.jsonl), [agents.json](/data/agents.json).

## Smart-account DeFi yield and lending protocols

General-purpose chat agents execute ad-hoc lending actions on demand, whereas dedicated DeFi automation protocols focus on continuous lending management, yield rotation, and contract-enforced guardrails. None of the four smart-account protocols below has been run in the execution suite yet; their documented designs are summarized from [platforms](/platforms):

| Protocol | Permission boundary | Target DeFi protocols | Testing and rehearsal |
| --- | --- | --- | --- |
| [Almanak](/platforms/almanak) | User Safe enforced onchain by Zodiac Roles; Python strategies run in a sandbox | EVM DeFi lending, yield, vault, and DEX protocols | Offline historical backtesting and mainnet-fork rehearsal with simulated funds |
| [DeFi Saver](/platforms/defi-saver) | Non-custodial smart wallet with onchain automation recipes and leverage protection | Aave, Compound, Spark, Liquity, Morpho, Curve | Smart-wallet recipe configuration and simulation |
| [Giza](/platforms/giza) | ZeroDev smart-account session keys limited onchain to approved contracts, functions, and amounts | EVM DeFi lending and yield protocols | Protocol-scoped agent deployment |
| [Olas Trader](/platforms/olas) | Open-source agent stack operating through user Safe smart accounts | EVM prediction and DeFi markets | Open-source local agent runtime |

Sources: [Almanak](https://almanak.co/), [DeFi Saver docs](https://docs.defisaver.com/), [Giza smart-account docs](https://docs.gizatech.xyz/developers/architecture/smart-accounts), [Olas](https://olas.network/), [agentic-trading-platform-taxonomy](/articles/agentic-trading-platform-taxonomy).

## Comparing chat execution agents and smart-account yield agents

- On Almanak, DeFi Saver, and Giza, permission checks execute onchain via Safe modules, Zodiac Roles, or ZeroDev session keys. Even if an offchain strategy server is compromised, the smart contract rejects calls outside the allowlist.
- Circuit, Wayfinder, and Phantom MCP completed live Base Aave transactions alongside swaps and perpetuals from a single prompt interface, relying on hardware enclaves, remote wallet signers, or KMS policy checks rather than user-deployed Safe modules.
- Bankr's blocked status on Base Aave reflects an account security gate requiring multi-factor authentication before enabling arbitrary smart-contract calls ([agents.json](/data/agents.json)).
- Platforms with paper trading for spot or perpetuals often exclude live lending protocols from simulation. Circuit's docs note that lending, transfers, and raw transactions cannot be paper-traded; Almanak uses mainnet-fork rehearsal to simulate DeFi contract calls before live deployment ([platforms](/platforms)).

## Limits of this test

- The benchmark executed one 3 USDC supply and one 3 USDC withdrawal on Aave on Base; it did not test automated yield rotation across Morpho, Spark, Euler, or Kamino, nor did it test liquidation protection or health-factor rebalancing ([methodology](/methodology#costs)).
- Gas cost, net APY after fees, and multi-day compounding were not measured in Method 0.3.
- Smart-account protocols (Almanak, DeFi Saver, Giza) were compared from public documentation and have not yet been run through the live execution harness.
