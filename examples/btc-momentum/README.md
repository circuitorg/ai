# BTC Momentum

On its hourly schedule, this TypeScript agent compares the current BTC price with the opening price from 24 hours ago. It opens an isolated Hyperliquid long when BTC is above that price, holds an existing long while BTC stays above it, and closes at or below it.

For a new long, the agent uses 95% of the smaller of the starting amount and available USDC as isolated margin. With 100 USDC requested and 1,000 USDC available, that leaves 95 USDC for margin. At the default 2× leverage, the target position is worth 190 USDC before rounding.

## Check the example without signing in

From the repository root, install the Circuit CLI on Apple Silicon macOS or glibc Linux and validate the example.

```bash
curl -fsSL https://api.circuit.org/dev | bash
export PATH="$HOME/.local/bin:$PATH"
circuit check --path examples/btc-momentum --json
```

Look for `"valid":true` in the result. This checks the build without running the agent.

## Sign in for market data

Both the backtest and the local paper run need historical BTC prices. Sign in before running either command.

```bash
circuit auth login
```

## Backtest on recorded markets

Start with a simulated $1,000.

```bash
circuit backtest --path examples/btc-momentum --usd 1000 --grain 1h
```

## Run one paper trading decision locally

Keep `--simulated` to use a paper balance. Each invocation runs once, saves the local session, and exits.

```bash
circuit run --path examples/btc-momentum --simulated --amount 1000
```

The `Scheduled` message describes the agent’s hourly schedule. Run the command again to take another turn with the saved state. To discard that state and start fresh, use `circuit stop --path examples/btc-momentum`. For automatic hourly runs, use a [hosted paper session](https://docs.circuit.org/agent-users/running-agents).
