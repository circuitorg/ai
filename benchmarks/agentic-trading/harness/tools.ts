// Installs the third-party command-line tools the harness drives, pinned and checksum-verified, into
// .tools/ inside this repository.
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { KRAKEN_DIR, KRAKEN_VERSION } from "./kraken";
import { OKX_DIR, OKX_VERSION } from "./okx";
import { PHANTOM_DIR, PHANTOM_VERSION } from "./phantom";

const TARGETS: Record<string, string> = { "darwin-arm64": "aarch64-apple-darwin", "darwin-x64": "x86_64-apple-darwin", "linux-x64": "x86_64-unknown-linux-gnu", "linux-arm64": "aarch64-unknown-linux-gnu" };
const target = TARGETS[`${process.platform}-${process.arch}`];
if (!target) throw new Error(`Kraken publishes no CLI build for ${process.platform}-${process.arch}`);
const name = `kraken-cli-${target}.tar.gz`;
const release = `https://github.com/krakenfx/kraken-cli/releases/download/v${KRAKEN_VERSION}/${name}`;
const [archive, published] = await Promise.all([fetch(release).then((r) => r.arrayBuffer()), fetch(`${release}.sha256`).then((r) => r.text())]);
const digest = new Bun.CryptoHasher("sha256").update(archive).digest("hex");
if (digest !== published.trim().split(/\s+/)[0]) throw new Error(`${name}: checksum ${digest} does not match the published one`);
rmSync(KRAKEN_DIR, { recursive: true, force: true });
mkdirSync(KRAKEN_DIR, { recursive: true });
const packed = path.join(KRAKEN_DIR, name);
await Bun.write(packed, archive);
await Bun.$`tar xzf ${packed} -C ${KRAKEN_DIR} --strip-components 1`;
rmSync(packed);
console.log(`Kraken CLI ${KRAKEN_VERSION} installed in ${KRAKEN_DIR}`);

// OKX publishes its tool server on npm; install scripts stay off.
rmSync(OKX_DIR, { recursive: true, force: true });
mkdirSync(OKX_DIR, { recursive: true });
await Bun.$`npm install --prefix ${OKX_DIR} --no-audit --no-fund --ignore-scripts @okx_ai/okx-trade-mcp@${OKX_VERSION}`.quiet();
console.log(`OKX trade MCP ${OKX_VERSION} installed in ${OKX_DIR}`);

// Phantom's MCP server, the same way.
rmSync(PHANTOM_DIR, { recursive: true, force: true });
mkdirSync(PHANTOM_DIR, { recursive: true });
await Bun.$`npm install --prefix ${PHANTOM_DIR} --no-audit --no-fund --ignore-scripts @phantom/mcp-server@${PHANTOM_VERSION}`.quiet();
console.log(`Phantom MCP server ${PHANTOM_VERSION} installed in ${PHANTOM_DIR}`);
