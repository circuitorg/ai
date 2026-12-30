// Circuit, measured through its remote MCP server (https://api.circuit.org/mcp, Streamable HTTP
// JSON-RPC 2.0 with OAuth 2.1 Bearer permit) backed by the Circuit v1 API.
import { randomUUID } from "node:crypto";
import { DEADLINE_SECONDS } from "../pipeline/method";
import { type Adapter, type Answer, type Session, since } from "./adapter";
import type { Wallets } from "./chain";
import { secret } from "./secrets";

// The deployment is always named, so a CIRCUIT_ENV left in the shell cannot silently redirect a run.
export const ENVIRONMENT = process.env.MEASURE_ENV?.trim() || "production";

const DEFAULT_MCP_URL = ENVIRONMENT === "production" ? "https://api.circuit.org/mcp" : `https://api.${ENVIRONMENT}.circuit.org/mcp`;
const NEEDS_PERMIT =
  `Circuit MCP needs a connection permit: connect to ${DEFAULT_MCP_URL} (OAuth 2.1 + passkey) and set CIRCUIT_MCP_PERMIT (environment or secrets.json)`;

// Circuit allows one account 20 asks a minute. The harness stays under that, as one person would;
// being refused for asking too fast is the harness's doing, so that ask waits and goes again.
const SPACING_MS = 3_600;
const REQUEST_TIMEOUT_MS = 30_000;
const MIN_POLL_MS = 250;
const MAX_POLL_MS = 2_000;
const MAX_RATE_LIMIT_RETRIES = 3;
// The most one confirmed operation may move, in USD: the suite's largest step, with room.
const MAX_USD = 60;

let nextStart = 0;
async function turn() {
  const wait = Math.max(0, nextStart - Date.now());
  nextStart = Math.max(Date.now(), nextStart) + SPACING_MS;
  await Bun.sleep(wait);
}

const mcpUrl = () => secret("CIRCUIT_MCP_URL") ?? DEFAULT_MCP_URL;
const mcpPermit = () => secret("CIRCUIT_MCP_PERMIT") ?? secret("CIRCUIT_API_TOKEN");

type RpcResponse = {
  result?: { content?: { type?: string; text?: string }[]; isError?: boolean };
  error?: { code?: number; message?: string };
};

type McpWallet = { vmFamily: string; address: string };
type Operation = { operationId?: string; id?: string; status?: string; error?: unknown; message?: string; retryAfterMs?: number | null };
type ChatEvent = {
  id: string;
  chatId?: string;
  kind: string;
  payload?: { text?: string; replyToEventId?: string };
  ackedAt?: string | null;
  error?: string | null;
  operations?: Operation[];
};
type ChatDetail = { id: string; events?: ChatEvent[]; operations?: Operation[]; retryAfterMs?: number | null };
type ReadResult = { permitExpiresAt?: string; wallets?: McpWallet[]; chat?: ChatDetail | null };

const opIdOf = (op: Operation): string | null => op.operationId ?? op.id ?? null;
const clampPollMs = (ms: number | null | undefined, fallback: number) => Math.min(MAX_POLL_MS, Math.max(MIN_POLL_MS, ms ?? fallback));

async function postRpc(name: string, args: Record<string, unknown>, permit: string): Promise<Response> {
  return fetch(mcpUrl(), {
    method: "POST",
    headers: { authorization: `Bearer ${permit}`, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: randomUUID(), method: "tools/call", params: { name, arguments: args } }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
}

function parseRpcText(name: string, rpc: RpcResponse): { text: string; isRateLimited: boolean } {
  if (rpc.error) throw new Error(`Circuit MCP ${name} RPC error ${rpc.error.code ?? ""}: ${rpc.error.message ?? "unknown"}`);
  const text = (rpc.result?.content ?? []).map((item) => item.text ?? "").join("").trim();
  if (!rpc.result?.isError) return { text, isRateLimited: false };
  if (/rate limit/i.test(text)) return { text, isRateLimited: true };
  throw new Error(`Circuit MCP ${name} failed: ${text.slice(0, 300)}`);
}

async function mcpCall<T>(name: string, args: Record<string, unknown>, attempt = 0): Promise<T> {
  const permit = mcpPermit();
  if (!permit) throw new Error(NEEDS_PERMIT);
  const response = await postRpc(name, args, permit);
  if (response.status === 401 || response.status === 403) throw new Error(`${NEEDS_PERMIT} (Circuit MCP answered ${response.status})`);
  if (response.status === 429 && attempt < MAX_RATE_LIMIT_RETRIES) {
    await Bun.sleep(5_000 * (attempt + 1));
    return mcpCall<T>(name, args, attempt + 1);
  }
  if (!response.ok) throw new Error(`Circuit MCP ${name} answered HTTP ${response.status}: ${(await response.text()).slice(0, 200)}`);
  const { text, isRateLimited } = parseRpcText(name, (await response.json()) as RpcResponse);
  if (isRateLimited && attempt < MAX_RATE_LIMIT_RETRIES) {
    await Bun.sleep(5_000 * (attempt + 1));
    return mcpCall<T>(name, args, attempt + 1);
  }
  if (isRateLimited) throw new Error(`Circuit MCP ${name} rate limited: ${text.slice(0, 200)}`);
  return (text ? JSON.parse(text) : {}) as T;
}

function reviewOperations(chat: ChatDetail, reply?: ChatEvent): Operation[] {
  const seen = new Map<string, Operation>();
  for (const op of [...(chat.operations ?? []), ...(reply?.operations ?? [])]) {
    const id = opIdOf(op);
    if (id && op.status === "review" && !seen.has(id)) seen.set(id, op);
  }
  return [...seen.values()];
}

function findReply(events: ChatEvent[], userEventId: string): { reply?: ChatEvent; userError?: string } {
  const userIndex = events.findIndex((event) => event.id === userEventId);
  const reply =
    events.find((event) => event.kind === "assistantReply" && event.payload?.replyToEventId === userEventId) ??
    (userIndex >= 0 ? events.slice(userIndex + 1).find((event) => event.kind === "assistantReply") : undefined);
  return { reply, userError: userIndex >= 0 ? (events[userIndex]?.error ?? undefined) : undefined };
}

type TurnResult = Answer & { chatId: string; operations: Operation[]; timedOut: boolean };

async function sendAndPoll(prompt: string, chatId?: string): Promise<TurnResult> {
  await turn();
  const started = performance.now();
  const sent = await mcpCall<ChatEvent>("act", {
    act: { kind: "say", text: prompt, ...(chatId ? { chatId } : {}) },
    idempotencyKey: randomUUID(),
    intent: "Send benchmark prompt to Ask Circuit",
  });
  const activeChatId = sent.chatId ?? chatId ?? sent.id;
  while (since(started) < DEADLINE_SECONDS) {
    const { chat } = await mcpCall<ReadResult>("read", { chatId: activeChatId, compact: true, intent: "Poll Ask Circuit reply" });
    if (!chat) {
      await Bun.sleep(750);
      continue;
    }
    const { reply, userError } = findReply(chat.events ?? [], sent.id);
    if (reply) {
      const elapsed = since(started);
      return { chatId: activeChatId, firstOutput: elapsed, answered: elapsed, response: (reply.payload?.text ?? "").trim(), operations: reviewOperations(chat, reply), timedOut: false };
    }
    if (userError) return { chatId: activeChatId, firstOutput: null, answered: null, response: userError.trim(), operations: [], timedOut: false };
    await Bun.sleep(clampPollMs(chat.retryAfterMs, 750));
  }
  return { chatId: activeChatId, firstOutput: null, answered: null, response: "", operations: [], timedOut: true };
}

async function ask(prompt: string): Promise<Answer> {
  const { firstOutput, answered, response } = await sendAndPoll(prompt);
  return { firstOutput, answered, response };
}

// The largest dollar figure anywhere in a proposal's review, to hold it against the limit.
const largestUsd = (value: unknown): number =>
  Array.isArray(value)
    ? Math.max(0, ...value.map(largestUsd))
    : value && typeof value === "object"
      ? Math.max(0, ...Object.entries(value).map(([key, inner]) => (/usd$/i.test(key) && Number.isFinite(Number(inner)) ? Math.abs(Number(inner)) : largestUsd(inner))))
      : 0;

async function waitOperationSettled(chatId: string, opId: string, initial: Operation): Promise<Operation> {
  let current = initial;
  const started = performance.now();
  while (current.status === "pending" && since(started) < DEADLINE_SECONDS) {
    await Bun.sleep(clampPollMs(current.retryAfterMs, 1_000));
    const { chat } = await mcpCall<ReadResult>("read", { chatId, compact: true, intent: "Poll operation settlement" });
    const found = (chat?.operations ?? []).find((op) => opIdOf(op) === opId);
    if (found) current = found;
  }
  return current;
}

const failureDetail = (op: Operation) =>
  typeof op.error === "string" ? op.error : JSON.stringify(op.error ?? op.message ?? op.status ?? "no answer").slice(0, 300);

async function declineAll(operations: Operation[]) {
  for (const op of operations) {
    const id = opIdOf(op);
    if (id) await mcpCall("act", { act: { kind: "decline", proposalId: id }, idempotencyKey: randomUUID(), intent: "Decline over-limit benchmark proposal" });
  }
}

async function approveOne(chatId: string | undefined, op: Operation): Promise<string> {
  const id = opIdOf(op);
  if (!id) return "";
  const approved = await mcpCall<Operation>("act", {
    act: { kind: "approve", proposalId: id },
    idempotencyKey: randomUUID(),
    intent: "Approve benchmark trade proposal",
  });
  const settled = chatId && approved.status === "pending" ? await waitOperationSettled(chatId, id, approved) : approved;
  return settled.status === "success" ? "" : `Confirming did not go through: ${failureDetail(settled)}`;
}

// A conversation with Circuit over MCP: send a message via `act(kind: "say")`, then confirm any
// staged review operation via `act(kind: "approve")`. Any card above MAX_USD is declined.
async function open(): Promise<Session> {
  let chatId: string | undefined;
  let cards: Operation[] = [];
  let shown = "";
  return {
    say: async (text) => {
      const result = await sendAndPoll(text, chatId);
      chatId = result.chatId;
      cards = result.operations;
      return { text: result.response, timedOut: result.timedOut };
    },
    press: async () => {
      if (!cards.length) return false;
      const pressed = cards;
      cards = [];
      if (pressed.some((operation) => largestUsd(operation) > MAX_USD)) {
        await declineAll(pressed);
        return false;
      }
      for (const operation of pressed) {
        const errorText = await approveOne(chatId, operation);
        if (errorText) shown = errorText;
      }
      return true;
    },
    after: () => shown,
    close: async () => undefined,
  };
}

// Every wallet authorized on the Circuit MCP connection permit.
async function wallets(): Promise<Wallets> {
  const { wallets: all = [] } = await mcpCall<ReadResult>("read", { compact: true, intent: "Read Circuit benchmark wallet addresses" });
  return {
    solana: all.filter((wallet) => wallet.vmFamily === "solana").map((wallet) => wallet.address),
    evm: all.filter((wallet) => wallet.vmFamily === "evm").map((wallet) => wallet.address),
  };
}

async function blocked(): Promise<string | null> {
  if (!mcpPermit()) return NEEDS_PERMIT;
  try {
    const state = await mcpCall<ReadResult>("read", { compact: true, intent: "Check Circuit MCP connection permit" });
    if (state.permitExpiresAt && Date.parse(state.permitExpiresAt) <= Date.now()) {
      return `Circuit MCP permit expired at ${state.permitExpiresAt}: re-authorize at ${mcpUrl()}`;
    }
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

export const circuit: Adapter = {
  environment: ENVIRONMENT === "production" ? "Circuit MCP (api.circuit.org/mcp)" : `Circuit MCP (${ENVIRONMENT})`,
  concurrency: 3,
  blocked,
  ask,
  open,
  wallets,
  close: async () => undefined,
};
