import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "json-1", ask: "Your app asks for JSON in words only. About once a week, `JSON.parse` fails at night. What do you change first?", ok: 1, options: [
      o("Call the model again and again until the text parses", "It hides the fault and pays for each call. A message that fails once can fail each time."),
      o("Send a schema as the structured output of your API", "The program then removes the tokens that would break the form. You still read the stop reason."),
      o("Set the temperature to 0, so that answers stay the same", "The same message mostly gives the same answer. A new message can still give a code fence."),
    ] },
    { id: "json-2", ask: "A delivery address passes your schema. The parcel comes back, as the house number does not exist. What was missing?", ok: 0, options: [
      o("A check of the values against a list of real addresses", "A schema knows types, and not your data. Code has to compare the value with what exists."),
      o("A stricter schema, with the house number as a whole number", "A whole number can still be a house that is not there."),
      o("A line in the prompt that asks the model to be exact", "A wrong number can also stand in the message itself. No sentence checks it."),
    ] },
    { id: "json-3", ask: "A summary with 20 fields comes back as JSON. The parser fails, and the stop reason says the limit was reached. What do you do?", ok: 2, options: [
      o("Add the missing brackets, and parse the text again", "The fields after the cut are lost, and the last value can be cut in the middle."),
      o("Turn off the schema, so that the model can write a shorter text", "The schema did not cause the cut. Without it, you also lose the form."),
      o("Raise the limit of output tokens, and send it again", "The answer needed more room. Then parse it, and check it as before."),
    ] },
    { id: "json-4", ask: "Your CV reader has a required field `birth_date`. Many CVs give none, and the model writes a date. What do you change?", ok: 2, options: [
      o("Check in code that each date is a real date of a calendar", "An invented date is a real date. This check lets it pass."),
      o("Ask the model to be careful and to guess less", "The schema still wants a text, so the model has to write one."),
      o("Allow `null`, and say in the prompt when to write it", "The model then has a way to say that there is none. Test it on CVs without a date."),
    ] },
    { id: "json-5", ask: "A field `priority` takes `high` or `low`. Its enum is in the schema, and nothing in the prompt. Many choices are wrong. What do you try first?", ok: 0, options: [
      o("Say in the prompt what makes a message high or low", "The model may not see the schema, and a name is not a rule. Write the rule in words."),
      o("Add more allowed values to the enum", "More values do not tell the model your rule."),
      o("Move `priority` to the end of the schema, and change nothing else", "The order helps when a field before it does some work. There is no such field and no rule."),
    ] },
    { id: "json-6", ask: "Your app retries a failed check up to ten times. Most retries fail in the same way, and the bill grows. What do you do?", ok: 1, options: [
      o("Ask the model ten times with a higher temperature", "Each try costs money, and a value that the message does not hold stays unknown."),
      o("Try once more, then hand the case to a person", "One retry fixes a slip. What fails again needs a person or the customer."),
      o("Drop the check, as the model can’t get it right", "Then wrong values go into your data, without a sign."),
    ] },
    { id: "json-7", ask: "A model approves refunds with the fields `approve` and then `reason`. The reasons often argue against the decision. What do you try first?", ok: 0, options: [
      o("Put `reason` before `approve` in the schema and the prompt", "The model writes in order, so the decision can then use what the reason says."),
      o("Remove the `reason` field, so nothing can contradict it", "The wrong decisions stay, and you lose the sign that showed them."),
      o("Allow `null` for `approve`, so that the model can decide later", "The model writes each field once, in order. `null` gives no second pass."),
    ] },
    { id: "json-8", ask: "You add a required field `language` to the schema and the code that reads answers. Saved answers from last week now fail to load. What went wrong?", ok: 0, options: [
      o("The reader needed the field before old data could have it", "Old records do not have the field. Let the reader accept both, and then add it."),
      o("The model can’t fill a field that it sees for the first time", "A model reads the schema or the prompt of each call. It needs no old examples of the field."),
      o("A new field has to stand first in the schema, before the old ones", "The place of a field does not change what old records hold."),
    ] },
    { id: "json-9", ask: "Your checks pass on 500 answers. A customer says that the quantity was wrong, and it was a possible number. What do you add?", ok: 1, options: [
      o("A schema with a smallest and a largest quantity", "The wrong number was already possible, so it fits these limits too."),
      o("A step where the customer confirms what was read", "Only the customer knows what they meant. Code checks what is possible."),
      o("A second run of the same checks on the same answer", "The same check on the same answer gives the same result."),
    ] },
];
