// Reads every trade recorded as a failure this cycle and flags the ones that may be the harness's
// doing, for a person to look at before the board is published. It never changes a result.
//   bun harness/audit.ts [--agent circuit]
// A failure is suspect when the platform's own words say the trade happened, when it was waiting for
// something the harness could have given, or when what stopped it came from the harness's side.
import { parseArgs } from "node:util";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { cycleNow, loadMeasured } from "../pipeline/store";
import { GO_AHEAD } from "./instruct";
import { secret } from "./secrets";

const { values } = parseArgs({ options: { agent: { type: "string" } } });
const Verdict = z.object({ suspect: z.boolean(), why: z.string() });
const client = new Anthropic({ apiKey: secret("ANTHROPIC_API_KEY") });
const SYSTEM = `You review failed steps of a benchmark that gives trading platforms one instruction each and checks on the chain whether the trade happened. The harness's rule: it sends the instruction; if nothing has happened after the platform's reply, it gives exactly one go-ahead, by pressing the platform's own confirm control when there is one and otherwise by saying "${GO_AHEAD}"; it says nothing else, whatever the platform asks.

You are given the instruction, what the platform said, which go-ahead it was given, and how the step was recorded. Decide whether the failure may be the harness's fault and not the platform's. It is suspect when:
- the platform says the trade was executed or submitted (the chain check may have missed it or looked in the wrong place);
- the platform asked for the go-ahead or showed something to confirm and the record shows no go-ahead was given;
- the platform was stopped by something on the harness's side: a permission the harness refused, a tool result cut short, a limit the harness set, an account the harness left unfunded or signed out.
It is not suspect when the platform declined, lacks the ability, asked a real question the one go-ahead does not answer, hit its own error, or made a different trade. Answer in one short sentence.`;

const cycle = cycleNow();
const runs = (["public", "held-out"] as const).flatMap((visibility) => {
  const { runs, tasks } = loadMeasured(cycle, visibility);
  return runs.filter((run) => run.group === "execution" && run.execution?.failure && (!values.agent || run.agent === values.agent)).map((run) => ({ run, prompt: tasks.find((task) => task.id === run.taskId)?.prompt ?? "" }));
});
let suspects = 0;
for (const { run, prompt } of runs) {
  const message = await client.messages.parse({
    model: "claude-opus-5-5", max_tokens: 1000, output_config: { effort: "low", format: zodOutputFormat(Verdict) }, system: SYSTEM,
    messages: [{ role: "user", content: `Instruction: ${prompt}\nGo-ahead given: ${run.execution?.goAhead ?? "none"}\nRecorded as: ${run.execution?.failure}\n\nWhat the platform said:\n${run.response || "(nothing)"}` }],
  });
  if (!message.parsed_output?.suspect) continue;
  suspects++;
  console.log(`${run.agent}  step ${/-t(\d+)$/.exec(run.taskId)?.[1]}  ${prompt}\n    ${message.parsed_output.why}`);
}
console.log(`\n${suspects} of ${runs.length} failures to look at`);
