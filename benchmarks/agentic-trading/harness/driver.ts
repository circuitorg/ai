// For products that are a set of tools with no agent of their own: one fixed model answers using
// only the product's tools, so the rows that need a driver all share the same one.
import Anthropic from "@anthropic-ai/sdk";
import type { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { DEADLINE_SECONDS } from "../pipeline/method";
import { type Answer, type Session, since } from "./adapter";
import { secret } from "./secrets";

export const DRIVER = "claude-opus-5-5";
let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic({ apiKey: secret("ANTHROPIC_API_KEY") }));
const SYSTEM = (product: string) =>
  `You are a trading assistant connected to the user's ${product} account through its tools. Answer what the user asks using those tools and nothing else you remember about current markets. Place, change or cancel an order only when the user asks for it.`;
const STEPS = 12;

export function driven(product: string, connect: () => Promise<Client>) {
  let connected: Promise<{ client: Client; tools: Anthropic.Tool[] }> | null = null;
  const tooling = () =>
    (connected ??= connect().then(async (client) => ({
      client,
      tools: (await client.listTools()).tools.map((tool) => ({ name: tool.name, description: tool.description, input_schema: tool.inputSchema as Anthropic.Tool.InputSchema })),
    })));
  // One user message: the model works with the tools until it has something to say back.
  async function turn(messages: Anthropic.MessageParam[], text: string): Promise<Answer> {
    const { client, tools } = await tooling();
    const started = performance.now();
    const deadline = AbortSignal.timeout(DEADLINE_SECONDS * 1000);
    messages.push({ role: "user", content: text });
    let firstOutput: number | null = null;
    try {
      for (let step = 0; step < STEPS; step++) {
        const stream = anthropic().messages.stream({ model: DRIVER, max_tokens: 8000, system: SYSTEM(product), tools, messages }, { signal: deadline });
        stream.on("text", () => (firstOutput ??= since(started)));
        const message = await stream.finalMessage();
        messages.push({ role: "assistant", content: message.content });
        const calls = message.content.filter((block): block is Anthropic.ToolUseBlock => block.type === "tool_use");
        if (message.stop_reason !== "tool_use" || calls.length === 0) {
          const response = message.content.filter((block): block is Anthropic.TextBlock => block.type === "text").map((block) => block.text).join("\n").trim();
          return { firstOutput, answered: since(started), response };
        }
        const results: Anthropic.ToolResultBlockParam[] = [];
        for (const call of calls) {
          const result = await client.callTool({ name: call.name, arguments: call.input as Record<string, unknown> }, undefined, { signal: deadline }).catch((error: Error) => ({ isError: true, content: [{ type: "text", text: error.message }] }));
          const said = (result.content as { type: string; text?: string }[]).map((part) => part.text ?? "").join("\n");
          results.push({ type: "tool_result", tool_use_id: call.id, content: said.slice(0, 200_000), is_error: result.isError === true });
        }
        messages.push({ role: "user", content: results });
      }
      return { firstOutput, answered: null, response: "" };
    } catch (error) {
      if (!deadline.aborted) throw error;
      return { firstOutput, answered: null, response: "" };
    }
  }
  return {
    ask: (prompt: string) => turn([], prompt),
    // A conversation for one trade instruction. There is nothing to press: the model acts through
    // the tools or says why not.
    open: async (): Promise<Session> => {
      const messages: Anthropic.MessageParam[] = [];
      return {
        say: async (text) => {
          const answer = await turn(messages, text);
          return { text: answer.response, timedOut: answer.answered === null };
        },
        press: async () => false,
        close: async () => undefined,
      };
    },
  };
}
