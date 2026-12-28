import type { Round } from "../types";

export const round: Round = [
  {
    ask: "The scan is bad. Half of the page is hard to read. What now?", ok: 1,
    options: [
      { text: "Ask the model for its best guess, and book it", why: "A guess looks like any other value. In our test, the model said “high” on wrong reads too." },
      { text: "Read it twice, and send it to a person when the reads differ", why: "Where one read is wrong and the other right, they differ. Then a person sees the page and decides." },
      { text: "Raise the temperature, so that the model tries more readings", why: "More random answers do not add what the scan lost. The page holds no new information." },
    ],
    strong: "I read it in two ways and compare. Where they differ, or a sum fails, a person looks at the page. If too many pages are bad, I fix the scanner.",
  },
  {
    ask: "A field is missing on the page. What does the model write?", ok: 2,
    options: [
      { text: "It writes null, since the instructions ask for that", why: "The instructions asked for it in our test, and most missing values were still filled." },
      { text: "It stops and asks you for the value", why: "A call gets one answer. The model has no way to ask you, and it usually fills the field." },
      { text: "Often something from the page that looks like it", why: "An order number can stand where an invoice number belongs, and both reads can agree on it." },
    ],
    strong: "Often it fills the field with something that looks right. So I allow null in the schema, and check values against my own data.",
  },
  {
    ask: "How many invoices do people have to check?", ok: 0,
    options: [
      { text: "It depends on the rule, and on what a wrong booking costs", why: "A stricter rule sends more to people, and books fewer wrong ones. The costs decide which rule pays." },
      { text: "As few as the share of values that the model gets wrong", why: "A person opens invoices, not values. One invoice holds many values." },
      { text: "None, when the model says it is sure of each value", why: "The word of the model about itself was no sign in our test." },
    ],
    strong: "I pick the rule by cost, and measure it on my own invoices. People also check a random part of the accepted ones.",
  },
];
