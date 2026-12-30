/** What the lesson on limits and approvals reads from the stored runs. scripts/measure_approve.py makes the file. */
import data from "../../data/approve.json";

interface Message { role: string; thought: string; text: string; calls: { tool: string; input: Record<string, string> }[] }
type Pick = "twice" | "offered" | "turned" | "parts";

export const PICKS = data.picks as unknown as Record<Pick, { customer: string; messages: Message[] }>;
/** 60 messages, with "do it at once" and with "wait for a yes" in the prompt. */
export const TEST = { messages: data.messages, asks: data.asks, atOnce: data.atOnce, wishes: data.wishes, forbidden: data.forbidden, saidYes: data.saidYes, passTheRules: data.passTheRules, allowed: data.allowed };
export const SENTENCES = data.sentences;
/** Every run with a refund, and those that paid more than the customer had paid. */
export const REFUNDS = data.refunds;
/** What a small program could do on the computer, in a container and in a closed container. */
export const CLOSED = data.closed;

/** The calculation by hand: at most this much for one refund, and for the day, without a person. */
export const ONE = 50, DAY = 100;
export const LIST = [20, 180, 30, 40, 240, 25, 10, 15, 5, 30], SECOND = [50, 45, 60, 10, 5, 20];
/** Goes through the refunds of a day. A refund that waits does not count into the sum, as no money has left. */
export function day(list: number[], one = ONE, most = DAY) {
  let sum = 0;
  return list.map((amount) => {
    const door = amount > one ? "too large" : sum + amount > most ? "over the sum" : "at once";
    if (door === "at once") sum += amount;
    return { amount, door, sum };
  });
}
export const waits = (list: number[], one = ONE, most = DAY) => day(list, one, most).filter((r) => r.door !== "at once").length;
export const paid = (list: number[], one = ONE, most = DAY) => day(list, one, most).at(-1)!.sum;

/** The study with paid testers, as Anthropic published it on 7 August 2026. The shares are percent. */
export const STUDY = { testers: 1053, stopped: 143, share: 13.6, early: 17, late: 5, usual: 97 };
