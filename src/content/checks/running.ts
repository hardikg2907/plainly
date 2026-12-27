import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
  { id: "running-1", ask: "You switch on thinking for your model. Now the first word that users see comes many seconds later. What do you change?", ok: 0, options: [
    o("Turn thinking off for the questions that don’t need it", "The model writes hidden tokens before the first word, one forward pass each."),
    o("Put the system prompt first, so that it can be reused", "The prompt did not change. The new wait is the hidden tokens that the model writes first."),
    o("Allow a shorter visible answer, so that it starts sooner", "That limit cuts the end. The hidden tokens still come before the first word."),
  ] },
  { id: "running-2", ask: "A teammate turns off the KV cache to save memory. What changes for long answers?", ok: 1, options: [
    o("They get worse, because the model forgets what it wrote", "The model reads the whole text again, so nothing is forgotten."),
    o("They stay the same, and take far longer to write", "Without the cache, every forward pass computes all earlier tokens again."),
    o("Nothing changes, as the model is stateless in any case", "The cache does not change the answer, but it saves a large part of the work."),
  ] },
  { id: "running-3", ask: "A 16-bit model takes 14 of the 16 GB of your GPU. Few chats run at once, and the others wait. How do you let more chats run?", ok: 2, options: [
    o("Move to a GPU with twice the cores and the same 16 GB", "More cores do not make room. Each chat still needs its cache in memory."),
    o("Run fewer chats in each batch, so that each one writes faster", "Each one then writes faster, but even more chats have to wait."),
    o("Load an 8-bit file of the model, and test its answers", "The parameters take about half the room, and the rest can hold more KV caches."),
  ] },
  { id: "running-4", ask: "Your own server keeps the KV cache. Each prompt starts with the user’s name, then 2,000 tokens of instructions. Answers start slowly. What do you change?", ok: 1, options: [
    o("Remove the name, so that every prompt is exactly the same", "The answer may need the name. It only has to stand after the instructions."),
    o("Put the instructions first, and the name after them", "Then the instructions are the same start for everybody, and can be reused."),
    o("Send the instructions with every second message to halve them", "Then the model does not see them in the other messages."),
  ] },
  { id: "running-5", ask: "The first request after a quiet night takes 8 seconds to start, and later ones 1 second. The prompts are alike. What is likely?", ok: 2, options: [
    o("The model got slower at decode during the night", "Decode writes after the start, and the wait here is before it."),
    o("The first prompt of a day has more tokens to read", "The prompts are alike, so their length does not explain it."),
    o("The model was unloaded, and had to be loaded again", "Loading the model is part of TTFT, and a warm model skips it."),
  ] },
  { id: "running-6", ask: "Your chats get longer all day. Which part of the memory of the model grows?", ok: 0, options: [
    o("The KV cache, which gets a key and a value for each token", "Each new token adds to the cache of its chat."),
    o("The parameters, which store what the users said", "The parameters do not change while a model answers."),
    o("The vocabulary, which adds the words of each chat", "The vocabulary is fixed when the tokenizer is made."),
  ] },
  { id: "running-7", ask: "A night job writes 10,000 summaries, and nobody waits for one of them. How do you run it?", ok: 1, options: [
    o("One summary at a time, so that each one is written fast", "Each one is fast, but the parameters are read again for each token of each summary."),
    o("Many in one batch, as far as their caches fit in memory", "One read serves all of them, so the whole job ends sooner."),
    o("All 10,000 in one batch, as the parameters are read once", "Each summary needs its own KV cache, and these do not all fit."),
  ] },
  { id: "running-8", ask: "A teammate moved your app to a 4-bit file. Ten questions passed. What do you answer?", ok: 2, options: [
    o("Ship it, because the answers to these questions are the same", "Ten questions are far too few to show a small loss."),
    o("Go back, because 4 bits always make answers much worse", "In our test the loss was small. It depends on the model and the task."),
    o("Test many more of our own questions on both files first", "Only a larger test on your task shows what is lost."),
  ] },
  { id: "running-9", ask: "A new machine has twice the processor cores, and the same memory bandwidth. What happens to decode for one chat?", ok: 0, options: [
    o("About the same speed, as it waits for memory", "Each token needs all parameters from memory, and that did not get faster."),
    o("Twice as fast, as there are twice as many cores", "Cores calculate, but decode for one chat mostly waits for reading."),
    o("Slower, because more cores read more parameters", "The same parameters are read, and more cores do not read them more often."),
  ] },
];
