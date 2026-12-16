# Contributing

This repository is the public home for Circuit's MCP manifests, AI agent plugins, official agent skills, reference examples, and public issue tracker.

Circuit's core trading engine, web application, and hardware enclave key service are closed-source and maintained privately by Selv Labs, Inc.

## How to Contribute

### Report a Bug or Request a Feature
Open an [issue](https://github.com/circuitorg/ai/issues/new) for:
- **MCP server** (`https://api.circuit.org/mcp`) behavior or client compatibility
- **In-app Builder** or **`circuit:sdk`** bugs and feature requests
- **New venue requests** or fee/execution questions
- **Agent skill** improvements (`skills/*/SKILL.md`)

### Pull Requests
Pull requests are welcome for:
- Improvements or fixes to `skills/*/SKILL.md`
- New or improved reference examples under `examples/`
- Documentation clarity in `README.md` or manifests (`server.json`, `smithery.yaml`, `.mcp.json`, `.claude-plugin/`, `.cursor-plugin/`, `gemini-extension.json`)

Keep changes focused, concrete, and aligned with Circuit's actual MCP and SDK behavior.

For a new example with a `package.json`, run `circuit check` from its directory to generate `bun.lock`. Commit the lockfile and leave the generated `circuit-sdk.d.ts` out of Git. Run `circuit check --locked --json` to reproduce the CI check.

For changes to the strategy visualizer or manifests, run `node --test tests/*.test.mjs` with Node.js 22 or later. No package installation is required.

## Security Issues

Do **not** open a public issue or PR for security vulnerabilities. Follow the private reporting process in [SECURITY.md](./SECURITY.md).

## Support

- Docs: [docs.circuit.org](https://docs.circuit.org)
- Support: [docs.circuit.org/support](https://docs.circuit.org/support)
- Announcements (Telegram): [t.me/circuitorg](https://t.me/circuitorg)
- Email: [support@selvlabs.com](mailto:support@selvlabs.com)
