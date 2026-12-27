import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
  { id: "running-1", ask: "Your chat app shows nothing for 5 seconds, and then the text flows fast. Where do you look first?", ok: 0, options: [
    o("At what happens before the first token, such as a long prompt", "The wait is TTFT. It holds prefill, a queue and the load of the model."),
    o("At the decode speed, and pick a model that writes faster", "The text flows fast already, so decode is not the slow part."),
    o("At the limit for the answer, and allow fewer output tokens", "A shorter answer ends sooner, but it does not start sooner."),
  ] },
  { id: "running-2", ask: "A teammate turns off the KV cache to save memory. What changes for long answers?", ok: 1, options: [
    o("They get worse, because the model forgets what it wrote", "The model reads the whole text again, so nothing is forgotten."),
    o("They stay the same, and take far longer to write", "Without the cache, every forward pass computes all earlier tokens again."),
    o("Nothing changes, as the model is stateless in any case", "The cache does not change the answer, but it saves a large part of the work."),
  ] },
  { id: "running-3", ask: "A model has 13 billion parameters with 8 bits each. About how much memory do the parameters take?", ok: 2, options: [
    o("About 26 GB, as each number takes 2 bytes", "8 bits are 1 byte. 2 bytes are 16 bits."),
    o("About 104 GB, as each number takes 8 bytes", "8 is the number of bits, and not of bytes."),
    o("About 13 GB, as each number takes 1 byte", "13 billion × 1 byte = 13 GB, and a real file is a little larger."),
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
