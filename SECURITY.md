# Security

Circuit is built by Selv Labs, Inc. Self-custody and narrow, revocable authority are core to how the platform works.

## Security Model

### Attested Hardware Enclaves
- Self-custodial private keys are generated or sealed inside attested hardware enclaves in Circuit's isolated key service.
- Raw key material is never readable by Circuit staff and never reaches agent code or the trading engine. The engine sends only a signing digest and key reference and receives back a signature.
- You can export self-custodial EVM and Solana private keys anytime under **Account → Wallets → Export private key** using a 2-minute passkey permit, sealed end-to-end to an ephemeral client X25519 key.

### Passkey-Only Auth & Dual-Control Recovery
- Circuit accounts are passkey-only — no email, password, SMS, or social login to phish or reset.
- Wallet recovery is dual-control: it requires both your recovery key (protected by passkey when WebAuthn PRF is supported) and Selv Labs's recovery key. Neither party alone can recover a wallet.

### Scoped, Time-Limited Permits
- **Browser sign-in:** 7-day account permit.
- **Ask Circuit confirmations:** Each trade or transfer arrives as a review card. Confirming the first signing action on a wallet asks for your passkey and unlocks signing on that wallet for 1 hour in that browser tab (never past your browser sign-in). Subsequent confirmations on that wallet reuse the unlock until it expires or the tab reloads, while your other wallets stay locked. Signing out ends every unlock.
- **Real-money agents:** Starting an agent signs a 30-day passkey permit scoped strictly to that single wallet (and one attached exchange account, when required) — never to other wallets, private-key export (`wallet.export`), or account and passkey settings (`owner`, `passkey.write`).
- **MCP & Connected Apps:** OAuth 2.1 + PKCE with passkey consent issues a 30-day permit scoped strictly to selected wallets (`wallet:read` or `wallet:sign`), plus `agents:write` when requested: creating, editing, and backtesting your private agents, never publishing or editing shared ones. You can switch agent access off on the consent screen. Never grants access to unselected wallets, connected exchange accounts, private-key export, or account and passkey settings.
- **CLI credentials:** `circuit auth login` requests `agents:publish` (create, edit, and publish your agents) and read-only access to the wallets you select (`wallet:read`), stored with `0600` permissions in `~/.circuit/auth.toml` and never exposed to agent code.
- **Raw message signing blocklist:** `wallet.messages.sign` blocks EIP-712 token permits, approvals, transfers, withdrawals, delegations, orders, and meta-transactions.
- **Immediate revocation:** Stopping an agent revokes its permit immediately. Connected apps can be revoked anytime under **Account → Connected apps**, and the active CLI session can be revoked with `circuit auth logout` (if `CIRCUIT_TOKEN` is set, unset it after logout).

### Exchange API Keys
- Exchange API keys are sealed in Circuit's key management service and never displayed again.
- Coinbase, Binance, OKX, Bybit, and Kalshi accounts cannot withdraw through Circuit.
- Kraken withdrawals require explicit Withdraw + Query ledger entries permissions and only target pre-existing email-verified Kraken addresses. QFEX withdrawals only target the account's registered Arbitrum One address.

### Explicit Limits
- **No per-agent spend cap:** Within an authorized wallet, an agent can sign any supported money action. A starting amount guides sizing and is not a hard cap. Isolate funds in a dedicated wallet if you want a hard spending limit.
- **Stopping an agent leaves positions open.** When you stop an agent, Circuit attempts to cancel its resting orders except reduce-only orders and orders attached to an entry. Cancellations can fail. Check open orders and positions at the venue after stopping.
- **Simulations are estimates:** Simulated asset changes on review cards are estimates; market and strategy risk remain.

For more detail, see [circuit.org/articles/safety](https://circuit.org/articles/safety) and [docs.circuit.org](https://docs.circuit.org).

---

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Report vulnerabilities privately to:
- **Email:** [support@selvlabs.com](mailto:support@selvlabs.com)
- **Subject:** `[Security] <short summary>`

Include steps to reproduce, affected endpoint/component, and potential impact. We will acknowledge receipt promptly and coordinate remediation and disclosure.
