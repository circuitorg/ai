import * as fs from "node:fs";
import * as path from "node:path";
import { REPO_ROOT, sha256File } from "./stats";

const EXCLUDED_DIRS = new Set([".git", "node_modules", ".tmp"]);
const EXCLUDED_FILES = new Set(["MANIFEST.sha256"]);

export function collectManifestFiles(dir = REPO_ROOT, prefix = ""): string[] {
  const entries = fs
    .readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name));
  const files: string[] = [];
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue;
      const nextPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
      files.push(...collectManifestFiles(path.join(dir, entry.name), nextPrefix));
    } else if (entry.isFile()) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (EXCLUDED_FILES.has(rel) || EXCLUDED_FILES.has(entry.name)) continue;
      files.push(rel);
    }
  }
  return files.sort();
}

export function buildManifestContent(): string {
  const files = collectManifestFiles();
  return `${files.map((rel) => `${sha256File(rel)}  ${rel}`).join("\n")}\n`;
}

if (import.meta.main) {
  const content = buildManifestContent();
  fs.writeFileSync(path.join(REPO_ROOT, "MANIFEST.sha256"), content, "utf8");
  const count = content.trim().split("\n").length;
  console.log(`Wrote MANIFEST.sha256 (${count} files).`);
}
