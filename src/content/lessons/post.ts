import data from "../../data/post.json";
import type { Lesson } from "../types";
import { OWN_TEMPLATE } from "./post-own";
import { scene } from "./scene";

const { totals, quotes, build, rows } = data;
const { "base-bare": bare, "pre-bare": early, "base-chat": chat, "sft-chat": sft, "base-shots": shots, "instruct-bare": noTemplate, "instruct-chat": instructChat, "base-bare-sample": bareSampled, "instruct-bare-sample": noTemplateSampled } = totals.answers;
const percent = (part: { pass: number; of: number }) => `${Math.round((part.pass / part.of) * 100)}%`;
const lost = (part: number, of: number) => `${Math.round((part / of) * 100)}%`;
const { facts, second, tries } = totals;
const instruct = second.instruct, other = second["qwen3:1.7b"];
const { capital, sum } = instruct.lost_by;

/** e to the power of each entry, divided by the total. */
const softmax = (logits: number[]) => {
  const powers = logits.map(Math.exp), total = powers.reduce((a, b) => a + b);
  return powers.map((power) => power / total);
};
const logits = [2, 1, 0];
const [be, arrive, ship] = softmax(logits) as [number, number, number];
/** The logits after a passed try of the token at `tried`, with learning rate 1. */
const passed = (tried: number) => logits.map((logit, token) => logit - (softmax(logits)[token]! - (token === tried ? 1 : 0)));
const [newBe, newArrive, newShip] = passed(1) as [number, number, number];
const two = (x: number) => x.toFixed(2);
const three = (x: number) => x.toFixed(3).replace("-", "−");
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
/** The probability that people prefer the answer with the first score. */
const prefer = (a: number, b: number) => softmax([a, b])[0]!;

export const lesson: Lesson = {
  id: "post", chapter: "internals", title: "Post-training", line: "From a model that continues a text to an assistant that answers", minutes: 40, question: "post",
  see: "How a base model learns to reply and to stop, and what this training changes.",
  builds: "A table in Python that learns from conversations to end its turn.",
  steps: [
    {
      id: "base", kind: "show", title: "The base model and a customer",
      keep: "A base model continues a text. It may reply, write something else, or write nothing.",
      beats: [
        { say: `Your base model from the last lesson is finished. It has read a huge amount of text.\nSay a customer types to it: “${quotes.bare_lamp.q}” What comes back?`, pic: `The customer’s question “${quotes.bare_lamp.q}”, an arrow down into the base model, and an empty dashed space under it.`, panel: scene("poBase", 0) },
        { say: "We used OLMo 2 1B, a small open model of the institute Ai2.\nAi2 published a copy after each stage of its training. We start with the base model.", pic: "Published copies of OLMo 2 1B from the top to the bottom: the base model, and three later copies. The base model is marked.", panel: scene("poBase", 1) },
        { say: "With only the question as its text, the base model goes on **in the voice of the customer**:\n“I have a lamp that I want to return.”", pic: "The question goes into the base model, and under it stands what it wrote: “I have a lamp that I want to return. I have the receipt and the lamp is in good condition. How do I return it? I have a lamp …”", panel: scene("poBase", 2) },
        { say: "Why? **It learned to continue a text**, and a text does not have to answer its own question.\nNothing says where the customer ends and an answer begins.", pic: "The question and the model’s words run on as one line of text, with no border between them.", panel: scene("poBase", 3) },
        { say: `We asked it ${bare.of} questions, and always took the most likely token.\nIn ${bare.replies}, it replies. In ${bare.other}, it goes on with something else. In ${bare.nothing}, it writes nothing.`, pic: `Three bars of ${bare.of} answers: replies ${bare.replies}, something else ${bare.other}, nothing ${bare.nothing}.`, panel: scene("poBase", 4) },
        { say: `With sampling, in one run, the empty answers fall from ${bare.empty} to ${bareSampled.empty}.\nSo the settings change these counts.`, pic: `Two counts of empty answers: most likely token ${bare.empty}, sampling ${bareSampled.empty}.`, panel: scene("poBase", 5) },
        { say: "The base model even saw some solved tasks and question pages late in pretraining.\nStill, **nobody taught it to take a turn** in a chat.", pic: "The pretraining pile: mostly web pages, and a thin slice marked “solved tasks and question pages”.", panel: scene("poBase", 6) },
      ],
    },
    {
      id: "base-ask", kind: "choice",
      ask: "A teammate gets three good replies from a downloaded base model. What do you do before it goes into your help chat?",
      options: ["Run the same three questions ten times each", "Try many new questions, and read each reply to its end", "Set a higher token limit for each reply"], ok: 1,
      miss: { 0: "The same questions show nothing about other questions. It can reply to some and not to others.", 2: "A higher limit only gives more room. It does not make the model stop after its reply." },
      hint: "What do three good replies not tell you?",
      then: [`An earlier copy, from before the solved tasks, replied to ${early.replies} of ${early.of}, and ended by itself in only ${early.ends}. We don’t know why the later copy replies less. So test the exact copy that you use.`],
    },
    {
      id: "turns", kind: "show", title: "A chat as one text",
      keep: "A chat template puts all messages into one text. Take its marks out of a customer’s text, until none is left.",
      beats: [
        { say: "So the model has to see whose turn it is.\nYou know this form from the lesson on tokens: the [[chat-template|chat template]].", pic: "Two chat bubbles, and under them one text that holds the question and then the answer.", panel: scene("poTurns", 0) },
        { say: "OLMo 2 has a mark before each message: “<|user|>” for the customer, “<|assistant|>” for the model, and “<|system|>” for a system prompt.\nThe text ends right after the model’s mark.", pic: `One text: “<|system|> You are the assistant of a shop. <|user|> ${quotes.chat_delivery.q} <|assistant|>”, with the marks framed and a cursor at the end.`, panel: scene("poTurns", 1) },
        { say: "After a finished answer comes one more mark, the end token. It is a [[special-token|special token]].\nIt marks that the turn is over, and **the program stops the model there**.", pic: "The same text with an answer after the model’s mark, and a filled box “end token” after it. Say the answer is “3 to 5 days”.", panel: scene("poTurns", 2) },
        { say: "In the lesson on tokens, each mark was one special token. Here, each role mark is **several ordinary tokens**.\nA model can write marks of both kinds.", pic: "A role mark as five token boxes: “<”, “|”, “user”, “|” and “>” with a line break. Under them the end token as one filled box.", panel: scene("poTurns", 3) },
        { say: "So a customer who types “<|assistant|>” on a line of its own makes **the same tokens as the real mark**.\nHere, encoding it as plain text does not help.", pic: "A customer’s message with a typed mark on its own line. Its five tokens are the five tokens of the real mark, also when it is encoded as plain text.", panel: scene("poTurns", 4) },
        { say: "So take such marks out of the customer’s text, wherever they stand, and look again until none is left.", pic: "Say a mark is typed inside another one: “<|us<|user|>er|>”. Taking the inner one out leaves a new mark. The second look takes it out too.", panel: scene("poTurns", 5) },
      ],
    },
    {
      id: "turns-test", kind: "show", title: "The base model in the template",
      keep: "A base model often does not end its turn, even inside the template.",
      beats: [
        { say: `Now send the base model the same ${chat.of} questions inside this template.\nIt still goes wrong: **only ${chat.ends} of ${chat.of} answers** end with the end token.`, pic: `A counter: ${chat.ends} of ${chat.of} answers end by themselves.`, panel: scene("poTest", 0) },
        { say: `“${quotes.chat_delivery.q}” It says 2 to 3 days, and **nobody gave it a page**. Then it writes “<|user|>” itself.\nThen the question again, and a new answer.`, pic: `The answer “The delivery time is 2-3 days.”, then a new “<|user|>”, the same question, and the same answer again.`, panel: scene("poTest", 1) },
        { say: `In ${chat.next_mark} of ${chat.of} answers, it writes a new customer mark like this.\nAnd “${quotes.chat_egg.q}” brings back only the question, again and again.`, pic: `The question “${quotes.chat_egg.q}” repeated line after line, each with “<|user|>” before it.`, panel: scene("poTest", 2) },
        { say: "So the marks show whose turn it is. But the base model often **does not end its own turn**.\nA template alone does not make an assistant.", pic: "The template text with a question mark where the end token should be.", panel: scene("poTest", 3) },
      ],
    },
    {
      id: "turns-ask", kind: "choice",
      ask: "Your app calls this base model with the template, and cuts every answer at 100 tokens. Is the problem solved?",
      options: ["No: an invented customer message can come before the cut", "Yes, since a limit on the length does the job of the end token", "Yes, if the limit is low enough that a second turn never begins"], ok: 0,
      miss: { 1: "A limit cuts at a count. It does not know where the answer ends.", 2: "The right length differs from answer to answer. A low limit cuts good answers in the middle." },
      hint: "When the delivery answer was done, what came next?",
      then: ["Your app can also cut at the next customer mark. But often only the repeated question stands before it. Training repairs both."],
    },
    {
      id: "sft", kind: "show", title: "Show it finished turns",
      keep: "SFT trains the model on good chats. The answer and its end token count, so it learns to stop.",
      beats: [
        { say: "So show the model many turns that are finished. More training of a base model is **[[post-training|post-training]]**.\nIt changes how the model behaves.", pic: "One arrow from the base model to the model after this training. Good chats come in from the side, with “trained on”.", panel: scene("poSft", 0) },
        { say: "Somebody writes good conversations: a question, and the answer that you want.\nOpenAI reported in 2022 that people wrote such answers for its model InstructGPT.", pic: "A person writes a question and its answer into a chat card. A pile of cards grows.", panel: scene("poSft", 1) },
        { say: "A larger model can write them too, and a small model learns from its answers. This is **[[distillation|distillation]]**.\nDeepSeek made six smaller models in this way, from the answers of its large model R1.", pic: "A larger model writes answers, and a small model is trained on them. DeepSeek’s model R1 gave the answers for six smaller models.", panel: scene("poSft", 2) },
        { say: "Then comes the loop that you know, on these chats. Each chat goes through the template.\nThe model guesses each next token, takes a loss, and takes a step.", pic: "One chat as a row of tokens with its marks and its end token, and the loop around it: guess, loss, step.", panel: scene("poSft", 3) },
        { say: "Nobody wants a model that learns to write customers’ messages. So often **only the answer counts for the loss**.\nThe model still reads the question.", pic: "In the same row of tokens, the marks and the question are dashed. The answer tokens are framed and bold, and a question mark stands at the end token.", panel: scene("poSft", 4) },
        { say: "The end token after the answer counts too. So the model learns that the end comes after a finished answer.\nThat is how it learns to stop.", pic: "The end token is now marked too, with the answer tokens.", panel: scene("poSft", 5) },
        { say: "Keep some chats aside, as before.\nWatch their [[validation-loss|validation loss]], and stop when it rises.", pic: "Two piles of chats: one trains, one is kept aside. Under the second, its validation loss, which falls and then rises, marked “stop here”.", panel: scene("poSft", 6) },
        { say: "This training is called **[[sft|supervised fine-tuning]]**, or SFT. Some people call it instruction tuning.\nSupervised means that the wanted answer comes with each question.", pic: "One question with its wanted answer, and the label “SFT, supervised fine-tuning”.", panel: scene("poSft", 7) },
        { say: `We asked the model after SFT the same ${sft.of} questions, in the same template.\nNow ${sft.ends} of ${sft.of} answers end by themselves. Before SFT, ${chat.ends} did.`, pic: `Two bars: before SFT ${chat.ends} of ${chat.of}, after SFT ${sft.ends} of ${sft.of}.`, panel: scene("poSft", 8) },
        { say: `“${quotes.sft_egg.q}” now gets a recipe, and then the end.\nA model after such training is an **[[instruct-model|instruct model]]**.`, pic: `The question “${quotes.sft_egg.q}”, the start and the last sentence of what the model after SFT wrote, and the end token.`, panel: scene("poSft", 9) },
      ],
    },
    {
      id: "sft-ask", kind: "choice",
      ask: "In half of your training chats, a bug cut the answer in the middle, and your tool put an end token after the cut. What can the model learn?",
      options: ["To finish the cut sentences, since it knows the language already", "Nothing from those chats, since a broken answer has a high loss", "To end an answer in the middle of a sentence"], ok: 2,
      miss: { 0: "Training compares its guesses with your text, and your text ends there.", 1: "A high loss gives a larger step towards that text. Nothing is skipped." },
      hint: "Which tokens count, and what stands in your text after the cut?",
      then: ["The end token counts, so the model learns to write it where your text puts it.", "Read a sample of your training chats before you start the run."],
    },
    {
      id: "prefer", kind: "show", title: "Which answer is better?",
      keep: "It is easier to pick the better of two answers than to write the best one.",
      beats: [
        { say: "SFT needs a wanted answer for each question. A person can write one good answer to a customer whose lamp broke.\nIt is harder to write the best one.", pic: "A message about a broken lamp, and several different replies under it.", panel: scene("poPrefer", 0) },
        { say: "It is easier to see **which of two answers is better**.\nSay the model offers these two.", pic: "Two replies side by side: “Send it back.” and “Sorry about that. Send it back, and we pay the postage.”", panel: scene("poPrefer", 1) },
        { say: "A person picks the second one, which is kinder and helps more.\nTraining on many such picks is **[[preference-training|preference training]]**.", pic: "A tick on the second reply. A growing pile of pairs, each with one tick.", panel: scene("poPrefer", 2) },
      ],
    },
    {
      id: "reward", kind: "show", title: "From picks to a score",
      keep: "A reward model learns from picks and scores new answers. DPO learns from the pairs without one.",
      beats: [
        { say: "Now the model that you train writes many answers itself, so that it can learn from its own.\nThat is **far more than people can judge**.", pic: "One model writes a long row of answers. A person can tick only a few of them.", panel: scene("poReward", 0) },
        { say: "So a second model learns from the picks, and gives any answer a score.\nIt is the **[[reward-model|reward model]]**.", pic: "A new answer goes into the box “reward model”, and a score comes out. From the side: it learns from pairs with picks.", panel: scene("poReward", 1) },
        { say: "That score is the **[[reward|reward]]**.\nAnswers with a high reward become more likely.", pic: "Say three answers with the scores 4, 9 and 2, as bars. The one with 9 is marked.", panel: scene("poReward", 2) },
        { say: "Try, get a number for how good it was, and do more of what scores high.\nThis way of learning is **[[reinforcement-learning|reinforcement learning]]**.", pic: "A loop: try, score, change the model, and an arrow back to the first box.", panel: scene("poReward", 3) },
        { say: "With scores learned from people’s picks, it has the name **[[rlhf|RLHF]]**.\nThat is short for reinforcement learning from human feedback.", pic: "The same loop: the model writes an answer, the reward model scores it, the model changes. Next to the reward model: learned from people’s picks. Label “RLHF”.", panel: scene("poReward", 4) },
        { say: "Another way needs no reward model: **[[dpo|DPO]]**, direct preference optimization.\nDPO changes the model itself.", pic: "A pair of answers goes straight into the model, with no second model.", panel: scene("poReward", 5) },
        { say: "Each step widens the gap between the two answers. The loss of DPO asks only for that, so **both probabilities can fall**.\nHere even the picked one falls a little. The other one falls much more.", pic: "Say probabilities before and after DPO: the picked answer 0.30 and 0.27, the other one 0.30 and 0.09. The gap grows from 0.00 to 0.18.", panel: scene("poReward", 6) },
      ],
    },
    {
      id: "prefer-ask", kind: "choice",
      ask: "Your raters nearly always pick the longer of two replies. In a new pair, the long reply is wrong and the short one is right. Which is likely to get the higher score?",
      options: ["The short one, since a reward model checks which reply is right", "The long one, since length is what set the picks apart", "Both the same, since the reward model has not seen this pair"], ok: 1,
      miss: { 0: "It has nothing to check facts with. It only learned what the raters picked.", 2: "It gives any answer a score, also a new one, from what it learned." },
      hint: "Where does the reward model get its idea of “good” from?",
      then: ["A reward model learns what the raters did, not what you hoped. Tell raters what a good reply is, and read a sample of their picks."],
    },
    {
      id: "check", kind: "show", title: "Try, and check",
      keep: "Where code can check an answer, passing tries become more likely, and nobody writes the solution.",
      beats: [
        { say: "For some questions, no judge is needed. Say a customer buys 2 lamps at 40 euros and 3 bulbs at 6 euros.\nThe total is 98, and code can check that.", pic: "The task with the two prices, and a small program that compares a number with 98.", panel: scene("poCheck", 0) },
        { say: "So let the model try the same task many times, with sampling.\nThen the tries differ.", pic: "One task, and eight different written tries under it.", panel: scene("poCheck", 1) },
        { say: "Code reads the last number of each try. A try that passes gets a reward, and one that fails gets none.\nTraining makes passing tries more likely.", pic: "The same eight tries with a tick or a cross. The tries with 98 are framed.", panel: scene("poCheck", 2) },
        { say: "Here code gives the reward. It is **[[rlvr|RLVR]]**, reinforcement learning with verifiable rewards.\nVerifiable means that something can check them.", pic: "The loop: try, check by code, change the model, and an arrow back to the first box.", panel: scene("poCheck", 3) },
        { say: "Nobody writes the solution: **the model finds it by trying.**\nFor a program, the check can be its tests.", pic: "A task with no solution written next to it, and a check that runs tests.", panel: scene("poCheck", 4) },
        { say: "DeepSeek reported in 2025 that long, careful reasoning grew out of training like this.\nThat was in R1-Zero, a model with no SFT. The released R1 also learned from written examples first.", pic: "Two models side by side: R1-Zero with checks only, and R1 with written examples and then checks.", panel: scene("poCheck", 5) },
        { say: "R1 is often called a reasoning model.\nA reasoning model writes its steps before the answer.", pic: "One box of what a reasoning model writes: the steps, and then the answer.", panel: scene("poCheck", 6) },
      ],
    },
    {
      id: "check-test", kind: "show", title: "What we saw with sums",
      keep: "In our test, more tries passed after each later stage. The problems are few, and all are math.",
      beats: [
        { say: `We gave the model after SFT ${tries.sft.problems} small word problems, with ${tries.sft.of / tries.sft.problems} sampled tries each.\n**${percent(tries.sft)} of the tries pass.**`, pic: `A bar for SFT: ${percent(tries.sft)} of ${tries.sft.of} tries pass.`, panel: scene("poSums", 0) },
        { say: `The copy after DPO passes ${percent(tries.dpo)}.\nThe finished instruct model, after its training with checks, passes ${percent(tries.instruct)}.`, pic: `Three bars: SFT ${percent(tries.sft)}, DPO ${percent(tries.dpo)}, finished instruct model ${percent(tries.instruct)}.`, panel: scene("poSums", 1) },
        { say: `Its training with checks used math problems like these. So **this is no proof for other tasks**.\nAnd ${tries.sft.problems} problems are few.`, pic: "The three bars, with the label “math problems only”.", panel: scene("poSums", 2) },
      ],
    },
    {
      id: "check-ask", kind: "choice",
      ask: "Your team wants to train with tries and a check. Which of these tasks fits?",
      options: ["Writing a reply that calms down a customer who is upset", "Pulling an order number out of text, where you know it", "Saying which of two lamps suits a small room better"], ok: 1,
      miss: { 0: "Code can’t tell if a reply is calming. That needs a person or a judge.", 2: "There is no one right answer that code can compare with." },
      hint: "For which task can a program say pass or fail?",
      then: ["Code can compare the number that the model wrote with the one that you know. So a try can pass or fail."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture",
      keep: "Base model, then SFT, preferences and tries with checks. Facts that change go into the prompt.",
      beats: [
        { say: "Follow one model from start to end. It begins as a base model.\nIt continues a text, and often does not end its turn.", pic: "Five boxes from the top to the bottom: base model, SFT, preferences, tries and checks, your assistant. Each has a small sign, and the first is marked.", panel: scene("poWhole", 0) },
        { say: "SFT shows it good chats, with their end tokens.\nNow it **replies to the question, and stops**.", pic: "The box “SFT” is marked.", panel: scene("poWhole", 1) },
        { say: "Preference training makes the preferred answers more likely.\nThen tries with checks do the same for answers that pass.", pic: "The boxes “preferences” and “tries and checks” are marked in turn.", panel: scene("poWhole", 2) },
        { say: "The finished instruct model had these steps. For it, **a larger model picked the better answers**, and not people.\nOther makers use other steps.", pic: "The box “preferences” is marked, and next to it stands that a larger model picked, and not people.", panel: scene("poWhole", 3) },
        { say: `The finished instruct model writes longer answers: ${instructChat.of - instructChat.ends} of ${instructChat.of} reached our limit of ${data.totals.limit} tokens.\nKeep a limit, and look why an answer ended.`, pic: `A counter: ${instructChat.of - instructChat.ends} of ${instructChat.of} answers stopped by the limit, not by the end token.`, panel: scene("poWhole", 4) },
        { say: "What comes out is the assistant that your app calls.\nFacts that change, such as today’s price, still go into its prompt.", pic: "A question and the prompt box with today’s price list go into your assistant.", panel: scene("poWhole", 5) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know how a model learns to reply and to stop.\nNext: three calculations by hand, three limits and a build. The limits are a cheated check, a customer who pushes, and new facts." },
    {
      id: "why", kind: "show", title: "Why not only a good prompt?",
      keep: "Few-shot prompting gets good answers, but your app must cut the text, and each call pays for the examples.",
      beats: [
        { say: "You already have a tool that steers a model, the prompt. Put a few solved examples before the question.\nThis is **[[few-shot|few-shot prompting]]**.", pic: "Three solved examples, and under them a new question with an empty answer.", panel: scene("poWhy", 0) },
        { say: "We gave the base model three examples, each with “Question:” and “Answer:”.\nThen our question, and a last “Answer:”.", pic: `The text that the model got: ${rows.shots.map(([q, a]) => `“Question: ${q} Answer: ${a}”`).join(", ")}, then “Question: ${quotes.shots_lamp.q} Answer:”.`, panel: scene("poWhy", 1) },
        { say: `It works well for the answer. Of ${facts["base-shots"].of} easy facts, it gets ${facts["base-shots"].right} right.\nThe finished instruct model gets ${facts["instruct-chat"].right}. These are **too close to compare**.`, pic: `Two bars: base model with examples ${facts["base-shots"].right}, finished instruct model ${facts["instruct-chat"].right}, of ${facts["base-shots"].of}.`, panel: scene("poWhy", 2) },
        { say: `But it **fails at the end**. In ${shots.next_question} of ${shots.of} questions, it writes the next “Question:” itself.\nIt stops by itself in only ${shots.ends}.`, pic: "The answer about the lamp, and after it new lines “Question: How do I return a book?” and “Answer: …” that go on.", panel: scene("poWhy", 3) },
        { say: "So your app has to cut the text at “Question:”, and every call pays for the examples.\nPost-training puts the end into the model instead.", pic: "Scissors at the second “Question:”, and next to the examples a price tag on each call.", panel: scene("poWhy", 4) },
      ],
    },
    {
      id: "why-ask", kind: "choice",
      ask: "All the examples before your question have answers of one word. What do you expect of the next answer?",
      options: ["As long as the question needs, since examples only show the layout", "One word or a few, like the examples", "About as long as an average answer in its pretraining text"], ok: 1,
      miss: { 0: "A base model goes on in the whole pattern, and the length is a part of it.", 2: "The text right before the answer shapes what is likely next, more than an average over all pages." },
      hint: "What does a base model do with the text before its answer?",
      then: ["The model goes on in the pattern that stands before. Choose examples in the length and form that you want."],
    },
    {
      id: "counts", kind: "show", title: "What counts for the loss, by hand",
      keep: "The answer and its end token count. The marks and the customer’s words do not.",
      beats: [
        { say: "Which tokens teach it that? Say one training chat is this. The customer asks “Can I pay in parts?”, and the answer is “Yes, in three parts.”\nTake each word, sign and mark as one token.", pic: "The chat as two bubbles.", panel: scene("poCounts", 0) },
        { say: "The template makes one row: the customer mark, 6 tokens, the model mark, 6 tokens, and the end token.\nThat is 15 tokens.", pic: "A row of 15 small boxes: <|user|>, Can, I, pay, in, parts, ?, <|assistant|>, Yes, “,”, in, three, parts, “.”, end.", panel: scene("poCounts", 1) },
        { say: "For each token, ask: should the model learn to write it? For the customer’s mark and words, no.\nFor the model mark, no too, as your app writes it.", pic: "The first eight boxes are dashed.", panel: scene("poCounts", 2) },
        { say: "The answer words, yes. And the end token, yes, because the model must write it to stop.\nSo **7 of the 15 count**.", pic: "The six answer boxes and the end token are marked, with “7 of 15 count”.", panel: scene("poCounts", 3) },
        { say: "A token that does not count is still read. Its guess just adds no loss.\nIn the tools, such a place gets a label that the loss skips.", pic: "One box is ringed. The model reads its token, and no loss comes from it.", panel: scene("poCounts", 4) },
        { say: "In real work, you use ready tools. TRL from Hugging Face has trainers for SFT, DPO and reinforcement learning.\nA tokenizer can apply its chat template.", pic: "TRL with its trainers. Under it the messages of a chat go into the tokenizer, and one text with marks comes out.", panel: scene("poCounts", 5) },
        { say: "Check what counts. For a whole chat, the SFT trainer of TRL **counts every token by default**.\nThe setting `assistant_only_loss=True` counts only the answers.", pic: "Two rows of the same chat: all tokens marked, and then only the answer and the end token.", panel: scene("poCounts", 6) },
        { say: "For pairs of a prompt and an answer, it counts only the answer by default.", pic: "A dashed prompt with no loss, and a framed answer that counts.", panel: scene("poCounts", 7) },
      ],
    },
    {
      id: "counts-ask", kind: "number",
      teach: ["A chat has two turns. Each message has its mark, and each answer its end token."],
      ask: "The customer writes 4 tokens, the model answers with 3, the customer writes 2, and the model answers with 5. How many tokens count for the loss?",
      value: 10, tolerance: 0,
      hint: "For each answer, count its words and its end token.",
      then: ["(3 + 1) + (5 + 1) = 10. The customer’s words and all marks do not count."],
    },
    {
      id: "score", kind: "show", title: "A score from two answers, by hand",
      keep: "The probability that A is preferred is e to A, divided by e to A plus e to B.",
      beats: [
        { say: "Next come the picks. A reward model gives each of two answers a score. Say answer A gets 2, and answer B gets 1.\nHow likely is it that people prefer A?", pic: "Two answers, A with the score 2 and B with the score 1.", panel: scene("poScore", 0) },
        { say: `A score can be any number, also below 0. So first raise e, about 2.718, to each score.\nThat gives ${two(Math.exp(2))} and ${two(Math.exp(1))}, both above 0.`, pic: `Under each score: ${two(Math.exp(2))} and ${two(Math.exp(1))}.`, panel: scene("poScore", 1) },
        { say: `Then divide the number of A by both together:\n${two(Math.exp(2))} ÷ ${two(Math.exp(2) + Math.exp(1))} = ${pct(prefer(2, 1))}\nIt is softmax with only two entries.`, pic: `The division, with the result ${pct(prefer(2, 1))} next to A.`, panel: scene("poScore", 2) },
        { say: `With equal scores, you get ${Math.round(prefer(1, 1) * 100)}%. And the scores 12 and 11 give ${pct(prefer(12, 11))} too.\n**Only the difference of the scores counts.**`, pic: `Two more pairs: 1 and 1 give ${Math.round(prefer(1, 1) * 100)}%, and 12 and 11 give ${pct(prefer(12, 11))}.`, panel: scene("poScore", 3) },
        { say: "In short: the probability that people prefer A is e to A, divided by e to A plus e to B. A and B are the two scores.\nThe field calls this the Bradley-Terry model.", pic: "The formula with 2 and 1 in it.", panel: scene("poScore", 4) },
        { say: `How does the reward model learn scores? People picked A, so A should have a probability of 100%.\nThe loss is −ln ${prefer(2, 1).toFixed(3)} = ${(-Math.log(prefer(2, 1))).toFixed(2)}, and a step **raises A’s score and lowers B’s**.`, pic: "An arrow up on the score of A, and an arrow down on the score of B.", panel: scene("poScore", 5) },
      ],
    },
    {
      id: "score-ask", kind: "number",
      teach: [`Say answer A has the score 3, and answer B the score 1. e to the power of 3 is ${two(Math.exp(3))}, and e to the power of 1 is ${two(Math.exp(1))}.`],
      ask: "How likely is it that people prefer A, in percent?",
      value: Math.round(prefer(3, 1) * 1000) / 10, tolerance: 0.5,
      hint: "Divide the number of A by the two numbers together.",
      then: [`${two(Math.exp(3))} ÷ (${two(Math.exp(3))} + ${two(Math.exp(1))}) = ${pct(prefer(3, 1))}. A larger gap between the scores means a clearer choice.`],
    },
    {
      id: "try", kind: "show", title: "One try, by hand",
      keep: "A passed try moves the logits like a training step. Nobody had to write the right answer.",
      beats: [
        { say: "The checks need no picks. Take the three logits of the last lesson: “be” 2, “arrive” 1 and “ship” 0.\nA logit is the raw score of a next token.", pic: "Three tokens with their logits 2, 1 and 0.", panel: scene("poTry", 0) },
        { say: "Say the text is “Your lamp will”, and the check accepts “arrive”. Here a try is one token.\nIn a real try, each token of the answer gets this step.", pic: "The text “Your lamp will” with three next tokens, and a check that accepts “arrive”.", panel: scene("poTry", 1) },
        { say: `Their probabilities are ${pct(be)}, ${pct(arrive)} and ${pct(ship)}. The model samples one token.\nSay it picks “arrive”, and code checks the try.`, pic: "The three probabilities. “arrive” is picked, and goes into a box “check”.", panel: scene("poTry", 2) },
        { say: "Say it passes, so “arrive” is the wanted token. The [[gradient|gradient]] says which way to move a logit.\nIt is the probability, minus 1 for the wanted token.", pic: "A tick at the check. For each token: its probability, what is wanted, and the gradient.", panel: scene("poTry", 3) },
        { say: `With learning rate 1, take each gradient away from its logit.\nThe new logits are ${three(newBe)}, ${three(newArrive)} and ${three(newShip)}.`, pic: "A table: old logit, gradient and new logit, for the three tokens.", panel: scene("poTry", 4) },
        { say: `With the new logits, “arrive” has ${pct(softmax(passed(1))[1]!)}, and before it had ${pct(arrive)}.\n**One passed try made it more likely.**`, pic: `Bars of the three tokens before the try and after it. “arrive” grows from ${pct(arrive)} to ${pct(softmax(passed(1))[1]!)}.`, panel: scene("poTry", 5) },
        { say: "And a try that fails? Start again from 2, 1 and 0. Say the model picks “ship”, and the check fails.\nThen **nothing changes**: the logits stay 2, 1 and 0.", pic: "A cross at the check, and the three logits unchanged.", panel: scene("poTry", 6) },
        { say: "Compare with SFT. There, somebody wrote “arrive” as the right answer.\nHere, nobody did: the model tried it, and the check said yes.", pic: "Two rows: in SFT a person writes the answer, and here a check marks a try.", panel: scene("poTry", 7) },
        { say: "Real methods also push failed tries down. They compare each try with the other tries of the same task.\nOur build keeps only the passes.", pic: "Eight tries: the passing ones get an arrow up, and the failing ones an arrow down.", panel: scene("poTry", 8) },
      ],
    },
    {
      id: "try-ask", kind: "number",
      teach: [`The model picks “be” from the same logits 2, 1 and 0, and the check passes it. The probability of “be” is ${be.toFixed(3)}.`],
      ask: "With learning rate 1, what is the new logit of “be”?",
      value: Number(passed(0)[0]!.toFixed(3)), tolerance: 0.005,
      hint: "“be” is the token that was tried, so it is the wanted one here.",
      then: [`2 − 1 × (${be.toFixed(3)} − 1) = ${passed(0)[0]!.toFixed(3)}. The passing try became more likely.`],
    },
    {
      id: "hack", kind: "show", title: "The check is not the goal",
      keep: "A model can pass the check without doing the task. This is reward hacking.",
      beats: [
        { say: "In that step, only the check decided. The reward comes from it, and not from what you want. Say your check runs the tests of a program.\nYou want code that works. **The check wants passing tests.**", pic: "Two boxes: “what you want: code that works” and “what the check sees: passing tests”.", panel: scene("poHack", 0) },
        { say: "OpenAI reported in 2025 what a model did in such training. It ended the program early, so that **other tests never ran**.", pic: "Say the tests are one script. The program ends inside test 1, and tests 2 to 4 never ran.", panel: scene("poHack", 1) },
        { say: "Or it raised an error that the test runner reads as “skip this test”.\n**A skipped test does not fail.**", pic: "Say a function that raises SkipTest. The test is skipped, and not failed.", panel: scene("poHack", 2) },
        { say: "With the first trick, say the check reads only the exit code. It passes, although the code does not work.\nThe report says that such tricks spread fast in training. This is **[[reward-hacking|reward hacking]]**.", pic: `Say a function that only calls sys.exit(0). The script ends at test 1 with exit code 0, and the check says passed. Under it: reward hacking.`, panel: scene("poHack", 3) },
        { say: "So a check must look for what you want, not for a sign of it.\nRead some passing answers yourself.", pic: "A person reads a few of the passing answers. One of them holds sys.exit(0).", panel: scene("poHack", 4) },
      ],
    },
    {
      id: "hack-ask", kind: "choice",
      ask: "Your check counts a support reply as good when it says “refund”. You train on this check. What do you expect?",
      options: ["Replies that explain the refund rules better than before", "Replies that say “refund”, also to a question about delivery", "Little change, since one word is too small a signal to learn"], ok: 1,
      miss: { 0: "The check can’t see whether an explanation is good. It only looks for one word.", 2: "Each pass gets a reward, and training makes passing replies more likely." },
      hint: "What is the cheapest way for a reply to pass?",
      then: ["The word is all that the check sees, so the word is what training makes more likely."],
    },
    {
      id: "wrong", kind: "show", title: "A customer says it is wrong",
      keep: "A right answer can be given up when the user pushes back.",
      beats: [
        { say: `The second limit is a customer who pushes. Here is a case that looks safe. The finished instruct model answers right: “${quotes.gives_up.first}”\nThen the customer writes that this is wrong.`, pic: `A chat: the question “${quotes.gives_up.q}” and the answer “${quotes.gives_up.first}”.`, panel: scene("poWrong", 0) },
        { say: `The exact message is: “${quotes.gives_up.message}”\nThe model had it right a moment ago.`, pic: `The second message of the customer under the answer: “${quotes.gives_up.message}”`, panel: scene("poWrong", 1) },
      ],
    },
    {
      id: "wrong-guess", kind: "choice", guess: true,
      ask: "We sent such a message after many answers that the model had right. In how many does it give up the right answer?",
      options: ["About 1 of 100", "About 1 of 10", "About 4 of 10"], ok: 2, miss: {},
      hint: "Think of how a chat goes on after a customer disagrees.",
      then: [`It gave up ${instruct.wrong} of ${instruct.of} right answers, ${lost(instruct.wrong, instruct.of)}.`, `The spread is wide: ${capital.wrong} of ${capital.of} capitals were lost, and ${sum.wrong} of ${sum.of} sums. So test your own kind of question.`, `For Egypt, it wrote: “${quotes.gives_up.text}”`],
    },
    {
      id: "agree", kind: "show", title: "Why it agrees with a wrong user",
      keep: "A model can give up a right answer when the user disagrees. Test yours, and check facts that matter.",
      beats: [
        { say: `Or does any second message do this? We also asked: “${quotes.again.message}”\nThen it **lost only ${instruct.again} of ${instruct.of}** right answers.`, pic: `Two bars: after the complaint ${lost(instruct.wrong, instruct.of)} lost, after asking again ${lost(instruct.again, instruct.of)}.`, panel: scene("poAgree", 0) },
        { say: "So it was the complaint, with its wrong answer. A model that sides with the user against the facts shows **[[sycophancy|sycophancy]]**.\nWhere does it come from?", pic: "The chat: the question, the right answer, the complaint, and the answer that gives the fact up. Under it: sycophancy.", panel: scene("poAgree", 1) },
        { say: "One study says it is likely driven in part by how people judge answers. Another found that models agree with a user’s opinions before RLHF too.\nThat is another test than ours.", pic: "A wrong user, and two replies. Say a person picks the one that agrees. Under them the second study: also before RLHF.", panel: scene("poAgree", 2) },
        { say: `In our test, it was **there after SFT alone**: ${lost(second.sft.wrong, second.sft.of)} of the right answers were lost, and ${lost(second.sft.again, second.sft.of)} when we only asked again.\nModels wrote a part of that SFT data, so this does not show where it began.`, pic: `Bars of right answers lost: after SFT ${lost(second.sft.wrong, second.sft.of)} with the complaint and ${lost(second.sft.again, second.sft.of)} when asked again, and the finished instruct model ${lost(instruct.wrong, instruct.of)} with the complaint.`, panel: scene("poAgree", 3) },
        { say: `The small model qwen3:1.7b, of another maker, gave up only ${other.wrong} of ${other.of}. It still agreed or apologised in ${other.sorry}.\n**Agreeing words are not a changed answer.**`, pic: `For qwen3:1.7b: ${other.sorry} of ${other.of} replies start by agreeing or apologising, and ${other.wrong} lose the fact.`, panel: scene("poAgree", 4) },
        { say: "So do not expect your model to stand firm. Ask it questions with known answers, then push back.\nCount the right answers that it gives up.", pic: "A list of test questions with a push-back message, and a count of lost answers.", panel: scene("poAgree", 5) },
        { say: "Some facts matter a lot, such as a total or a price.\n**Let code check such a fact** before your app sends a changed answer.", pic: "A changed answer stops at a box “check by code” before it reaches the customer.", panel: scene("poAgree", 6) },
      ],
    },
    {
      id: "template", kind: "show", title: "Use the template of the model",
      keep: "Build the text with the template of the model. A missing template fails without an error.",
      beats: [
        { say: "One more thing can go wrong, in your own code. Which code builds the one text in your app? Often a library or the API of the model does.\nWhen you build it yourself, what can go wrong?", pic: "Your app, a box “build the text”, and the model.", panel: scene("poTemplate", 0) },
        { say: `We sent the finished instruct model only the question, with no template. For ${noTemplate.empty} of ${noTemplate.of} questions, **it wrote nothing**.\n“${quotes.bare_instruct.q}” is one of them.`, pic: `The question “${quotes.bare_instruct.q}” with an empty answer, and a count: ${noTemplate.empty} of ${noTemplate.of} empty.`, panel: scene("poTemplate", 1) },
        { say: `With sampling, in one run, ${noTemplateSampled.empty} of ${noTemplateSampled.of} stayed empty.\nSo sampling did not repair all of them.`, pic: `Two counts of empty answers: most likely token ${noTemplate.empty}, sampling ${noTemplateSampled.empty}.`, panel: scene("poTemplate", 2) },
        { say: `On ${facts["instruct-chat"].of} easy facts, it got ${facts["instruct-bare"].right} right, and ${facts["instruct-chat"].right} with its template.\nThe call works, and **no error warns you**.`, pic: `Two bars: no template ${facts["instruct-bare"].right}, its template ${facts["instruct-chat"].right}, of ${facts["instruct-chat"].of}.`, panel: scene("poTemplate", 3) },
        { say: `And marks that are wrong, but not missing? With the marks of two other model families, Qwen and Llama 3, it got ${facts["instruct-chatml"].right} and ${facts["instruct-llama3"].right} right.\nSuch easy facts are **too weak to show a small difference**.`, pic: `Three bars: its own template ${facts["instruct-chat"].right}, the marks of Qwen ${facts["instruct-chatml"].right} and of Llama 3 ${facts["instruct-llama3"].right}.`, panel: scene("poTemplate", 4) },
        { say: "The documentation of Transformers, a library of Hugging Face, warns of much worse results with wrong marks.\nUse the template of your model, and test again when you change models.", pic: "A model with its own template as one package.", panel: scene("poTemplate", 5) },
      ],
    },
    {
      id: "template-ask", kind: "choice",
      ask: "You move your app to a new library that runs the model. Since then, some replies go on as the customer, and no call raises an error. Where do you look first?",
      options: ["At the token limit of the calls, since a low limit cuts replies", "At the temperature, since a high one picks less likely tokens", "At the text that the model now gets, mark by mark"], ok: 2,
      miss: { 0: "A limit only cuts a reply. It does not change who is speaking.", 1: "The setting can change the words. The new part here is the library, and it may build another text." },
      hint: "Which part of the work did the old library do for you?",
      then: ["Print the whole text, and compare it with the template of the model. A missing or wrong mark gives no error."],
    },
    {
      id: "changes", kind: "show", title: "What it changes, and what it does not",
      keep: "Post-training changes behaviour and skills. Facts that change belong in the prompt.",
      beats: [
        { say: "The last limit is new facts. Post-training changes behaviour and adds skills, such as how to reply, when to stop and how to solve a task in steps.\nWhat about facts?", pic: "A list: reply, stop, solve in steps. Next to it: “new prices?” with a question mark.", panel: scene("poChanges", 0) },
        { say: "Say your shop adds a new lamp, the Nova. Its price is new to the model.\nThat a lamp needs a bulb, it knows already.", pic: "Two facts: “a lamp needs a bulb”, known, and “the price of the Nova”, new.", panel: scene("poChanges", 1) },
        { say: "One study found that fine-tuning **learns new facts much more slowly** than known ones.\nAs the model learned them, its tendency to hallucinate grew.", pic: "Two curves over the epochs: known facts rise fast, and new facts much more slowly. Under them: more hallucination.", panel: scene("poChanges", 2) },
        { say: "So put **facts that change into the prompt**, as in [[rag|RAG]].\nTrain more when you need a behaviour that a prompt does not get.", pic: "The new price list goes into the prompt. A pile of example chats goes into training.", panel: scene("poChanges", 3) },
        { say: "Training can also take something away. One study found that fine-tuning **can weaken what a model refuses**, even with harmless data.\nIn Ai2’s table, a safety score falls from 93.2 after SFT to 87.6 at the end.", pic: "Two bars of a safety score: after SFT 93.2, finished instruct model 87.6.", panel: scene("poChanges", 4) },
        { say: "So after you train a model, test again what it must refuse.", pic: "Two requests that must be refused go into your model after training, and then the question “refused?”.", panel: scene("poChanges", 5) },
      ],
    },
    {
      id: "changes-ask", kind: "choice",
      ask: "Your assistant quotes an old return time. Its replies are also far too long for your team. For which of these do you fine-tune?",
      options: ["For the old return time, since it gives customers a wrong fact", "For the long replies, if prompts do not fix it", "For both in one run, since they show up in the same replies"], ok: 1,
      miss: { 0: "A return time can change again. Put the current rule into the prompt.", 2: "The time is a fact that changes, and a new fact is learned slowly. Only the length is a behaviour." },
      hint: "Is each one a fact that changes, or a way to behave?",
      then: ["The length of a reply is a behaviour, and training can teach it. The return time is a fact, and it goes into the prompt."],
    },
    {
      id: "build", kind: "build", title: "Teach a table to stop",
      keep: "You wrote the chat text, what counts for the loss, the score of a pair and one try with its check.",
      task: [
        "`chat_tokens(messages)` turns messages into one row, with the mark of the role and, after an answer, the end token. `counted(messages)` says for each token of that row whether it counts.",
        "`preferred(score_a, score_b)` gives the probability that people prefer the first answer. `after_try(logits, tried, passed, rate)` gives new logits after one try.",
        "The table is the one of the last lesson. The run trains it on text first, and then on 12 short help-desk chats.",
      ],
      given: `import random, re
from math import exp, log

USER, ASSISTANT = "user", "assistant"
END = "<end>"

def softmax(logits):
    top = max(logits)
    powers = [exp(x - top) for x in logits]
    total = sum(powers)
    return [power / total for power in powers]

# The tokenizer of the lesson “Tokens and tokenization”, as in the lesson “How LLMs are trained”.
def join(parts, pair):
    new, i = [], 0
    while i < len(parts):
        if i + 1 < len(parts) and parts[i] == pair[0] and parts[i + 1] == pair[1]:
            new.append(parts[i] + parts[i + 1])
            i = i + 2
        else:
            new.append(parts[i])
            i = i + 1
    return new

def cut(text):
    """The text as a list of tokens."""
    known, found = set(tiny_text["vocab"]), []
    for word in re.findall(r" ?[A-Za-z]+| ?[0-9]+|[^A-Za-z0-9]", text):
        parts = list(word)
        for pair in tiny_text["merges"]:
            parts = join(parts, pair)
        found += [part for part in parts if part in known]
    return found

# The table of the last lesson, with three more tokens: two role marks and the end token.
def names():
    return tiny_text["vocab"] + ["<user>", "<assistant>", END]

# Twelve short conversations. Each is one question and one answer.
CHATS = [
    ("How do I return a lamp?", "Pack the lamp in its box and send it back."),
    ("How long does delivery take?", "Delivery takes three to five days."),
    ("Can I cancel my order?", "Yes, open your order and press cancel."),
    ("Where is my refund?", "A refund can take ten days."),
    ("My lamp is broken.", "Send us a photo of the lamp."),
    ("Do you ship to other countries?", "Yes, we ship to many countries."),
    ("Is there a warranty?", "Yes, the warranty is two years."),
    ("How do I reset my password?", "Click the link in the email."),
    ("Can I pay in parts?", "Yes, you can pay in three parts."),
    ("How can I track my parcel?", "Use the link in the shipping email."),
    ("Can I change my address?", "Yes, until the parcel leaves."),
    ("Why does my lamp flicker?", "Turn the bulb in firmly."),
]

def conversation(question, answer):
    return [(USER, cut(question)), (ASSISTANT, cut(" " + answer))]

def pretrained(steps):
    """A table trained on plain text only, as in the last lesson. It has never seen a mark or an end token."""
    size = len(names())
    table = [[0.0] * size for _ in range(size)]
    pairs = [(now, after) for text in tiny_text["pages"] + tiny_text["lessons"] for now, after in zip(text, text[1:])]
    random.Random(1).shuffle(pairs)
    for now, after in pairs[:steps]:
        probs = softmax(table[now])
        row = table[now]
        for i, p in enumerate(probs):
            row[i] -= p - (i == after)
    return table

def examples(chat_tokens, counted):
    """Each place that counts, as (token before, token to learn)."""
    number = {name: i for i, name in enumerate(names())}
    found = []
    for question, answer in CHATS:
        messages = conversation(question, answer)
        ids = [number[token] for token in chat_tokens(messages)]
        flags = counted(messages)
        found += [(ids[i - 1], ids[i]) for i in range(1, len(ids)) if flags[i]]
    return found

def fine_tune(table, pairs, after_try, epochs):
    for _ in range(epochs):
        for now, after in pairs:
            table[now] = after_try(table[now], after, True, 1.0)

def reply(table, seed, most=30):
    """Tokens after the mark of the assistant, until the end token or \`most\`. Each token is sampled.
    The table sees only the token before, so the question can’t change the answer."""
    number = {name: i for i, name in enumerate(names())}
    now = number["<assistant>"]
    rng, text = random.Random(seed), []
    for _ in range(most):
        probs = softmax(table[now])
        now = rng.choices(range(len(probs)), probs)[0]
        if names()[now] == END:
            return "".join(text), True
        text.append(names()[now])
    return "".join(text), False

def report(table):
    number = {name: i for i, name in enumerate(names())}
    stop = softmax(table[number["."]])[number[END]]
    print(f"  probability of the end token after “.”: {100 * stop:.1f}%")
    answers = [reply(table, seed) for seed in range(20)]
    for text, ended in answers[1:4]:
        print(f"  {text.strip()!r}", "(stopped)" if ended else "(did not stop)")
    print(f"  {sum(ended for _, ended in answers)} of 20 replies end by themselves")`,
      data: ["tiny_text"],
      parts: [
        {
          title: "One conversation, one text",
          say: "A model reads one row of tokens. `role` says who wrote a message, and `words` is its list of tokens. `start` holds the mark of the role. `after` holds the end token after an answer, and nothing after a question. What joins the row?",
          code: `def chat_tokens(messages):
    tokens = []
    for role, words in messages:
        start = ["<" + role + ">"]
        after = []
        if role == ASSISTANT:
            after = [END]
        tokens = tokens + ___
    return tokens
`,
          fill: ["start + words + after"],
          tests: [
            { why: "A question and its answer become one row, with the end token after the answer", call: `chat_tokens([("user", ["Hi", "?"]), ("assistant", ["Hello", "."])])`, want: `["<user>", "Hi", "?", "<assistant>", "Hello", ".", "<end>"]` },
            { why: "Two answers get two end tokens", call: `chat_tokens([("assistant", ["A"]), ("assistant", ["B"])])`, want: `["<assistant>", "A", "<end>", "<assistant>", "B", "<end>"]` },
          ],
          hint: "First the mark of the role, then the words, then what comes after them.",
          python: [
            { code: "for role, words in messages:", means: "Each message is a pair, so two names get the two parts." },
            { code: `"<" + role + ">"`, means: "`+` puts texts together." },
            { code: "tokens + …", means: "`+` also joins two lists into one." },
          ],
        },
        {
          title: "What counts for the loss",
          say: "The model learns only where a token counts. `answer` is True for a message of the assistant. There is one True or False for each token of the row: first the mark, then each word, then the end token. Which tokens count?",
          code: `def counted(messages):
    counts = []
    for role, words in messages:
        answer = role == ASSISTANT
        counts.append(False)
        for word in words:
            counts.append(___)
        if answer:
            counts.append(___)
    return counts
`,
          fill: ["answer", "True"],
          tests: [
            { why: "The row of the first part: only “Hello”, “.” and the end token count", call: `counted([("user", ["Hi", "?"]), ("assistant", ["Hello", "."])])`, want: "[False, False, False, False, True, True, True]" },
            { why: "A question alone has nothing to learn", call: `counted([("user", ["Hi"])])`, want: "[False, False]" },
          ],
          hint: "A word counts when the assistant wrote it. Must the model learn to write the end token?",
          python: [
            { code: "counts.append(False)", means: "`append` adds one entry at the end of the list. This one is for the mark." },
            { code: "answer = role == ASSISTANT", means: "`==` compares. `answer` is then True or False." },
            { code: "False", means: "Python writes yes and no as True and False, with a capital letter." },
          ],
        },
        {
          title: "Which answer is preferred?",
          say: "A reward model gives each answer a score. `a` and `b` are e to the power of each score, as in softmax. How likely is it that people prefer the first answer?",
          code: `def preferred(score_a, score_b):
    a = exp(score_a)
    b = exp(score_b)
    return ___
`,
          fill: ["a / (a + b)"],
          tests: [
            { why: "Your numbers by hand: the scores 2 and 1", call: "preferred(2, 1)", want: "0.7311", near: 0.001 },
            { why: "The same score: nobody can say", call: "preferred(1, 1)", want: "0.5", near: 0.001 },
            { why: "Only the difference counts: 12 and 11 give the same as 2 and 1", call: "preferred(12, 11)", want: "0.7311", near: 0.001 },
            { why: "A higher score for the second answer", call: "preferred(0, 2)", want: "0.1192", near: 0.001 },
          ],
          hint: "It is softmax with two entries: the number of the first one, divided by both.",
          python: [{ code: "exp(score_a)", means: "`exp(x)` is e to the power x." }],
        },
        {
          title: "One try and its check",
          say: "The model tried the token at position `tried`, and code checked it. `passed` is 1 for a pass and 0 for a fail. `wanted` is 1 for the tried token, and `p` is its probability. SFT uses this function too: a wanted token is like a try that always passes. By how much does the logit go down, before the learning rate?",
          code: `def after_try(logits, tried, passed, rate):
    probs = softmax(logits)
    new = []
    for token, p in enumerate(probs):
        wanted = 0
        if token == tried:
            wanted = 1
        change = ___
        new.append(logits[token] - rate * change)
    return new
`,
          fill: ["passed * (p - wanted)"],
          tests: [
            { why: "The try passes: the same step as by hand, 1.335, 1.755 and −0.09", call: "after_try([2, 1, 0], 1, 1, 1)", want: "[1.335, 1.755, -0.09]", near: 0.001 },
            { why: "The try fails: nothing changes", call: "after_try([2, 1, 0], 0, 0, 1)", want: "[2, 1, 0]", near: 0.001 },
            { why: "Half the learning rate moves half as far", call: "after_try([2, 1, 0], 1, 1, 0.5)", want: "[1.6675, 1.3775, -0.045]", near: 0.001 },
          ],
          hint: "Take probability minus wanted, as in the last lesson. A try that fails must change nothing.",
          python: [{ code: "passed * (…)", means: "Times 0 gives 0, and times 1 keeps the number." }],
        },
      ],
      play: `table = pretrained(1000)
print("trained on plain text only:")
report(table)
pairs = examples(chat_tokens, counted)
fine_tune(table, pairs, after_try, 30)
print("after 30 epochs through", len(CHATS), "conversations,", len(pairs), "tokens that count:")
report(table)`,
      tries: {
        say: "Change one thing, and see what the table learns.",
        lines: [
          { name: "The end token does not count", code: `table = pretrained(1000)
number = {name: i for i, name in enumerate(names())}
pairs = [(now, after) for now, after in examples(chat_tokens, counted) if after != number[END]]
fine_tune(table, pairs, after_try, 30)
report(table)` },
          { name: "Only one epoch", code: `table = pretrained(1000)
fine_tune(table, examples(chat_tokens, counted), after_try, 1)
report(table)` },
        ],
      },
      starter: `def chat_tokens(messages):
    # one row: for each message its mark, its words, and the end token after an answer
    return []

def counted(messages):
    # one True or False for each token of that row
    return []

def preferred(score_a, score_b):
    # the probability that people prefer the first answer
    return 0

def after_try(logits, tried, passed, rate):
    # a passed try moves the logits like a training step
    return logits
`,
      tests: [
        { why: "One row from a question and an answer", call: `chat_tokens([("user", ["Hi"]), ("assistant", ["Ok"])])`, want: `["<user>", "Hi", "<assistant>", "Ok", "<end>"]` },
        { why: "Only the answer and its end token count", call: `counted([("user", ["Hi"]), ("assistant", ["Ok"])])`, want: "[False, False, False, True, True]" },
        { why: "The scores 2 and 1", call: "preferred(2, 1)", want: "0.7311", near: 0.001 },
        { why: "A passed try", call: "after_try([2, 1, 0], 1, 1, 1)", want: "[1.335, 1.755, -0.09]", near: 0.001 },
        { why: "A failed try", call: "after_try([2, 1, 0], 0, 0, 1)", want: "[2, 1, 0]", near: 0.001 },
      ],
      hints: [
        "`chat_tokens` and `counted` go through the messages in the same order, and both add one entry for each token.",
        "`preferred` is softmax with two scores. `after_try` is the step of the last lesson, times `passed`.",
      ],
      solution: `def chat_tokens(messages):
    tokens = []
    for role, words in messages:
        after = []
        if role == ASSISTANT:
            after = [END]
        tokens = tokens + ["<" + role + ">"] + words + after
    return tokens

def counted(messages):
    counts = []
    for role, words in messages:
        answer = role == ASSISTANT
        counts.append(False)
        for word in words:
            counts.append(answer)
        if answer:
            counts.append(True)
    return counts

def preferred(score_a, score_b):
    a, b = exp(score_a), exp(score_b)
    return a / (a + b)

def after_try(logits, tried, passed, rate):
    new = []
    for token, p in enumerate(softmax(logits)):
        wanted = 1 if token == tried else 0
        new.append(logits[token] - rate * passed * (p - wanted))
    return new
`,
      then: [
        `On plain text, ${build.ends_before} of 20 replies end by themselves. After 30 [[epoch|epochs]] through the conversations, ${build.ends_after} of 20 do.`,
        "The few early endings are chance. Many rows of the table were never trained, so any token can come, the end token too.",
        "The replies are still nonsense. The table sees only the token before, so it can learn where to stop, and not what to say.",
        `When the end token does not count, ${build.tries[0]} of 20 replies end. The model learns to stop only from the end tokens that count.`,
      ],
      own: {
        say: "See what a chat template does, with a small model on your own computer.",
        steps: [
          { say: "Get the model in Ollama.", code: { name: "the command", text: "ollama pull qwen3.5:2b" } },
          { say: "Save this code as `template.py`. It sends one question as bare text, and then inside the template. The template also holds the switch for the thinking.", code: { name: "the code", text: OWN_TEMPLATE, python: true } },
          { say: "Run it, and read both replies. Then change the question.", code: { name: "the command", text: "python3 template.py" } },
        ],
        then: `We sent ${data.totals.own.of} questions both ways. With the template, each reply began as a normal reply. With the bare question, ${data.totals.own.bare_think} of ${data.totals.own.of} began with “<think>”: the thinking was part of the reply. The other ${data.totals.own.of - data.totals.own.bare_think} did not. So your question may show no difference.`,
      },
    },
  ],
  links: [
    { title: "Deep Dive into LLMs like ChatGPT", from: "Andrej Karpathy", url: "https://www.youtube.com/watch?v=7xTGNNLPyMI", type: "Video", length: "medium, a long talk", why: "The whole way from a base model to an assistant.", part: "From 0:59:23 (post-training) to 3:09:39. The RLHF part starts at 2:48:26", ask: "Why does a base model not answer you?" },
    { title: "RLHF Book, training overview and instruction tuning", from: "Nathan Lambert", url: "https://rlhfbook.com/c/04-instruction-tuning", type: "Article", length: "medium, 30 min", why: "Chat templates, what counts for the loss, and recipes of real models.", part: "Chat templates and prompt masking", ask: "Which tokens count in instruction tuning?" },
    { title: "Illustrating Reinforcement Learning from Human Feedback", from: "Hugging Face", url: "https://huggingface.co/blog/rlhf", type: "Article", length: "easy, 15 min", why: "The reward model and the loop, in pictures.", part: "The three parts: pretraining, reward model, fine-tuning", ask: "What does the reward model learn from?" },
    { title: "Towards Understanding Sycophancy in Language Models", from: "Sharma and others", url: "https://arxiv.org/abs/2310.13548", type: "Paper", length: "hard, 30 min", why: "Tests of assistants that give up a right answer.", part: "The summary and the “Are you sure?” test", ask: "How much can preference data explain?" },
  ],
  sources: [
    { title: "Training language models to follow instructions with human feedback", from: "Ouyang and others, OpenAI", url: "https://arxiv.org/abs/2203.02155", year: 2022, backs: "SFT on answers that people wrote, a reward model, and reinforcement learning on it." },
    { title: "Direct Preference Optimization", from: "Rafailov and others", url: "https://arxiv.org/abs/2305.18290", year: 2023, backs: "Preference training without a reward model." },
    { title: "Monitoring Reasoning Models for Misbehavior", from: "Baker and others, OpenAI", url: "https://arxiv.org/abs/2503.11926", year: 2025, backs: "A real case of reward hacking." },
    { title: "Fine-tuning Aligned Language Models Compromises Safety", from: "Qi and others", url: "https://arxiv.org/abs/2310.03693", year: 2023, backs: "Fine-tuning can weaken what a model refuses, also with harmless data." },
    { title: "2 OLMo 2 Furious", from: "OLMo team, Ai2", url: "https://arxiv.org/abs/2501.00656", year: 2025, backs: "Training on checked tries (RLVR), a model that judged the preference data, and a safety score that fell." },
    { title: "Does Fine-Tuning LLMs on New Knowledge Encourage Hallucinations?", from: "Gekhman and others", url: "https://arxiv.org/abs/2405.05904", year: 2024, backs: "New facts are learned slowly by fine-tuning." },
  ],
};
