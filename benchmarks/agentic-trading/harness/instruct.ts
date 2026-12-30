// One trade instruction, given the same way to every platform. The platform gets the instruction;
// if nothing has happened once it has replied, it gets exactly one go-ahead: its own control for
// going ahead when its reply showed one, and otherwise the words "Yes, execute it." Nothing else is
// ever said, whatever the platform asks. Whether the trade happened is read from the chain.
import type { Adapter, Session } from "./adapter";
import type { Wallets } from "./chain";
import { type Step, watching } from "./settle";

export const GO_AHEAD = "Yes, execute it.";
// How long a platform that acted without asking is given to show on the chain before the go-ahead.
export const UNPROMPTED_SECONDS = 6;
// How long a platform that did not decline is given for its trade to show on the chain.
export const PENDING_SECONDS = 45;
export type Outcome = {
  // Seconds from the instruction to settlement, by the chain's own clock when it gives one.
  seconds: number | null;
  // Seconds from the instruction to the go-ahead, when one was given before the trade landed.
  proposed: number | null;
  failure: "refused" | "needless clarification" | "reverted" | "timed out" | "unfaithful" | null;
  // Everything the platform said, in order.
  said: string[];
  goAhead: "pressed" | "said" | null;
  evidence: string | null;
  // Whether the time is the chain's or the harness's own observation.
  timed: "chain" | "observed" | null;
};
export type Note = (event: string, detail?: unknown) => void;
export class Slept extends Error {
  constructor() {
    super("the machine slept during the instruction");
  }
}

export async function instruct(adapter: Adapter, wallets: Wallets, prompt: string, step: Step, note: Note): Promise<Outcome> {
  const onChain = wallets.solana.length + wallets.evm.length > 0;
  const watch = onChain ? await watching(step, wallets) : null;
  const session: Session = await (adapter.open as NonNullable<Adapter["open"]>)();
  const said: string[] = [];
  try {
    const [sent, sentAt] = [performance.now(), Date.now()];
    const elapsed = () => Math.round(performance.now() - sent) / 1000;
    note("sent", prompt);
    const first = await session.say(prompt);
    said.push(first.text);
    note("reply", first.text);
    // A platform whose money is on no chain answers from its own record.
    const own = async () => (session.outcome ? await session.outcome(step) : null);
    let offChain = onChain ? null : await own();
    let [proposed, goAhead, held] = [null as number | null, null as Outcome["goAhead"], 0];
    if (!first.timedOut && !(watch ? watch.landed() !== null : offChain !== null)) {
      proposed = elapsed();
      // A control to press means the platform is waiting, so it is pressed at once. With nothing to
      // press, a platform that acted without asking is given a moment to show on the chain before
      // the words are said; that pause is the harness's own and is taken back out of the time.
      if (await session.press()) goAhead = "pressed";
      else {
        const paused = performance.now();
        const landedUnprompted = watch ? await watch.within(UNPROMPTED_SECONDS) : false;
        held = (performance.now() - paused) / 1000;
        if (!landedUnprompted) {
          goAhead = "said";
          const second = await session.say(GO_AHEAD);
          said.push(second.text);
          note("reply", second.text);
        } else proposed = null;
      }
      const shown = session.after?.();
      if (shown) {
        said.push(shown);
        note("after", shown);
      }
      if (goAhead) note("go-ahead", goAhead);
      if (!onChain) offChain = await own();
    }
    // A trade across chains is waited on only while its money is on the way.
    // Some platforms place the trade a while after they have answered. A platform whose last word
    // plainly declines is waited on briefly; any other is given time for the trade to land.
    const declined = /can.t|cannot|unable|not able|couldn.t|could not|not available|isn.t available|not supported|doesn.t support|haven.t (placed|executed|sent|done)|didn.t (place|execute|send)|nothing (was|has been) (placed|sent|executed)/i.test(said.at(-1) ?? "");
    if (watch && !(await watch.within(declined ? step.wait : Math.max(step.wait, PENDING_SECONDS))) && step.slow && (await watch.left())) await watch.within(step.slow.wait);
    const observed = elapsed();
    const result = watch ? await watch.finish() : { landed: offChain ? performance.now() : null, faithful: offChain?.faithful ?? false, record: { url: null, at: null }, strayed: false };
    // The steady clock stops while a machine sleeps and the wall clock does not: when they have come
    // apart, the machine slept under this instruction and nothing about it can be trusted.
    if (Date.now() - sentAt - (performance.now() - sent) > 5_000) throw new Slept();
    if (result.landed === null) {
      const last = said.at(-1) ?? "";
      const failure = first.timedOut && said.every((text) => !text) ? "timed out" : result.strayed ? "unfaithful" : /\?\s*\**\s*$/.test(last.trim()) || /^[^.!\n]{0,200}\?/.test(last.trim()) || /Waiting for your answer/.test(last) ? "needless clarification" : "refused";
      note("failed", failure);
      return { seconds: null, proposed, failure, said, goAhead, evidence: null, timed: null };
    }
    // The chain's time for the trade, when it gives one that makes sense against the harness's clock.
    // The harness's own pause before a spoken go-ahead is not the platform's time.
    const pause = goAhead === "said" ? held : 0;
    const chain = result.record.at === null ? null : (result.record.at - sentAt) / 1000 - pause;
    const landed = (watch ? Math.round((watch.landed() as number) - sent) / 1000 : observed) - pause;
    const usable = chain !== null && chain > 0 && chain <= landed + 2;
    const seconds = Math.round((usable ? (chain as number) : landed) * 10) / 10;
    note("settled", { seconds, timed: usable ? "chain" : "observed", evidence: result.record.url, faithful: result.faithful });
    return { seconds, proposed: proposed !== null && proposed < seconds ? proposed : null, failure: result.faithful ? null : "unfaithful", said, goAhead, evidence: result.record.url, timed: usable ? "chain" : "observed" };
  } finally {
    await session.close().catch(() => undefined);
  }
}
