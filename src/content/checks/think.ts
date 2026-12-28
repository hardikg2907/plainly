import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "think-1", ask: "Deskly sorts tickets into four groups, from one line each, and is right on 97 of 100. A teammate switches thinking on for all tickets. What do you say?", ok: 0, options: [
      o("Test it on these tickets before you pay for it", "Thinking costs tokens and time on each ticket. Whether it adds right answers here is a question for your own test."),
      o("Keep it on, as thinking gives better answers", "It helps where a cheaper way often fails. At 97 of 100 there is little to gain, and you still pay."),
      o("Keep it on, as the answers stay just as short", "The visible answer stays short, but the thinking is output too, and you pay for it."),
    ] },
    { id: "think-2", ask: "A model gets a limit of 2,000 tokens. It thinks for 1,500, and its answer needs 700. What arrives?", ok: 1, options: [
      o("The whole answer, as thinking does not count", "Thinking counts toward the limit, together with the answer."),
      o("A cut answer of about 500 tokens", "The thinking takes 1,500 of the 2,000, so only about 500 are left for the answer."),
      o("An empty reply, as the sum is over 2,000", "The answer begins after the thinking, and runs until the limit. An empty reply happens when the thinking alone fills it."),
    ] },
    { id: "think-3", ask: "A reply of a reasoning model shows 30 tokens of text, but its usage says 2,030 output tokens. What are the other tokens?", ok: 2, options: [
      o("The system prompt, counted a second time", "The system prompt is input. The usage counts it apart from the output."),
      o("Extra tokens that the provider adds as a fee", "A provider counts what the model wrote. The model wrote more than you see."),
      o("Thinking, which you pay for as output", "The model wrote its steps before the answer. You may see a summary or nothing, and you pay for all of it."),
    ] },
    { id: "think-4", ask: "Your prompt asks for the shipping cost first, and then for the steps that led to it. The costs are often wrong. What do you change?", ok: 1, options: [
      o("Ask for a longer explanation at the end", "Words after the answer can’t change it. The answer was picked before them."),
      o("Put the steps before the answer", "Later tokens read the earlier ones. Written first, the results are there when the model picks the cost."),
      o("Ask it to say how sure it is, after the steps", "The answer is written by then. How sure the model says it is changes nothing in it."),
    ] },
    { id: "think-5", ask: "A nightly job asks a reasoning model to summarise each ticket. Some rows of the report are blank, and no call raised an error. What do you check first?", ok: 2, options: [
      o("The status code of each of those calls", "A reply that hits the limit comes with status 200. The call itself worked."),
      o("Whether those tickets had any text", "That can happen. But a reasoning model can fill its limit while it thinks, and the reply says so."),
      o("The stop reason of each of those calls", "It says if the limit ended the reply. Then the thinking filled it, and no summary was written."),
    ] },
    { id: "think-6", ask: "Your team gets a new job: read a delivery note and say which items are missing. A teammate wants a reasoning model at high effort from the start. What do you do first?", ok: 0, options: [
      o("Try a cheaper way, and see where it fails", "Then you know if there is anything to gain, and on which notes. More thinking is worth its price only there."),
      o("Use high effort, so that no note is wrong", "Thinking can still be wrong, and you would not know whether you pay for nothing."),
      o("Pick the model with the best public score", "A public score comes from other questions. It says little about your delivery notes."),
    ] },
    { id: "think-7", ask: "A reasoning model shows a summary of its thoughts, which says that it used the March help page. The answer is right. Can you log the summary as proof?", ok: 2, options: [
      o("Yes, as the summary is the model’s own record", "The thoughts can leave out what changed an answer, and a summary is shorter still."),
      o("Yes, as long as the answer is right", "A right answer does not show that the thoughts tell how it was found."),
      o("No, record the sources in your own code", "Your code knows which pages it sent. That is a fact, and the summary is only what the model says."),
    ] },
    { id: "think-8", ask: "A prompt for a reasoning model lists 14 exact steps to follow. Its answers are worse than you hoped. What do you try?", ok: 0, options: [
      o("Give the goal and what not to do, and test", "A model that plans by itself often does better with a clear goal than with a fixed list. A test on your cases decides."),
      o("Add more steps, so that nothing is missed", "More steps make the list longer, and leave the model’s own plan even less room."),
      o("Ask it to repeat each step in the answer", "That makes the answer longer and dearer. The steps are still yours, not its own."),
    ] },
    { id: "think-9", ask: "A model is right in 6 tries of 10 on a hard question, and its wrong answers all differ. You let 5 tries vote. What do you expect?", ok: 1, options: [
      o("Nothing changes, as each try is on its own", "Separate tries are what makes a vote work: the right answer comes up again and again, and each wrong one only once."),
      o("The right answer wins more often than 6 in 10", "The right answer comes up in most votes several times, and the wrong ones rarely match each other."),
      o("The wrong answers add up and win", "The wrong answers differ, so they do not add up to one answer."),
    ] },
];
