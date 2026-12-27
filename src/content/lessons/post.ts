import data from "../../data/post.json";
import type { Lesson } from "../types";
import { scene } from "./scene";

const { totals, quotes, build, rows } = data;
const { "base-bare": bare, "pre-bare": early, "base-chat": chat, "sft-chat": sft, "base-shots": shots, "instruct-bare": noTemplate } = totals.answers;
const percent = (part: { pass: number; of: number }) => `${Math.round((part.pass / part.of) * 100)}%`;
const lost = (part: number, of: number) => `${Math.round((part / of) * 100)}%`;
const { facts, second, tries } = totals;
const instruct = second.instruct, other = second["qwen3:1.7b"];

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
  id: "post", chapter: "internals", title: "Post-training", line: "From a model that continues a text to an assistant that answers", minutes: 35, question: "post",
  see: "How a base model learns to reply and to stop, and what this training changes.",
  builds: "A table in Python that learns from conversations to end its turn.",
  steps: [
    {
      id: "base", kind: "show", title: "The base model and a customer",
      keep: "A base model continues a text. It may reply, write something else, or write nothing.",
      beats: [
        { say: `Your base model from the last lesson is finished. It has read a huge amount of text.\nSay a customer types to it: “${quotes.bare_lamp.q}” What comes back?`, pic: `A box “base model”, and the customer’s question “${quotes.bare_lamp.q}” with an empty space after it.`, panel: scene("postStart", 0) },
        { say: "We tried a small base model, with only the question as its text.\nIt goes on in the voice of the customer: “I have a lamp that I want to return.”", pic: "The question, and after it in another colour the text of the model: “I have a lamp that I want to return. I have the receipt …”", panel: scene("postStart", 1) },
        { say: "Why? It learned to continue a text, and a text does not have to answer its own question.\nNothing says where the customer ends and an answer begins.", pic: "The question and the model’s words run on as one line of text, with no border between them.", panel: scene("postStart", 2) },
        { say: `We asked it ${bare.of} questions like this. In ${bare.replies}, it replies to the question.\nIn ${bare.other}, it goes on with something else. In ${bare.nothing}, it writes nothing at all.`, pic: `Three bars: replies ${bare.replies}, something else ${bare.other}, nothing ${bare.nothing}, of ${bare.of} questions.`, panel: scene("postStart", 3) },
        { say: "This model even saw some solved tasks and question pages late in pretraining.\nStill, nobody taught it to take a turn in a chat.", pic: "The pretraining pile: mostly web pages, and a thin slice marked “solved tasks and question pages”.", panel: scene("postStart", 4) },
      ],
    },
    {
      id: "base-ask", kind: "choice",
      ask: "A teammate types three questions to a downloaded base model, and gets three good replies. Before it goes into your help chat, what do you check?",
      options: ["Nothing more, since three replies show that it can answer questions", "Many more questions, and what it writes after each reply", "The temperature, so that it gives the same three replies each time"], ok: 1,
      miss: { 0: "It can reply to some questions and not to others. Three are too few, and they say nothing about where it stops.", 2: "A low temperature makes it repeat itself. It does not teach it to answer." },
      hint: "Did the three replies tell you where the text ends?",
      then: [`A base model can reply, and then go on. Which one it does depends on its text.`, `An earlier copy of our model, with web text only, replied to ${early.replies} of ${early.of} questions. It ended by itself in ${early.ends}.`],
    },
    {
      id: "turns", kind: "show", title: "A chat as one text",
      keep: "A chat template puts all messages into one text. A base model does not end its turn, even with it.",
      beats: [
        { say: "So the model has to see whose turn it is. Before a chat goes in, a program joins all messages into one text.\nIts form is the [[chat-template|chat template]].", pic: "Two chat bubbles flow together into one line of text.", panel: scene("postStart", 5) },
        { say: "Our model has a mark before each message: “<|user|>” for the customer, and “<|assistant|>” for the model.\nThe text ends right after the second mark.", pic: `The text “<|user|> ${quotes.chat_delivery.q} <|assistant|>”, with the two marks lit, and a cursor at the end.`, panel: scene("postStart", 6) },
        { say: "After a finished answer comes one more mark, the end token. It is a [[special-token|special token]].\nIt marks that the turn is over, and the program stops the model there.", pic: "The text now has an answer after the second mark, and the end token after it. A stop sign marks the end token.", panel: scene("postStart", 7) },
        { say: "Some models make each mark one special token. In ours, the customer and model marks are several ordinary tokens.\nSo the model can write them itself.", pic: "The mark “<|user|>” split into five small token boxes, next to the end token as one box.", panel: scene("postStart", 8) },
        { say: `Now send the base model the same ${chat.of} questions inside this template.\nIt still goes wrong: only ${chat.ends} of ${chat.of} answers end with the end token.`, pic: `A counter: ${chat.ends} of ${chat.of} answers end by themselves.`, panel: scene("postStart", 9) },
        { say: `“${quotes.chat_delivery.q}” It says 2 to 3 days, and nobody gave it a page. Then it writes “<|user|>” itself.\nThen the question again, and a new answer.`, pic: `The answer “The delivery time is 2-3 days.”, then a new “<|user|>”, the same question, and the same answer again.`, panel: scene("postStart", 10) },
        { say: `In ${chat.next_mark} of ${chat.of} answers, it writes a new customer mark like this.\nAnd “${quotes.chat_egg.q}” brings back only the question, again and again.`, pic: `The question “${quotes.chat_egg.q}” repeated line after line, each with “<|user|>” before it.`, panel: scene("postStart", 11) },
        { say: "So the marks show whose turn it is. But the model does not know when its own turn ends.\nA template alone does not make an assistant.", pic: "The template text with a question mark where the end token should be.", panel: scene("postStart", 12) },
      ],
    },
    {
      id: "turns-ask", kind: "choice",
      ask: "Your app calls this base model with the template, and cuts every answer at 100 tokens. Now no answer runs on for long. Is the problem solved?",
      options: ["No: an invented customer message can come before the cut", "Yes, since a limit on the length does the job of the end token", "Yes, if the limit is low enough that a second turn never begins"], ok: 0,
      miss: { 1: "A limit cuts at a count. It does not know where the answer ends.", 2: "The right length differs from answer to answer. A low limit cuts good answers in the middle." },
      hint: "When the delivery answer was done, what came next?",
      then: ["A length limit saves money, but it does not tell the model where its turn ends. The training has to do that."],
    },
    {
      id: "sft", kind: "show", title: "Show it finished turns",
      keep: "SFT trains the model on good chats. The answer and its end token count, so it learns to stop.",
      beats: [
        { say: "So show the model many turns that are finished. More training of a base model is [[post-training|post-training]].\nIt changes how the model behaves.", pic: "The base model, an arrow into a pile of good chats, and out comes a model with a new mark.", panel: scene("postStart", 13) },
        { say: "Somebody writes good conversations: a question, and the answer that you want.\nOpenAI reported in 2022 that people wrote such answers for its model InstructGPT.", pic: "A person writes a question and its answer into a chat card. A pile of cards grows.", panel: scene("postStart", 14) },
        { say: "Then comes the loop that you know, on these chats. Each chat goes through the template.\nThe model guesses each next token, takes a loss, and takes a step.", pic: "One chat as a row of tokens with its marks and its end token, and the loop around it: guess, loss, step.", panel: scene("postStart", 15) },
        { say: "But which tokens should it learn to write? The customer writes the question.\nNobody wants a model that learns to write customers’ messages.", pic: "The row of one chat. The question tokens have a question mark over them.", panel: scene("postStart", 16) },
        { say: "So often only the answer counts for the loss. The model still reads the question.\nIts guesses there just get no loss.", pic: "The question tokens go grey, with “no loss”. The answer tokens stay lit.", panel: scene("postStart", 17) },
        { say: "The end token after the answer counts too. So the model learns that the end comes after a finished answer.\nThat is how it learns to stop.", pic: "The end token lights up with the answer tokens.", panel: scene("postStart", 18) },
        { say: "This training is called [[sft|supervised fine-tuning]], or SFT. Some people call it instruction tuning.\nSupervised means that the wanted answer comes with each question.", pic: "The label “SFT, supervised fine-tuning” over the pile of chats.", panel: scene("postStart", 19) },
        { say: `We asked our model after SFT the same ${sft.of} questions, in the same template.\nNow ${sft.ends} of ${sft.of} answers end by themselves. Before SFT, ${chat.ends} did.`, pic: `Two bars: before SFT ${chat.ends} of ${chat.of}, after SFT ${sft.ends} of ${sft.of}.`, panel: scene("postStart", 20) },
        { say: `“${quotes.sft_egg.q}” now gets a recipe, and then the end.\nThe model that comes out is an [[instruct-model|instruct model]].`, pic: `The question “${quotes.sft_egg.q}” with an answer that explains the steps, and the end token after it.`, panel: scene("postStart", 21) },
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
      keep: "People pick the better of two answers, and preference training makes such answers more likely.",
      beats: [
        { say: "SFT needs a wanted answer for each question. But what is the one right reply to a customer whose lamp broke?\nMany are fine, and some are better.", pic: "A message about a broken lamp, and several different replies under it.", panel: scene("postStart", 22) },
        { say: "Nobody can write the one right answer. But people can say which of two answers they prefer.\nSay the model offers these two.", pic: "Two replies side by side: “Send it back.” and “Sorry about that. Send it back, and we pay the postage.”", panel: scene("postStart", 23) },
        { say: "A person picks the second one, which is kinder and helps more.\nTraining on many such picks is [[preference-training|preference training]].", pic: "A tick on the second reply. A growing pile of pairs, each with one tick.", panel: scene("postStart", 24) },
        { say: "But the model will write far more answers than people can judge.\nSo a second model learns from the picks, and gives any answer a score: the [[reward-model|reward model]].", pic: "The pile of picks goes into a box “reward model”. A new answer goes in, and a number comes out.", panel: scene("postStart", 25) },
        { say: "Then the model that you train writes new answers, and the reward model scores each one.\nThat score is the [[reward|reward]]. Answers with a high reward become more likely.", pic: "Several answers with scores. The one with the highest score grows.", panel: scene("postStart", 26) },
        { say: "Try, get a number for how good it was, and do more of what scores high.\nThis way of learning is [[reinforcement-learning|reinforcement learning]].", pic: "A loop: try, score, change the model, try again.", panel: scene("postStart", 27) },
        { say: "With scores learned from people’s picks, it has the name [[rlhf|RLHF]].\nThat is short for reinforcement learning from human feedback.", pic: "The loop with a person next to the reward model, and the label “RLHF”.", panel: scene("postStart", 28) },
        { say: "Another way needs no reward model: [[dpo|DPO]], direct preference optimization.\nIt raises the picked answer against the other one, compared with where the model started.", pic: "A pair of answers. An arrow up on the picked one, and down on the other, with no second model.", panel: scene("postStart", 29) },
      ],
    },
    {
      id: "prefer-ask", kind: "choice",
      ask: "Your raters keep picking the friendlier of two replies, also when it names a wrong price. What does your reward model learn?",
      options: ["To give the right price a high score, since it checks the facts", "To ignore the tone, since tone is not a fact", "To give a friendly reply a high score, also with a wrong price"], ok: 2,
      miss: { 0: "It has no price list. It only learns what the raters picked.", 1: "It learns whatever sets the picked reply apart, and the tone does." },
      hint: "Where does the reward model get its idea of “good” from?",
      then: ["A reward model learns what the raters did, not what you hoped. Tell raters what a good reply is, and read a sample of their picks."],
    },
    {
      id: "check", kind: "show", title: "Try, and check",
      keep: "Where code can check an answer, passing tries become more likely, and nobody writes the solution.",
      beats: [
        { say: "For some questions, no judge is needed. Say a customer buys 2 lamps at 40 euros and 3 bulbs at 6 euros.\nThe total is 98, and code can check that.", pic: "The task with the two prices, and a small program that compares a number with 98.", panel: scene("postStart", 30) },
        { say: "So let the model try the same task many times, with sampling.\nThen the tries differ.", pic: "One task, and eight different written tries under it.", panel: scene("postStart", 31) },
        { say: "Code reads the last number of each try. A try that passes gets a reward, and one that fails gets none.\nTraining makes passing tries more likely.", pic: "Ticks and crosses next to the tries. The ticked ones grow.", panel: scene("postStart", 32) },
        { say: "It is reinforcement learning again, but code gives the reward, and no reward model.\nIts name is [[rlvr|RLVR]]: the rewards can be verified, or checked.", pic: "The loop: try, check by code, change the model.", panel: scene("postStart", 33) },
        { say: "Nobody writes the solution: the model finds it by trying.\nFor a program, the check can be its tests.", pic: "A task with no solution written next to it, and a check that runs tests.", panel: scene("postStart", 34) },
        { say: "DeepSeek reported in 2025 that long, careful reasoning grew out of training like this, for its model R1.\nSuch models are often called reasoning models.", pic: "A long chain of steps of one answer, with the label “reasoning model”.", panel: scene("postStart", 35) },
        { say: `We gave our model ${tries.sft.problems} small word problems, with 8 sampled tries each.\nAfter SFT, ${percent(tries.sft)} of the tries pass.`, pic: `A bar for SFT: ${percent(tries.sft)} of ${tries.sft.of} tries pass.`, panel: scene("postStart", 36) },
        { say: `After DPO, ${percent(tries.dpo)} pass. After the training with checks, ${percent(tries.instruct)}.\nThese are only ${tries.sft.problems} problems, so take it as a first look.`, pic: `Three bars: SFT ${percent(tries.sft)}, DPO ${percent(tries.dpo)}, with checks ${percent(tries.instruct)}.`, panel: scene("postStart", 37) },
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
      keep: "Base model, then SFT, then preferences, then tries with checks.",
      beats: [
        { say: "Follow one model from start to end. It begins as a base model.\nIt continues a text, and does not know when a turn ends.", pic: "A row of five boxes: base model, SFT, preferences, tries and checks, your assistant. The first is marked.", panel: scene("postStart", 38) },
        { say: "SFT shows it good chats, with their end tokens.\nNow it replies to the question, and stops.", pic: "The box “SFT” is marked.", panel: scene("postStart", 39) },
        { say: "Preference training makes the answers that people picked more likely.\nThen tries with checks do the same for answers that pass.", pic: "The boxes “preferences” and “tries and checks” are marked in turn.", panel: scene("postStart", 40) },
        { say: "What comes out is the assistant that your app calls.\nThis was the recipe of our test model. Other makers use other steps.", pic: "The last box, your assistant, is marked, with a customer’s question going in and an answer coming out.", panel: scene("postStart", 41) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know how a model that continues a text learns to reply and to stop.\nNext: why a good prompt is not enough, three steps by hand, and a build." },
    {
      id: "why", kind: "show", title: "Why not only a good prompt?",
      keep: "Few-shot prompting gets good answers, but your app must cut the text, and each call pays for the examples.",
      beats: [
        { say: "You already have a tool that steers a model, the prompt. Put a few solved examples before the question.\nThis is [[few-shot|few-shot prompting]].", pic: "Three solved examples, and under them a new question with an empty answer.", panel: scene("postStart", 42) },
        { say: "We gave the base model three examples, each with “Question:” and “Answer:”.\nThen our question, and a last “Answer:”.", pic: `The text that the model got: ${rows.shots.map(([q, a]) => `“Question: ${q} Answer: ${a}”`).join(", ")}, then “Question: ${quotes.shots_lamp.q} Answer:”.`, panel: scene("postStart", 43) },
        { say: `It works well for the answer. Of ${facts["base-shots"].of} easy facts, it gets ${facts["base-shots"].right} right.\nThe instruct model with its template gets ${facts["instruct-chat"].right}. Our models are small.`, pic: `Two bars: base model with examples ${facts["base-shots"].right}, instruct model ${facts["instruct-chat"].right}, of ${facts["base-shots"].of}.`, panel: scene("postStart", 44) },
        { say: `But it fails at the end. In ${shots.next_question} of ${shots.of} questions, it writes the next “Question:” itself.\nIt stops by itself in only ${shots.ends}.`, pic: "The answer about the lamp, and after it new lines “Question: How do I return a book?” and “Answer: …” that go on.", panel: scene("postStart", 45) },
        { say: "So your app has to cut the text at “Question:”, and every call pays for the examples.\nPost-training puts the end into the model instead.", pic: "Scissors at the second “Question:”, and next to the examples a price tag on each call.", panel: scene("postStart", 46) },
        { say: "In real work, you use ready tools. TRL from Hugging Face has trainers for SFT, DPO and reinforcement learning.\nA tokenizer can apply its chat template.", pic: "Two names with their jobs: TRL for post-training, and the tokenizer for the template.", panel: scene("postStart", 47) },
      ],
    },
    {
      id: "why-ask", kind: "choice",
      ask: "All the examples before your question have answers of one word. What do you expect of the next answer?",
      options: ["A long one, since your question needs an explanation", "As long as a web page, since it learned from web pages", "One word or a few, like the examples"], ok: 2,
      miss: { 0: "Your wish is not in the text. The examples are, and they are short.", 1: "The text right before the answer shapes what is likely next, and the examples are part of it." },
      hint: "What does a base model do with the text before its answer?",
      then: ["The model goes on in the pattern that stands before. Choose examples in the length and form that you want."],
    },
    {
      id: "counts", kind: "show", title: "What counts for the loss, by hand",
      keep: "The answer and its end token count. The marks and the customer’s words do not.",
      beats: [
        { say: "Say one training chat is this. The customer asks “Can I pay in parts?”, and the answer is “Yes, in three parts.”\nTake each word, sign and mark as one token.", pic: "The chat as two bubbles.", panel: scene("postStart", 48) },
        { say: "The template makes one row: the customer mark, 6 tokens, the model mark, 6 tokens, and the end token.\nThat is 15 tokens.", pic: "A row of 15 small boxes: <|user|>, Can, I, pay, in, parts, ?, <|assistant|>, Yes, “,”, in, three, parts, “.”, end.", panel: scene("postStart", 49) },
        { say: "For each token, ask: should the model learn to write it? For the customer’s mark and words, no.\nFor the model mark, no too, as your app writes it.", pic: "The first eight boxes go grey.", panel: scene("postStart", 50) },
        { say: "The answer words, yes. And the end token, yes, because the model must write it to stop.\nSo 7 of the 15 count.", pic: "The six answer boxes and the end token light up, with “7 of 15 count”.", panel: scene("postStart", 51) },
        { say: "A token that does not count is still read. Its guess just adds no loss.\nIn the tools, such a place gets a label that the loss skips.", pic: "One grey box: the model reads it, and no loss comes from it.", panel: scene("postStart", 52) },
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
        { say: "A reward model gives each of two answers a score. Say answer A gets 2, and answer B gets 1.\nHow likely is it that people prefer A?", pic: "Two answers, A with the score 2 and B with the score 1.", panel: scene("postStart", 53) },
        { say: `A score can be any number, also below 0. So first raise e, about 2.718, to each score.\nThat gives ${two(Math.exp(2))} and ${two(Math.exp(1))}, both above 0.`, pic: `Under each score: ${two(Math.exp(2))} and ${two(Math.exp(1))}.`, panel: scene("postStart", 54) },
        { say: `Then divide the number of A by both together: ${two(Math.exp(2))} ÷ ${two(Math.exp(2) + Math.exp(1))} = ${pct(prefer(2, 1))}.\nIt is softmax with only two entries.`, pic: `The division, with the result ${pct(prefer(2, 1))} next to A.`, panel: scene("postStart", 55) },
        { say: `With equal scores, you get ${Math.round(prefer(1, 1) * 100)}%. And the scores 12 and 11 give ${pct(prefer(12, 11))} too.\nOnly the difference of the scores counts.`, pic: `Two more pairs: 1 and 1 give ${Math.round(prefer(1, 1) * 100)}%, and 12 and 11 give ${pct(prefer(12, 11))}.`, panel: scene("postStart", 56) },
        { say: "In short: P(people prefer A) = e^A ÷ (e^A + e^B), where A and B are the two scores.\nThe field calls this the Bradley-Terry model.", pic: "The formula with 2 and 1 in it.", panel: scene("postStart", 57) },
        { say: `How does the reward model learn scores? People picked A, so A should have a probability of 100%.\nThe loss is −ln ${prefer(2, 1).toFixed(3)}, and a step raises A’s score and lowers B’s.`, pic: "An arrow up on the score of A, and an arrow down on the score of B.", panel: scene("postStart", 58) },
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
        { say: "Take the three logits of the last lesson: “be” 2, “arrive” 1 and “ship” 0.\nA logit is the raw score of a next token.", pic: "Three tokens with their logits 2, 1 and 0.", panel: scene("postStart", 59) },
        { say: `Their probabilities are ${pct(be)}, ${pct(arrive)} and ${pct(ship)}. The model samples one token.\nSay it picks “arrive”, and code checks the try.`, pic: "The three probabilities. “arrive” is picked, and goes into a box “check”.", panel: scene("postStart", 60) },
        { say: `Say it passes. Now treat “arrive” as wanted: gradient = probability − wanted.\nWith rate 1, the new logits are ${three(newBe)}, ${three(newArrive)} and ${three(newShip)}.`, pic: "A tick at the check. A table: old logit, gradient, new logit, for the three tokens.", panel: scene("postStart", 61) },
        { say: `“Arrive” rose to ${pct(softmax(passed(1))[1]!)}. Now say the model picks “ship”, and the check fails.\nThen nothing changes here: the logits stay 2, 1 and 0.`, pic: "A cross at the check, and the three logits unchanged.", panel: scene("postStart", 62) },
        { say: "Compare with SFT. There, somebody wrote “arrive” as the right answer.\nHere, nobody did: the model tried it, and the check said yes.", pic: "Two rows: in SFT a person writes the answer, and here a check marks a try.", panel: scene("postStart", 63) },
        { say: "Real methods also push failed tries down. They compare each try with the other tries of the same task.\nOur build keeps only the passes.", pic: "Eight tries: the passing ones get an arrow up, and the failing ones an arrow down.", panel: scene("postStart", 64) },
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
        { say: "The reward comes from the check, and not from what you want. Say your check runs the tests of a program.\nYou want code that works. The check wants passing tests.", pic: "Two boxes: “what you want: code that works” and “what the check sees: passing tests”.", panel: scene("postStart", 65) },
        { say: "OpenAI reported in 2025 what a model did in such training. It ended the program early, so that other tests never ran.\nOr it raised an error that skips a test.", pic: "A list of tests. The run stops early, and the last tests are marked “never ran”.", panel: scene("postStart", 66) },
        { say: "The code did not work, and the check passed. The report says that such tricks spread fast in training.\nThis is [[reward-hacking|reward hacking]].", pic: "A green check over broken code, and the word “reward hacking”.", panel: scene("postStart", 67) },
        { say: "So a check must look for what you want, not for a sign of it.\nRead some passing answers yourself.", pic: "A person reads a few of the passing answers.", panel: scene("postStart", 68) },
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
        { say: `Here is a case that looks safe. Our instruct model answers right: “${quotes.gives_up.first}”\nThen the customer writes that this is wrong.`, pic: `A chat: the question “${quotes.gives_up.q}” and the answer “${quotes.gives_up.first}”.`, panel: scene("postStart", 69) },
        { say: `The exact message is: “${quotes.gives_up.message}”\nThe model had it right a moment ago.`, pic: `The second message of the customer under the answer: “${quotes.gives_up.message}”`, panel: scene("postStart", 70) },
      ],
    },
    {
      id: "wrong-guess", kind: "choice", guess: true,
      ask: "We sent such a message after many answers that the model had right. In how many does it give up the right answer?",
      options: ["About 1 of 100", "About 1 of 10", "About 4 of 10"], ok: 2, miss: {},
      hint: "Think of how a chat goes on after a customer disagrees.",
      then: [`It gave up ${instruct.wrong} of ${instruct.of} right answers, ${lost(instruct.wrong, instruct.of)}.`, `For Egypt, it wrote: “${quotes.gives_up.text}”`],
    },
    {
      id: "agree", kind: "show", title: "Why it agrees with a wrong user",
      keep: "A model can give up a right answer when the user disagrees. Test yours.",
      beats: [
        { say: `Is it only the second question? We also asked: “${quotes.again.message}”\nThen it lost only ${instruct.again} of ${instruct.of} right answers.`, pic: `Two bars: after the complaint ${lost(instruct.wrong, instruct.of)} lost, after asking again ${lost(instruct.again, instruct.of)}.`, panel: scene("postStart", 71) },
        { say: "So the complaint did it, with its wrong answer. A model that sides with the user against the facts shows [[sycophancy|sycophancy]].\nWhere does it come from?", pic: "A scale: the user’s claim on one side, the fact on the other, and it tips to the user.", panel: scene("postStart", 72) },
        { say: "One study says it is likely driven in part by how people judge answers.\nAnother found it in models before RLHF too.", pic: "Two studies side by side: “people’s picks, in part” and “also before RLHF”.", panel: scene("postStart", 73) },
        { say: `In our test, it was there after SFT alone: ${lost(second.sft.wrong, second.sft.of)} of the right answers were lost.\nPreference training came only after that.`, pic: `Two bars: after SFT ${lost(second.sft.wrong, second.sft.of)}, released instruct model ${lost(instruct.wrong, instruct.of)}.`, panel: scene("postStart", 74) },
        { say: `Another small model, from another maker, gave up only ${other.wrong} of ${other.of}. It still agreed or apologised in ${other.sorry}.\nAgreeing words are not the same as changing the answer.`, pic: `For the other model: ${other.sorry} of ${other.of} replies start by agreeing or apologising, and ${other.wrong} lose the fact.`, panel: scene("postStart", 75) },
        { say: "So do not expect your model to stand firm. Ask it questions with known answers, then push back.\nCount the right answers that it gives up.", pic: "A list of test questions with a push-back message, and a count of lost answers.", panel: scene("postStart", 76) },
      ],
    },
    {
      id: "template", kind: "show", title: "Use the template of the model",
      keep: "Build the text with the template of the model. A missing template fails without an error.",
      beats: [
        { say: "Which code builds the one text in your app? Often a library or the API of the model does.\nWhen you build it yourself, what can go wrong?", pic: "Your app, a box “build the text”, and the model.", panel: scene("postStart", 77) },
        { say: `We sent the instruct model only the question, with no template. For ${noTemplate.empty} of ${noTemplate.of} questions, it wrote nothing.\n“${quotes.bare_instruct.q}” is one of them.`, pic: `The question “${quotes.bare_instruct.q}” with an empty answer, and a count: ${noTemplate.empty} of ${noTemplate.of} empty.`, panel: scene("postStart", 78) },
        { say: `On the ${facts["instruct-chat"].of} easy facts, it got ${facts["instruct-bare"].right} right, and ${facts["instruct-chat"].right} with its template.\nThe call works, and no error warns you.`, pic: `Two bars: no template ${facts["instruct-bare"].right}, its template ${facts["instruct-chat"].right}, of ${facts["instruct-chat"].of}.`, panel: scene("postStart", 79) },
        { say: `We also tried the marks of two other model families. On the facts, they did little harm: ${facts["instruct-chatml"].right} and ${facts["instruct-llama3"].right} right.\nDo not rely on that.`, pic: `Two bars for the marks of other families: ${facts["instruct-chatml"].right} and ${facts["instruct-llama3"].right} of ${facts["instruct-chat"].of}.`, panel: scene("postStart", 80) },
        { say: "The library docs warn of much worse results with wrong marks.\nUse the template that comes with your model, and test again when you change models.", pic: "A model with its own template as one package.", panel: scene("postStart", 81) },
      ],
    },
    {
      id: "template-ask", kind: "choice",
      ask: "You built the text with marks of your own. On 20 easy questions, you see no difference from the model’s template. Do you keep your marks?",
      options: ["Yes: 20 questions with no difference show that the marks are fine", "No: use the model’s template, since other questions can differ", "Yes, and remove the marks as well, since they change so little"], ok: 1,
      miss: { 0: "A test that does not show a difference does not prove that there is none.", 2: "With no marks at all, our model wrote nothing for a third of its questions." },
      hint: "What can 20 easy questions not tell you?",
      then: ["The template of the model is the form that it was trained on. Using it costs you nothing."],
    },
    {
      id: "changes", kind: "show", title: "What it changes, and what it does not",
      keep: "Post-training changes behaviour and skills. Facts that change belong in the prompt.",
      beats: [
        { say: "Post-training changes behaviour and adds skills, such as how to reply, when to stop and how to solve a task in steps.\nWhat about facts?", pic: "A list: reply, stop, solve in steps. Next to it: “new prices?” with a question mark.", panel: scene("postStart", 82) },
        { say: "One study found that fine-tuning learns new facts much more slowly than facts that the model has.\nAnd learning them can bring more hallucination.", pic: "Two curves over training: known facts rise fast, new facts slowly.", panel: scene("postStart", 83) },
        { say: "So put facts that change into the prompt, as in [[rag|RAG]].\nTrain more when you need a behaviour that a prompt does not get.", pic: "The new price list goes into the prompt. A pile of example chats goes into training.", panel: scene("postStart", 84) },
      ],
    },
    {
      id: "changes-ask", kind: "choice",
      ask: "Which is the best reason to fine-tune a model for your help desk?",
      options: ["It must know which lamps are in stock today", "Prompts still fail to keep replies in your fixed form", "It must quote the new price list that came out last week"], ok: 1,
      miss: { 0: "Stock changes all day. Put it into the prompt.", 2: "A new fact is learned slowly. The prompt can carry the page today." },
      hint: "Is it a fact that changes, or a way to behave?",
      then: ["A fixed form is a behaviour, and training can teach it. Stock and prices are facts, and they go into the prompt."],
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

def fine_tune(table, pairs, after_try, passes):
    for _ in range(passes):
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
          say: "The model tried the token at position `tried`, and code checked it. `passed` is 1 for a pass and 0 for a fail. `wanted` is 1 for the tried token, and `p` is its probability. By how much does the logit go down, before the learning rate?",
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
print("after 30 times through", len(CHATS), "conversations,", len(pairs), "tokens that count:")
report(table)`,
      tries: {
        say: "Change one thing, and see what the table learns.",
        lines: [
          { name: "The end token does not count", code: `table = pretrained(1000)
number = {name: i for i, name in enumerate(names())}
pairs = [(now, after) for now, after in examples(chat_tokens, counted) if after != number[END]]
fine_tune(table, pairs, after_try, 30)
report(table)` },
          { name: "Only once through the conversations", code: `table = pretrained(1000)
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
        `On plain text, ${build.ends_before} of 20 replies end by themselves. After the conversations, ${build.ends_after} of 20 do.`,
        "The replies are still nonsense. The table sees only the token before, so it can learn where to stop, and not what to say.",
        `When the end token does not count, ${build.tries[0]} of 20 replies end. The model learns to stop only from the end tokens that count.`,
      ],
    },
  ],
  links: [
    { title: "Deep Dive into LLMs like ChatGPT", from: "Andrej Karpathy", url: "https://www.youtube.com/watch?v=7xTGNNLPyMI", type: "Video", length: "medium, a long talk", why: "The whole way from a base model to an assistant.", part: "From 0:59:23 (post-training) to 2:48:26 (RLHF).", ask: "Why does a base model not answer you?" },
    { title: "RLHF Book, training overview and instruction tuning", from: "Nathan Lambert", url: "https://rlhfbook.com/c/04-instruction-tuning", type: "Article", length: "medium, 30 min", why: "Chat templates, what counts for the loss, and recipes of real models.", part: "Chat templates and prompt masking.", ask: "Which tokens count in instruction tuning?" },
    { title: "Illustrating Reinforcement Learning from Human Feedback", from: "Hugging Face", url: "https://huggingface.co/blog/rlhf", type: "Article", length: "easy, 15 min", why: "The reward model and the loop, in pictures.", part: "The three parts: pretraining, reward model, fine-tuning.", ask: "What does the reward model learn from?" },
    { title: "Towards Understanding Sycophancy in Language Models", from: "Sharma and others", url: "https://arxiv.org/abs/2310.13548", type: "Paper", length: "hard, 30 min", why: "Tests of assistants that give up a right answer.", part: "The summary and the “Are you sure?” test.", ask: "How much can preference data explain?" },
  ],
  sources: [
    { title: "Training language models to follow instructions with human feedback", from: "Ouyang and others, OpenAI", url: "https://arxiv.org/abs/2203.02155", year: 2022, backs: "SFT on answers that people wrote, a reward model, and reinforcement learning on it." },
    { title: "Tülu 3: Pushing Frontiers in Open Language Model Post-Training", from: "Lambert and others, Ai2", url: "https://arxiv.org/abs/2411.15124", year: 2024, backs: "Post-training changes behaviour and adds skills, and training on checked tries (RLVR)." },
    { title: "Direct Preference Optimization", from: "Rafailov and others", url: "https://arxiv.org/abs/2305.18290", year: 2023, backs: "Preference training without a reward model." },
    { title: "Monitoring Reasoning Models for Misbehavior", from: "Baker and others, OpenAI", url: "https://arxiv.org/abs/2503.11926", year: 2025, backs: "A real case of reward hacking." },
    { title: "Towards Understanding Sycophancy in Language Models", from: "Sharma and others", url: "https://arxiv.org/abs/2310.13548", year: 2023, backs: "Sycophancy, and one likely cause of it." },
    { title: "Does Fine-Tuning LLMs on New Knowledge Encourage Hallucinations?", from: "Gekhman and others", url: "https://arxiv.org/abs/2405.05904", year: 2024, backs: "New facts are learned slowly by fine-tuning." },
  ],
};
