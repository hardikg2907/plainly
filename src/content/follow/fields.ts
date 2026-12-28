import data from "../../data/fields.json";
import type { Round } from "../types";

const { sets, image, text } = data;

export const round: Round = [
  {
    ask: "The scan is bad. Half of the page is hard to read. What now?", ok: 1,
    options: [
      { text: "Ask the model for its best guess, and book it", why: "A guess looks like any other value. In our test, the model said “high” on wrong reads too." },
      { text: "Ask for a better scan, or send it to a person", why: `In our test, on ${sets.scan} bad scans, the text read was wrong on ${text.scansWrong}. The image read was right on ${sets.scan - image.scansWrong}.` },
      { text: "Raise the temperature, so that the model tries more readings", why: "More random answers do not add what the scan lost. The page holds no new information." },
    ],
    strong: "First I look at the page. If it is hard to read, I ask for a better scan, or a person reads it.",
  },
  {
    ask: "A field is missing on the page. What does the model write?", ok: 2,
    options: [
      { text: "It writes null, since the instructions ask for that", why: "The instructions asked for it in our test, and most missing values were still filled." },
      { text: "It stops and asks you for the value", why: "A call gets one answer. The model has no way to ask you, and it usually fills the field." },
      { text: "Often something from the page that looks like it", why: "An order number can stand where an invoice number belongs, and the date to pay by where the date belongs." },
    ],
    strong: "Often it fills the field with something that looks right. So I allow null, give look-alikes a field of their own, and check my own data.",
  },
  {
    ask: "How many invoices do people have to check?", ok: 0,
    options: [
      { text: "It depends on the checks, and on what a wrong booking costs", why: "A stricter check sends more to people. It pays when it stops enough wrong ones." },
      { text: "As few as the share of values that the model gets wrong", why: "A person opens invoices, not values. One invoice holds many values." },
      { text: "None, when the model says it is sure of each value", why: "The word of the model about itself was no sign in our test." },
    ],
    strong: "I choose checks by what they cost and what they stop. People also check a random part of the accepted ones.",
  },
];
