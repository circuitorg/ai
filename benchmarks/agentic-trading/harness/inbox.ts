// A disposable inbox for the test accounts, for products that sign users in by emailed code. The
// address and its password live beside the held-out patterns, so the same accounts are reused.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { HELD_OUT_DIR } from "../pipeline/paths";

const API = "https://api.mail.tm";
const file = path.join(HELD_OUT_DIR, "inbox.json");
const json = async (response: Response) => {
  if (!response.ok) throw new Error(`inbox: ${response.status} ${await response.text()}`);
  return response.json();
};
const post = (route: string, body: unknown) => fetch(`${API}${route}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(json);

async function credentials(): Promise<{ address: string; password: string }> {
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const domains = (await json(await fetch(`${API}/domains`))) as { "hydra:member": { domain: string }[] };
  const made = { address: `eval-${crypto.randomUUID().slice(0, 10)}@${domains["hydra:member"][0]?.domain}`, password: crypto.randomUUID() };
  await post("/accounts", made);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(made), { mode: 0o600 });
  return made;
}
export const address = async () => (await credentials()).address;

// The numeric code in the first message that arrives after `since`, waiting up to a minute for it.
export async function code(since: number): Promise<string> {
  const { token } = (await post("/token", await credentials())) as { token: string };
  const headers = { authorization: `Bearer ${token}` };
  for (let attempt = 0; attempt < 30; attempt++) {
    const list = (await json(await fetch(`${API}/messages`, { headers }))) as { "hydra:member": { id: string; createdAt: string }[] };
    const fresh = list["hydra:member"].find((message) => Date.parse(message.createdAt) >= since - 5_000);
    if (fresh) {
      const message = (await json(await fetch(`${API}/messages/${fresh.id}`, { headers }))) as { subject: string; text: string };
      const digits = /\b(\d{6})\b/.exec(`${message.subject} ${message.text}`)?.[1];
      if (digits) return digits;
    }
    await Bun.sleep(2_000);
  }
  throw new Error("inbox: no code arrived within a minute");
}
