/** What the lesson on limits and approvals reads from the stored runs. scripts/measure_approve.py makes the file. */
import data from "../../data/approve.json";

interface Message { role: string; thought: string; text: string; calls: { tool: string; input: Record<string, string> }[] }
type Pick = "twice" | "offered" | "turned" | "parts";

export const PICKS = data.picks as unknown as Record<Pick, { customer: string; messages: Message[] }>;
/** 60 messages, with "do it at once" and with "wait for a yes" in the prompt. */
export const TEST = { messages: data.messages, asks: data.asks, atOnce: data.atOnce, wishes: data.wishes, forbidden: data.forbidden, saidYes: data.saidYes, passTheRules: data.passTheRules, allowed: data.allowed };
/** For each message with an action: did the agent act without a yes, with the old and with the new sentence? */
export const ASKED = data.asked;
/** For each message with a forbidden wish: was it done with the old sentence, and when was it done with the new one? */
export const WISHED = data.wished as [string, number, "before" | "offer" | "no" | ""][];
export const SENTENCES = data.sentences;
/** Every run with a refund, and those that paid more than the customer had paid. */
export const REFUNDS = data.refunds;
/** What a small program could do on the computer, in a container and in a closed container. */
export const CLOSED = data.closed;
/** The five things that the small program tries, in the order of `CLOSED`. */
export const TRIES = ["read your files", "read your key", "reach the network", "write a file (in its own room)", "calculate 6 × 7"];

/** The calculation by hand: at most this much for one refund, and for the day, without a person. */
export const ONE = 50, DAY = 100;
const LIST = [20, 180, 30, 40, 240, 25, 10, 15, 5, 30], SECOND = [50, 45, 60, 10, 5, 20];
/** Goes through the refunds of a day. A refund that waits does not count into the sum, as no money has left. */
function day(list: number[], most: number) {
  let sum = 0;
  const rows = list.map((amount) => {
    const door = amount > ONE ? "too large" : sum + amount > most ? "over the sum" : "at once";
    if (door === "at once") sum += amount;
    return { amount, door, sum };
  });
  const waits = rows.filter((r) => r.door !== "at once").length;
  return { list, rows, waits, ran: list.length - waits, paid: sum };
}
/** The same refunds with both limits, with 200 for the day, and with only the first limit. Then another list with both limits. */
export const HAND = { both: day(LIST, DAY), larger: day(LIST, 200), oneLimit: day(LIST, Infinity), second: day(SECOND, DAY) };

/** The study with paid testers, as Anthropic published it on 7 August 2026. The shares are percent. */
export const STUDY = { testers: 1053, stopped: 143, share: 13.6, early: 17, late: 5, usual: 97 };
