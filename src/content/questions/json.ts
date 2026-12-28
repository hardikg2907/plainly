import type { Question } from "../types";

export const question: Question = {
  id: "json", topic: "Structured output", text: "Your model must return JSON, but sometimes it breaks your app. What do you do?",
  short: "The model’s JSON sometimes breaks your app. What do you do?",
  followUp: { from: 2, more: [] },
  parts: [
    { name: "Fix the form", text: "I send a schema with the structured output of the API, so tokens that would break the form are removed. I also say the rules in the prompt, as the model may not see the schema." },
    { name: "Read the reply first", text: "I read the stop reason, and parse only a whole answer. A cut answer goes once more with a higher limit, and then to a person." },
    { name: "Check the values", text: "My code checks the form, and then the values against our data: does the order exist, is it this customer’s, is the quantity possible. A schema can’t know that." },
    { name: "Missing values and retries", text: "A value that can be missing may be `null`, and the prompt says when. For a `null`, I ask the customer. A failed check goes to the model once more, and then to a person." },
  ],
  more: [
    { q: "Does JSON mode solve this?", a: "Only a part of it. It keeps the answer valid JSON, with any fields and any types. I use a schema where the API takes one." },
    { q: "How do you know that it works?", a: "I run many real messages, some of them without a value, and count parses, types and values apart." },
    { q: "Should the model also return the price?", a: "Not when my database has it. I take it from there, and ask the model only for what I can’t know." },
  ],
};
