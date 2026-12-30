// Keys the owner supplies, read from the environment (Bun also loads .env) or from secrets.json beside
// the held-out patterns (never from this repository). .env.example in this repository lists every name
// the harness reads.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { HELD_OUT_DIR } from "../pipeline/paths";

const file = path.join(HELD_OUT_DIR, "secrets.json");
const nonempty = (value: string | undefined): string | null => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};
export const secret = (name: string): string | null =>
  nonempty(process.env[name]) ?? (existsSync(file) ? nonempty((JSON.parse(readFileSync(file, "utf8")) as Record<string, string>)[name]) : null);
