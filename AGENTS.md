# AGENTS.md

Instructions for AI coding agents working in `circuitorg/ai`.

## Repository Layout

- `skills/<skill-name>/SKILL.md` — Official [Agent Skills](https://agentskills.io) (single source of truth; do not duplicate across plugin directories).
- `examples/<example-name>/` — Reference deterministic TypeScript agents (`circuit:sdk` + `circuit.toml` + `bun.lock`).
- `server.json` — Official MCP Registry manifest (`io.github.circuitorg/circuit`).
- `smithery.yaml` — Smithery remote MCP manifest.
- `.mcp.json` — Shared remote MCP server definition (`https://api.circuit.org/mcp`).
- `.claude-plugin/` — Claude Code plugin and marketplace manifests.
- `.cursor-plugin/` — Cursor plugin manifest.
- `gemini-extension.json` — Gemini CLI extension manifest.
- `tests/` — Zero-dependency Node.js test suite (`node --test`).

## Rules & Invariants

1. **Keep versions and URLs synchronized.** `server.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.cursor-plugin/plugin.json`, and `gemini-extension.json` must share the same `version`, point to `https://api.circuit.org/mcp`, and reference `https://github.com/circuitorg/ai`.
2. **Never commit secrets or generated SDK declarations.** Leave `examples/*/circuit-sdk.d.ts` and `.circuit/` untracked; commit `bun.lock` for any example with a `package.json`.
3. **Keep `skills/*/SKILL.md` compliant with Agent Skills.** Every skill must define YAML frontmatter with `name` matching its directory name and a concise, accurate `description`.
4. **Match actual Circuit MCP & SDK behavior.** Never fabricate endpoints, scopes, fees, or unsupported venues. Verify against `docs.circuit.org` or `circuit check`.
5. **Squash-merge history.** Keep PRs focused with a clear, imperative PR title.

## Verification

Run these checks from the repository root before opening a PR:

```bash
# Run manifest, skill, and strategy visualizer tests (Node 22+, no install needed)
node --test tests/*.test.mjs

# Validate every reference example against the public Circuit CLI
for manifest in examples/*/circuit.toml; do
  circuit check --path "$(dirname "$manifest")" --locked --json
done
```
