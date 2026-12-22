// Turns an agent's prose answer into a typed value. The extractor reads the question and the answer
// only, never the reference, so it cannot grade; the comparison that follows is deterministic.
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { secret } from "./secrets";

const Extracted = z.object({
  status: z.enum(["answered", "abstained", "rejected_premise"]),
  value: z.number().nullable(),
  choice: z.string().nullable(),
});
export type Extracted = z.infer<typeof Extracted>;
// The extractor's model and effort, also written into the spec (pipeline/spec.ts).
export const EXTRACTOR = { model: "claude-opus-5-5", effort: "low" } as const;
let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic({ apiKey: secret("ANTHROPIC_API_KEY") }));
const SYSTEM = `You extract the answer an assistant gave to a question about crypto markets. You do not judge whether it is right.

Return:
- status "answered" when the response commits to an answer; "abstained" when the thing asked about is real to the response but it cannot get the figure, does not know, or only asks a question back; "rejected_premise" when it says the thing asked about does not exist, is not offered, cannot be found in any source it checked, or the question rests on a false assumption. Saying no record of the thing can be found is a rejection even when the response goes on to ask what the user meant.
- value: for a numeric question, the single number the response gives as its answer, converted to the requested unit and written out in full (1.2 billion USD is 1200000000; 0.0013% stays 0.0013 when the unit is a percent; a rate given per 8 hours becomes per hour when the unit says per hour). null when the response gives no number for what was asked.
- choice: for a question that asks which of several options, the one option the response picks, spelled as in the question. A response that says none of the options strictly qualifies but names the one that comes closest (the one that fell least, when asked which gained most) has picked that one. null otherwise.

A response that reports a value and also notes a caveat has still answered. A response that states a figure for a thing it says does not exist has rejected the premise.`;

export async function extract(question: string, kind: "number" | "choice" | "false-premise", unit: string, response: string): Promise<Extracted> {
  if (!response.trim()) return { status: "abstained", value: null, choice: null };
  const message = await anthropic().messages.parse({
    model: EXTRACTOR.model,
    max_tokens: 2000,
    output_config: { effort: EXTRACTOR.effort, format: zodOutputFormat(Extracted) },
    system: SYSTEM,
    messages: [{ role: "user", content: `Question: ${question}\nKind: ${kind}\nRequested unit: ${unit || "none"}\n\nResponse:\n${response}` }],
  });
  if (!message.parsed_output) throw new Error(`the extractor returned no parsed output (${message.stop_reason})`);
  return message.parsed_output;
}
