import data from "../../data/training.json";
import type { Round } from "../types";

const near = data.build.never_seen[0]!, far = data.build.never_seen.at(-1)!;
const share = (row: { unseen: number; of: number }) => `${Math.round((row.unseen / row.of) * 100)}%`;

export const round: Round = [
  {
    ask: "So what does your model know about something that happened last week?",
    options: [
      { text: "A rough version of it, because it can work it out from older text about the same things", why: "It can write something that sounds likely. That is a guess, and not knowledge of last week." },
      { text: "Nothing from its pretraining, which stopped earlier, so my app puts the facts into the prompt", why: "Its pretraining text was collected before that. The prompt is how it gets newer facts." },
      { text: "What users told it in their chats, because it adds those facts to what it already knows", why: "A model does not learn while it answers. Its parameters stay as they are after training." },
    ],
    ok: 1,
    strong: "Its pretraining text ends at its knowledge cut-off, so last week is not in it. It can still write an answer that sounds sure. So my app finds the facts and puts them into the prompt.",
  },
  {
    ask: "Your training loss falls in every epoch. So the model is getting better, and all is well?",
    options: [
      { text: "Yes, if I keep the learning rate small, because then no single step can spoil what it learned", why: "A small rate does not stop overfitting. The model can learn the text by heart slowly too." },
      { text: "Not yet. I also need the validation loss, measured on text that it never trains on", why: "Only that text shows what the model does with something new." },
      { text: "Not yet. I train until the training loss stops falling, because then it has learned the text", why: "When the training loss stops, the model can be far past its best for new text." },
    ],
    ok: 1,
    strong: "The training loss only says how well it guesses text that it learned from. I measure the validation loss on text kept aside. When that one rises, the model overfits, and I keep the earlier model or add text.",
  },
  {
    ask: "Counting which token follows which is cheaper. Why train a model at all?",
    options: [
      { text: "Counting can’t give probabilities, and only a trained model can", why: "A count divided by the total of its row is a probability." },
      { text: "A model always has a smaller loss than counting, on any text", why: "On our small text, the better way of counting had a smaller loss than our transformer." },
      { text: "Most long groups are never seen, and shared parameters can help", why: "Counts know only what they saw. A model with shared parameters can learn from similar sentences." },
    ],
    ok: 2,
    strong: `With 1 token before, ${share(near)} of the positions in our test had a group never seen, and with 4 tokens, ${share(far)}. Shorter groups make counting strong. The hope of shared parameters is to use similar sentences, and that pays off with a lot of text.`,
  },
];
