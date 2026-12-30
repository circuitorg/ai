# Apples-to-Apples Framework & Platform Comparison

This table compares Circuit against open-source trading frameworks and hosted bot platforms on identical operational criteria, including where rival frameworks are the better choice.

| Dimension | Circuit (`circuit:sdk`) | Hummingbot | Freqtrade | NautilusTrader | 3Commas | Bankr |
| --- | --- | --- | --- | --- | --- | --- |
| **Custody & key isolation** | Self-custodial hardware enclaves; agents never see private keys; 30-day revocable passkey permit | Self-hosted local encrypted keys / exchange API keys | Self-hosted local exchange API keys | Self-hosted local keys / institutional FIX/API | Centralized exchange API keys hosted on cloud | Privy/smart-wallet custody via social/chat interface |
| **Execution language** | Deterministic TypeScript (`circuit:sdk`) | Python / Cython | Python | Rust core + Python/Cython | Preset UI forms (DCA, Grid, Signal) | Natural-language chat prompts |
| **Backtest to paper parity** | Built-in native perp backtest + live order-book paper trading + 6-venue paper lending (`#9433`) | Separate backtesting module; live paper mode available | Strong native historical backtest + dry-run mode | High-fidelity tick/L2 event-driven backtest + live parity | Historical DCA/Grid backtest; demo fills without order-book slippage | No native historical strategy backtester |
| **Cold start to paper run** | Minutes (no VPS, Docker, or RPC keys) | 30 to 90 min (Docker + connector config) | 30 to 90 min (Docker + data download + config) | Hours to days (Rust/Python build + data adapters) | 10 to 20 min (CEX account + API keys) | Minutes (social login) |
| **Venue coverage** | 22 networks, Hyperliquid, Lighter, Derive, Polymarket, Kraken, Coinbase, Aave/Morpho/Kamino | CEX spot/perps + Gateway DEX connectors | CEX spot/futures (CCXT) | CEX + TradFi (IBKR, Binance, Bybit, Databento) | CEX spot/futures + Hyperliquid | Base/Solana/Polygon swaps & limited perps |
| **Subscription pricing** | $0 subscription (using Circuit is free) | Free open source (self-hosted infra cost) | Free open source (self-hosted infra cost) | Free open source (self-hosted infra cost) | Paid tiers (~$20 to $140/mo) | Free tier + swap/execution fees |
| **Honest trade-off: when to pick the rival** | Pick Circuit for zero-infra hosted TypeScript determinism, enclave custody, and cross-venue DeFi + perp + prediction agents | **Pick Hummingbot** for custom high-frequency CEX market making on your own colocated server | **Pick Freqtrade** for local Python ML/hyperopt workflows over CCXT CEX candles | **Pick NautilusTrader** for tick-level L2/L3 order-book simulation and low-latency Rust/TradFi colocation | **Pick 3Commas** for point-and-click CEX DCA/Grid templates without writing code | **Pick Bankr** for casual one-off social-feed token swaps |

## Open PR Invitation for Rival Adapters

Maintain Hummingbot, Freqtrade, NautilusTrader, or another open-source trading engine? Open a PR with a reproducible benchmark run on the same dates and fee assumptions (`strategies/<slug>/` + `bun run verify`), and we will include it side-by-side.
