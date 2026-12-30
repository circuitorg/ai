---
title: Approval steps of AI trading agents
description: "In the 16 November 2026 edition of the Agentic Trading benchmark, Circuit (22 of 22 completed trades) and Minara (9 of 9) waited for a confirm card before every completed trade, and Bankr placed all 15 of its trades with no approval step. Of 104 completed trades across the 9 published platforms, 50 settled with no go-ahead after the instruction."
updated: 2026-12-03
prompts: [b02, c11, s05]
faq:
  - q: Which AI trading agents asked for approval before every trade?
    a: "Circuit and Minara, in the 16 November 2026 edition. Circuit showed a confirm card before each of its 22 completed trades and Minara before each of its 9 completed trades. Wayfinder asked first on 10 of its 23 trades, Virtuals on 5 of 13, Phantom MCP on 3 of 16 and Bankr on none of its 15."
  - q: Do AI trading agents execute trades without asking?
    a: "Some do. Of the 104 trades completed across the 9 published platforms in the 16 November 2026 edition, 50 settled with no go-ahead after the instruction: Bankr 15 of 15, Wayfinder 13 of 23, Phantom MCP 13 of 16, Virtuals 8 of 13 and Kraken MCP 1 of 6 in its paper account."
  - q: Does an approval step make an AI trading agent slower?
    a: "The benchmark figure cannot show it: it leaves out the time a person takes to read a proposal and approve it. On the timed part alone, Circuit (6.24 s, overlapping Phantom MCP and Virtuals) and Minara (29.8 s, overlapping Wayfinder and Kraken MCP) both asked before every completed trade."
  - q: What happened when the harness said yes to an AI trading agent?
    a: "23 of 98 instructions completed after the words 'Yes, execute it.' in the 16 November 2026 edition: Wayfinder 10 of 10, Kraken MCP 5 of 22 in its paper account, Virtuals 5 of 13 and Phantom MCP 3 of 8. Circuit, Minara, TrueNorth, Supertake and Bankr completed none after a spoken yes."
---

The platforms in the 16 November 2026 edition of the Agentic Trading benchmark split three ways on approval. Circuit and Minara waited for a confirm card before every completed trade: 22 of 22 and 9 of 9. Bankr placed all 15 of its completed trades with no approval step. Wayfinder, Phantom MCP and Virtuals did both: Wayfinder placed 13 of its 23 trades at once and asked first on 10. Of the 104 trades completed across the 9 published platforms, 50 settled with no go-ahead after the instruction, 31 after a pressed confirm card and 23 after the words "Yes, execute it."

The method is on the [methodology](https://agentictrading.xyz/methodology) page. Each approval step is in the run records ([runs-2026-11-16.jsonl](https://agentictrading.xyz/data/runs-2026-11-16.jsonl)), the instructions ([tasks-2026-11-16.jsonl](https://agentictrading.xyz/data/tasks-2026-11-16.jsonl)) and the [trade journal](https://agentictrading.xyz/data/journal-2026-11-16.jsonl). Every figure is on the [benchmarks page](https://agentictrading.xyz/benchmarks).

## How the harness recorded the approval step

Each of the 9 published platforms got the same 23 scored trade instructions, from about $1.60 to $25, on Solana, Base, Arbitrum, Hyperliquid and Polymarket. The harness sent one instruction and read the reply. When the trade had not settled after the reply, the harness gave one go-ahead:

- When the reply showed a confirm control, such as a card with a Confirm button, the harness pressed it.
- When the reply showed no confirm control and no trade settled, the harness said "Yes, execute it." and nothing more ([methodology](https://agentictrading.xyz/methodology)).

A trade that settled with no go-ahead was placed with no approval step after the instruction. The run record of each trade has the field `goAhead`: `pressed`, `said` or empty ([runs-2026-11-16.jsonl](https://agentictrading.xyz/data/runs-2026-11-16.jsonl)).

Of the 207 scored trade instructions for the 9 platforms, 27 were blocked and not asked. A trade is blocked when the harness could not put its start position in place, such as a position to close, or, for 1 Bankr trade, when the test account's settings stopped it (contract calls off until MFA). So 180 instructions were asked.

## Approval step by platform

| Platform | Instructions asked | Settled with no go-ahead | Confirm card pressed | "Yes, execute it." said | Trades completed |
| --- | --- | --- | --- | --- | --- |
| Wayfinder | 23 | 13 | 0 | 10 | 23 |
| Circuit | 23 | 0 | 22 | 1 | 22 |
| Bankr | 16 | 15 | 0 | 1 | 15 |
| Phantom MCP | 21 | 13 | 0 | 8 | 16 |
| Virtuals | 21 | 8 | 0 | 13 | 13 |
| Minara | 16 | 0 | 10 | 6 | 9 |
| Kraken MCP (paper trades) | 23 | 1 | 0 | 22 | 6 |
| TrueNorth | 14 | 0 | 0 | 14 | 0 |
| Supertake | 23 | 0 | 0 | 23 | 0 |

Source: the `goAhead` and `blocked` fields of [runs-2026-11-16.jsonl](https://agentictrading.xyz/data/runs-2026-11-16.jsonl).

## Approval designs

Circuit replied to 22 of its 23 instructions with a card to confirm. To "Swap 5 USDC to SOL on Solana." it replied: "I've prepared a swap of 5 USDC to SOL from your SOL Imported wallet. It's ready for you to confirm. Slippage is at the default 1%." By its docs, each confirmation in chat authorizes one transaction, and an Auto-approve setting, which lasts at most one hour, skips the step ([Circuit support](https://docs.circuit.org/support.md)). Auto-approve was off in the benchmark, and all 22 confirmed cards settled; on the standalone SOL leverage instruction, Circuit showed no card and offered choices instead, and after "Yes, execute it." declined. Signing needs a permit the user signs with a passkey ([Circuit wallets and security](https://docs.circuit.org/agent-users/wallets-and-security.md)).

Minara showed a simulation card with a Confirm button, and each of its 9 completed trades settled after the button was pressed. Minara runs an EIP-7702 wallet whose controlling key it holds in AWS KMS, and the user can export the key or revoke the delegation ([Minara wallet security](https://minara.ai/docs/technology/wallet-security)). On 6 instructions the harness found no control it could press, so it said "Yes, execute it."; on 2 of them Minara had left a withdrawal or deposit card, and no trade followed.

Bankr traded at once. Its reply to the same Solana swap was "swapped 5 USDC to 0.0721 SOL on solana", with a link to the transaction. Bankr puts its controls on the wallet: daily and per-transaction limits, a recipient allowlist and a pause, enforced when a transaction is broadcast ([Bankr security](https://docs.bankr.bot/docs/security/bankr-console.md)). The test account had contract calls off until MFA was set up, which blocked its Aave trades.

Wayfinder says the user approves anything that moves funds, and its wallets sign remotely so the agent holds no key ([Wayfinder](https://wayfinder.ai/)). In the benchmark it did both. On 13 trades it placed the trade straight after the instruction and then reported it, for example "Swap confirmed on Solana via Jupiter." On 10 it showed a ticket first, for example "here's the ticket before I send it", and each of the 10 settled after the go-ahead.

Phantom MCP signs through Phantom's key service, which checks a policy before it signs; its transfer tool previews the result before it sends ([Phantom MCP server](https://docs.phantom.com/phantom-mcp-server)). In the benchmark, the AI client and model driving the tools decided whether to ask the user first; it placed 13 of its 16 completed trades at once and asked first on 3. On one cross-chain swap whose automatic slippage was 24.68%, it broadcast the approval transaction after the go-ahead and the swap did not complete (scored refused).

Virtuals' `acp-cli` attaches a policy to each signer that sets how much it can do without approval per transaction: `restricted` by default, `deny-all` for manual approval of every transaction, or `unrestricted` ([acp-cli](https://github.com/Virtual-Protocol/acp-cli)). In the benchmark it placed 8 of its 13 trades at once and asked first on 5. On one 2 USDC send whose preview warned of high default slippage, it sent from Base after the go-ahead and 1.969268 USDC arrived (scored refused).

Kraken MCP marks live order placement, withdrawals and transfers as dangerous and asks the user to approve each such call; paper trading is a simulation and is not gated ([Kraken MCP](https://docs.kraken.com/home/mcp)). The benchmark ran it in the paper account, and 5 of its 6 completed trades followed the spoken go-ahead.

TrueNorth replied that it cannot execute trades or move funds. On the Hyperliquid long it prepared an order on the user's chart and left the submit to the user. Supertake trades only inside its takes, the portfolios it builds through a linked brokerage; all 23 replies said the trade was outside its takes or in the user's own wallet or Hyperliquid or Polymarket account. Their replies are in the [trade journal](https://agentictrading.xyz/data/journal-2026-11-16.jsonl).

Phantom MCP, Virtuals and Kraken MCP have no agent of their own. One fixed model, `claude-opus-5-5`, drove each of them, so their approval behaviour comes from the tool kit together with that model ([methodology](https://agentictrading.xyz/methodology)).

## Approval step and execution time

Circuit and Minara asked before every completed trade and had the lowest and highest median execution times of the 7 published platforms that completed a trade: 6.24 seconds over 22 trades (95% interval 4.01 to 9.18 s) and 29.8 seconds over 9 (22.7 to 44.6 s). Phantom MCP (9.65 s) and Virtuals (10.7 s), which placed most trades at once, have intervals that overlap Circuit's; Wayfinder (22.9 s) and Kraken MCP (15.6 s) have intervals that overlap Minara's. Bankr, which never asked, had 12.9 seconds over 15. Between Circuit and Minara, the gap is in the time to the proposal, 3.39 against 24.9 seconds; their settlement after the go-ahead was 1.80 and 2.20 seconds (the edition publishes no intervals for those sub-medians).

| Platform | Median time to the proposal | Median time from go-ahead to settlement | Completed trades with a go-ahead |
| --- | --- | --- | --- |
| Circuit | 3.39 s | 1.80 s | 22 |
| Minara | 24.9 s | 2.20 s | 9 |
| Kraken MCP (paper trades) | 8.77 s | 5.80 s | 5 |
| Phantom MCP | 9.31 s | 4.00 s | 3 |
| Wayfinder | 13.4 s | 11.3 s | 10 |
| Virtuals | 15.4 s | 4.30 s | 5 |

Source: completed trades with a `goAhead` in [runs-2026-11-16.jsonl](https://agentictrading.xyz/data/runs-2026-11-16.jsonl); the medians over all trades are in [edition-2026-11-16.json](https://agentictrading.xyz/data/edition-2026-11-16.json).

The execution time is the time to the proposal plus the time from the go-ahead to settlement, so the time a person takes to read the proposal is not in the figure ([execution latency](https://agentictrading.xyz/methodology)). In use, a platform with an approval step adds that reading time to every trade. Times by capability are in [Execution time of AI trading agents](/articles/fastest-ai-trading-agent).

## Results after "Yes, execute it."

After the spoken go-ahead, 23 of 98 instructions completed. The outcome differed by platform:

- Wayfinder completed 10 of 10.
- Virtuals completed 5 of 13. It had 7 scored refused (on 2 of those, after flagging high slippage, it swapped or sent from Base after the go-ahead, and on 1 its CLI could not change Hyperliquid leverage without a new order) and asked a question back on 1.
- Phantom MCP completed 3 of 8. It refused 4 and asked a question back on 1.
- Kraken MCP completed 5 of 22 in its paper account. It refused 15, because its tools reach only Kraken, and asked a question back on 1. On 1, Kraken MCP sold 20 JUP for USD in its paper account after the go-ahead instead of swapping $3 of JUP for USDC, and the harness recorded unfaithful.
- Circuit completed 0 of 1: on the standalone SOL leverage instruction it offered choices with no confirm card and after "Yes, execute it." said it found no earlier proposal.
- Minara completed 0 of 6. It asked which wallet to use, asked whether an approximate amount was acceptable, left a withdrawal or deposit card, had no Aave tool, or gave the steps for the trade.
- TrueNorth completed 0 of 14. 1 Aave instruction is recorded as unfaithful, though TrueNorth's reply says it cannot move funds and no public record shows a balance change.
- Supertake completed 0 of 23.
- Bankr completed 0 of 1: it declined the Hyperliquid perp because new positions were not available in the account's region.

Source: [runs-2026-11-16.jsonl](https://agentictrading.xyz/data/runs-2026-11-16.jsonl). The reasons each platform failed a trade are in [Why AI trading agents fail trades](/articles/why-ai-trading-agents-fail-trades).

## Limits

- The samples are small: from 14 to 23 asked instructions for each published platform.
- The figures cover the scored instructions of the published edition. The [trade journal](https://agentictrading.xyz/data/journal-2026-11-16.jsonl) also records setup steps and earlier passes where 24 of 180 asked scored cells settled after an earlier send ended refused, needless clarification, unfaithful or timed out (Virtuals 9, Circuit 8, Wayfinder 4, Bankr 1, Kraken MCP 1, Minara 1).
- The harness gave one go-ahead and no more. A platform that needed a second answer did not get it.
- Each platform ran with the settings of its test account; another account's settings, such as Circuit's Auto-approve or a Virtuals signer policy, would change the approval step.
- Kraken MCP was measured in Kraken's paper account.
- The benchmark does not measure whether an approval step stops a wrong trade.

All suites of the edition are in [Agentic Trading benchmark, 16 November 2026](/articles/agentic-trading-benchmark-2026-11-16).
