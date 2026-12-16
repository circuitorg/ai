// Run from the repository root with node --test tests/manifests.test.mjs
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const root = new URL("../", import.meta.url);
const readText = rel => readFileSync(new URL(rel, root), "utf8");
const readJson = rel => JSON.parse(readText(rel));
const fileExists = rel => existsSync(new URL(rel, root));

const REPO_URL = "https://github.com/circuitorg/ai";
const MCP_URL = "https://api.circuit.org/mcp";

test("all MCP and plugin manifests share the same version, repo URL, and MCP endpoint", () => {
  const server = readJson("server.json");
  const mcp = readJson(".mcp.json");
  const claudePlugin = readJson(".claude-plugin/plugin.json");
  const claudeMarketplace = readJson(".claude-plugin/marketplace.json");
  const cursorPlugin = readJson(".cursor-plugin/plugin.json");
  const geminiExt = readJson("gemini-extension.json");
  const smithery = readText("smithery.yaml");

  const version = server.version;
  assert.match(version, /^\d+\.\d+\.\d+$/);

  assert.equal(server.name, "io.github.circuitorg/circuit");
  assert.equal(server.repository.url, REPO_URL);
  assert.equal(server.remotes[0].url, MCP_URL);
  assert.ok(server.description.length <= 100, "MCP registry description must be <= 100 chars");

  assert.equal(mcp.mcpServers.circuit.type, "http");
  assert.equal(mcp.mcpServers.circuit.url, MCP_URL);

  assert.equal(claudePlugin.version, version);
  assert.equal(claudePlugin.repository, REPO_URL);
  assert.equal(claudePlugin.mcpServers, "./.mcp.json");
  assert.ok(fileExists(claudePlugin.icon), `missing Claude plugin icon: ${claudePlugin.icon}`);
  assert.ok(fileExists(claudePlugin.skills), `missing Claude plugin skills dir: ${claudePlugin.skills}`);

  assert.equal(claudeMarketplace.metadata.version, version);
  assert.equal(claudeMarketplace.plugins.length, 1);
  assert.equal(claudeMarketplace.plugins[0].name, claudePlugin.name);
  assert.equal(claudeMarketplace.plugins[0].version, version);
  assert.equal(claudeMarketplace.plugins[0].repository, REPO_URL);

  assert.equal(cursorPlugin.version, version);
  assert.equal(cursorPlugin.repository, REPO_URL);
  assert.equal(cursorPlugin.mcpServers, "./.mcp.json");
  assert.ok(fileExists(cursorPlugin.icon), `missing Cursor plugin icon: ${cursorPlugin.icon}`);
  assert.ok(fileExists(cursorPlugin.skills), `missing Cursor plugin skills dir: ${cursorPlugin.skills}`);

  assert.equal(geminiExt.name, "circuit");
  assert.equal(geminiExt.version, version);
  assert.equal(geminiExt.mcpServers.circuit.httpUrl, MCP_URL);
  assert.equal(geminiExt.mcpServers.circuit.oauth.enabled, true);

  assert.match(smithery, new RegExp(`url:\\s*${MCP_URL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
});

test("every skill directory has valid Agent Skills YAML frontmatter", () => {
  const skillsDir = new URL("skills/", root);
  const entries = readdirSync(skillsDir, { withFileTypes: true }).filter(d => d.isDirectory());
  assert.ok(entries.length >= 2, "expected at least two official skills");

  for (const entry of entries) {
    const skillPath = `skills/${entry.name}/SKILL.md`;
    assert.ok(fileExists(skillPath), `missing ${skillPath}`);
    const content = readText(skillPath);
    const match = content.match(/^---\n([\s\S]*?)\n---\n/);
    assert.ok(match, `${skillPath} must start with YAML frontmatter`);
    const frontmatter = match[1];
    const nameMatch = frontmatter.match(/^name:\s*(.+)$/m);
    const descMatch = frontmatter.match(/^description:\s*(.+)$/m);
    assert.ok(nameMatch, `${skillPath} frontmatter must include name`);
    assert.ok(descMatch, `${skillPath} frontmatter must include description`);
    assert.equal(nameMatch[1].trim(), entry.name, `${skillPath} name must match directory name`);
    assert.ok(descMatch[1].trim().length >= 20, `${skillPath} description is too short`);
  }
});

test("repository files do not contain stale circuitorg/circuit links", () => {
  for (const rel of ["README.md", "CONTRIBUTING.md", "server.json", "skills/circuit-strategy-visualizer/SKILL.md"]) {
    assert.doesNotMatch(
      readText(rel),
      /(?<!io\.github\.)circuitorg\/circuit\b/,
      `stale circuitorg/circuit link in ${rel}`,
    );
  }
});
