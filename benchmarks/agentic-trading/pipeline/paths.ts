// Where the pipeline reads and writes. Held-out templates and runs live outside this repository so
// they cannot be committed or built into the site; only the pipeline knows the path.
export const ROOT = new URL("../", import.meta.url).pathname;
export const HELD_OUT_DIR = process.env.HELD_OUT_DIR?.trim() || new URL("../../agentic-trading-held-out/", import.meta.url).pathname;
