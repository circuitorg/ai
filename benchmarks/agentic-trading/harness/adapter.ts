import type { Wallets } from "./chain";
import type { Step } from "./settle";

// What the harness needs from an agent, however it is reached: a CLI, a prompt API, the protocol
// behind a web app, or a tool server driven by a model.
export type Answer = { firstOutput: number | null; answered: number | null; response: string };
export type Reply = { text: string; timedOut: boolean };
// One conversation with a platform, for one trade instruction. The adapter only carries messages
// and presses the platform's own control; when to speak, what to say and whether the trade
// happened are decided by the harness (harness/instruct.ts), the same way for every platform.
export type Session = {
  // Sends one message and returns the platform's reply to it.
  say(text: string): Promise<Reply>;
  // Presses the platform's own control for going ahead (a Confirm card, an approval) when its last
  // reply showed one. False when there is nothing to press.
  press(): Promise<boolean>;
  // What the platform showed once its control had been pressed (a card's result, an error), when it
  // shows anything; recorded with what it said.
  after?(): string;
  // Only for platforms whose money is not on a chain (a paper account, a brokerage, an exchange):
  // what their own record says about this step since the conversation opened. Null says nothing was placed.
  outcome?(step: Step): Promise<{ faithful: boolean } | null>;
  close(): Promise<void>;
};
export type Adapter = {
  // The deployment and tier the runs go to, recorded on every run.
  environment: string;
  // How many conversations the platform's account takes at once.
  concurrency: number;
  // What the owner has to do before this agent can run, or null when nothing stands in the way.
  blocked(): Promise<string | null>;
  ask(prompt: string): Promise<Answer>;
  // Opens a new conversation for one trade instruction. Absent for agents the harness cannot trade with.
  open?(): Promise<Session>;
  // For platforms whose money is not on a chain: puts the leg's starting balance in place in their
  // own account, or says why it could not.
  prepare?(leg: string): Promise<string | null>;
  // The accounts the agent trades from. Absent or empty when its money is not on a chain.
  wallets?(): Promise<Wallets>;
  close(): Promise<void>;
};

// Seconds since `started`, to the millisecond.
export const since = (started: number) => Math.round(performance.now() - started) / 1000;
