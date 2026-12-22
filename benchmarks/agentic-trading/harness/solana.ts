// One way to read Solana for every adapter: public endpoints refuse bursts, so a read is paced,
// retried and moved to a second endpoint before it is allowed to fail. A failed read must never look
// like "no change". A keyed endpoint (SOLANA_RPC) is used alone when one is set.
import { secret } from "./secrets";

const DEFAULT_ENDPOINTS = ["https://api.mainnet-beta.solana.com", "https://solana-rpc.publicnode.com"];
let cachedKeyed: string | null | undefined;
const getKeyed = () => (cachedKeyed === undefined ? (cachedKeyed = secret("SOLANA_RPC")) : cachedKeyed);
const endpoints = () => {
  const keyed = getKeyed();
  return keyed ? [keyed] : DEFAULT_ENDPOINTS;
};
const queues = new Map<string, Promise<unknown>>();
const paced = <T>(endpoint: string, request: () => Promise<T>): Promise<T> => {
  const turn = (queues.get(endpoint) ?? Promise.resolve()).then(() => Bun.sleep(getKeyed() ? 20 : 250));
  queues.set(endpoint, turn.catch(() => undefined));
  return turn.then(request);
};
export async function rpc(method: string, params: unknown[]): Promise<unknown> {
  const list = endpoints();
  let last = "";
  for (let attempt = 0; attempt < 8; attempt++) {
    const endpoint = list[attempt % list.length] as string;
    try {
      const response = await paced(endpoint, () => fetch(endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(15_000) }));
      const body = (await response.json()) as { result?: unknown; error?: { message?: string } };
      if (body.result !== undefined && body.result !== null) return body.result;
      last = body.error?.message ?? `HTTP ${response.status}`;
    } catch (error) {
      last = String(error);
    }
    await Bun.sleep(400 * (attempt + 1));
  }
  throw new Error(`Solana ${method} could not be read: ${last}`);
}
