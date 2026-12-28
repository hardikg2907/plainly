import type { Round } from "../types";

export const round: Round = [
  {
    ask: "The JSON is valid, and the price in it is wrong. What now?", ok: 2,
    options: [
      { text: "Make the schema stricter, with the price as a number", why: "The wrong price is a number already. A schema knows the type, and not what was paid." },
      { text: "Ask the model again and again until the price looks right", why: "Code can’t tell that a price looks right without knowing it. With the price known, no model is needed." },
      { text: "Compare it with our table, or take the price from there", why: "The shop knows what was paid. The check finds the wrong value, or the model is not asked at all." },
    ],
    strong: "A valid form says nothing about the value. I compare the price with our orders. Better still, I don’t ask the model for it, and read it from our table.",
  },
  {
    ask: "The answer stopped in the middle of the JSON. Why?", ok: 1,
    options: [
      { text: "The schema was too strict, so the model gave up", why: "The program removes tokens at each step. The rest of the list stays, so the answer goes on." },
      { text: "It reached the limit of output tokens", why: "The limit stops the answer wherever it is, and the stop reason says so." },
      { text: "The parser stopped at the first character that it did not know", why: "The parser only reads what arrived. The text was short before it got there." },
    ],
    strong: "The answer reached the limit of output tokens, and the stop reason shows it. I don’t repair the text. I send it once more with a higher limit, and then hand it on.",
  },
  {
    ask: "You need a new field in the answer. What can break?", ok: 0,
    options: [
      { text: "Code and saved records that do not expect it yet", why: "Old records lack the field, and old code may reject it. So change the readers first." },
      { text: "Nothing, as a schema only adds fields to new answers", why: "The code that reads answers also reads old records, and they lack the field." },
      { text: "The model, which first has to be trained on the field", why: "A model reads the prompt and follows the schema of each call. No training is needed." },
    ],
    strong: "Old records don’t have the field, and old code may not expect it. So the field may be null at first. I change the readers, and then the request.",
  },
];
