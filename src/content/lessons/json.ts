import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";
import { AS_TEXT, CASE, COUNTS, CUT, DATES, FENCED, FIRST, KEYBOARD, NO_NUMBER, OPENS, PARSES, PROMPTS, TOTAL, TWICE, WHOLE, WRONG_BUT_POSSIBLE, ROWS } from "../../lesson/scenes/json.data";

const base: NodeId[] = ["question", "prompt", "model", "answer"];
const stop = (at: NodeId): Pipe => ({ show: base, focus: at, past: base.slice(0, base.indexOf(at)) });

const line = (text: string) => text.replace(/\s+/g, " ").trim();
const percent = (x: number) => `${(x * 100).toFixed(x > 0.99 ? 2 : 0)}%`;
const tenth = (x: number) => `${(x * 100).toFixed(1)}%`;
const hundredth = (x: number) => `${(x * 100).toFixed(2)}%`;
const N = COUNTS.messages;
const MISSING = COUNTS.sets.no_order;
const CHAIRS = ROWS.find((r) => r.order === (JSON.parse(WHOLE.answer) as { order: string }).order)!;
const { asked, askedSampled, onlySampled, typedSampled, told, otherTold, toldTyped, inPrompt, cut, allGiven, nullWhenGiven } = COUNTS;
const { cost, days } = COUNTS.decide;
/** The shop's table and the stored answers come from a file. */
const GIVEN = `import json

# the types that each field may have
KINDS = {"order": [str, type(None)], "item": [str], "quantity": [int], "price": [int, float, type(None)]}

# the shop's table of orders, and ${N} stored answers of our small model
ORDERS = returns["orders"]
# each row: the text, why it stopped, who wrote the message, and what the message says
STORED = returns["stored"]
`;

export const lesson: Lesson = {
  id: "json", chapter: "basics", title: "Structured output", line: "Get JSON that your code can trust", minutes: 38, question: "json",
  see: "Why JSON from a model breaks your code, how a schema keeps its form, and why the values can still be wrong.",
  builds: "The code around one answer in Python: check its form and its values, and decide what happens next.",
  steps: [
    {
      id: "parse", kind: "show", title: "Now code reads the answer",
      keep: "An answer is text. Asking for JSON makes JSON likely, and your parser can still meet other text.",
      beats: [
        { say: "In the last lesson, your code read one team name from an answer.\nNow a customer wants to return something, and your code has to **read four values**.", pic: "The answer of the model goes to a box “Your code”. In the last lesson it read one value, the team. Now it reads four.", panel: scene("jsonParse", 0) },
        { say: "They are the order number, the item, the quantity and the price.\nThe [[system-prompt|system prompt]] says what they are, and ends: answer as JSON.", pic: `The system prompt in full: “${line(PROMPTS.rules)} ${PROMPTS.ask}”`, panel: scene("jsonParse", 1) },
        { say: "We sent our small model: “Please collect three shelves from order D-90122. One shelf was 25 euros.”\nThe answer is JSON, and `JSON.parse` reads it.", pic: `The message, and the answer: ${line(PARSES.answer)}. JSON.parse reads it. Settings: thinking off and temperature 1.`, panel: scene("jsonParse", 2) },
        { say: "With another message, the JSON stands between two lines of three backticks: a **[[code-fence|code fence]]**.\nThe parser fails at the first backtick.", pic: `“${FENCED.message}” The answer as it came, with a line \`\`\`json above and a line \`\`\` below, both marked: ${line(FENCED.answer)}. The parser has a cross.`, panel: scene("jsonParse", 3) },
        { say: "Your code could cut the fence off. With a third message, that works, and the text parses.\nBut the price is `\"19.99\"`, in quotes: **a text, and not a number.**", pic: `“${AS_TEXT.message}” The answer without its fence: each of its two lines is marked with the word fence, crossed out: ${line(AS_TEXT.answer.replace(/```(json)?/g, ""))}. The price "19.99" is marked as a text, and the order "14836" as one without D-. JSON.parse reads it.`, panel: scene("jsonParse", 4) },
        { say: "Once, for a chair, the model **wrote the JSON twice**, with a price that the message never gave.\nA repair from the first `{` to the last `}` takes both, and fails.", pic: `“${TWICE.message}” The answer as it came holds the same JSON twice, the second time in a code fence: ${line(TWICE.answer)}. A frame goes from the first { to the last }, and the parser has a cross. Both "129.99" are marked: a price that is not in the message.`, panel: scene("jsonParse", 5) },
        { say: `We sent ${N} return messages like this, with [[sampling|sampling]] at [[temperature|temperature]] 1.\n\`JSON.parse\` read ${askedSampled.atOnce} of the answers at once.`, pic: `A bar: ${askedSampled.atOnce} of ${N} answers parsed at once, with “answer as JSON” at temperature 1.`, panel: scene("jsonParse", 6) },
        { say: `Is a lower temperature the fix? At temperature 0, it was ${asked.atOnce} of ${N}, because **each answer had a code fence**.\nSo your code can’t take this text as it is.`, pic: `Two counts of answers that parse at once: ${askedSampled.atOnce} of ${N} at temperature 1, and ${asked.atOnce} of ${N} at temperature 0, where ${asked.fenced} had a code fence.`, panel: scene("jsonParse", 7) },
      ],
    },
    {
      id: "askparse", kind: "choice",
      ask: "Your code catches a failed `JSON.parse`. One message runs five times at temperature 0, and all five parse. Remove the catch?",
      options: ["Yes: temperature 0 gives the same answer", "No: five runs of one message test one message", "No: temperature 0 always adds a code fence"], ok: 1,
      miss: {
        0: "At temperature 0, one message mostly gives the same answer, not always. And the next customer writes another message.",
        2: "In our test it did, with this prompt. These five parsed, so it does not happen with each message.",
      },
      hint: "What is the same in the five runs, and what differs between two customers?",
      then: ["Five runs of one message are one test. Keep the catch, and test many messages."],
    },
    {
      id: "words", kind: "show", title: "Ask more exactly",
      keep: "Clear words make the right form much more likely. They do not make it certain.",
      beats: [
        { say: "You could write repair code for each fault. Or you could **ask more exactly**.\nSo the last line now says: only the JSON, no other text and no code fence.", pic: `The last line of the system prompt changes to: “${PROMPTS.only}”`, panel: scene("jsonWords", 0) },
        { say: `It helps a lot. With the same sampling, **all ${onlySampled.atOnce} answers now parsed** at once.\nBefore, it was ${askedSampled.atOnce}.`, pic: `Two bars out of ${N} answers that parse at once: “answer as JSON” ${askedSampled.atOnce}, “only the JSON” ${onlySampled.atOnce}.`, panel: scene("jsonWords", 1) },
        { say: `But **parsing is not enough**. Your code adds up prices, so a price must be a number.\nOnly ${onlySampled.types} of the ${N} answers had all four fields with the right types.`, pic: `Two bars out of ${N} with “only the JSON”: ${onlySampled.atOnce} parse, and ${onlySampled.types} have the right types.`, panel: scene("jsonWords", 2) },
        { say: `In ${COUNTS.wrongTypes.numberAsText === N - onlySampled.types ? "all" : `${COUNTS.wrongTypes.numberAsText} of`} the other ${N - onlySampled.types}, a number stood in quotes.\nSay your code adds 5 euros: \`"19.99" + 5\` gives the text \`"19.995"\`, without any error.`, pic: "An answer with \"price\": \"19.99\", and under it a line of JavaScript: \"19.99\" + 5 gives \"19.995\".", panel: scene("jsonWords", 3) },
        { say: "So words make the right form likely, and your code **needs it every time**.\nCan the program that runs the model do more than ask?", pic: "“Words in the prompt: likely” next to “your code needs: every time”, and a question mark at the program that runs the model.", panel: scene("jsonWords", 4) },
      ],
    },
    {
      id: "askwords", kind: "choice",
      ask: "With your words in the prompt, 200 of 200 test answers had the right types. Now your company moves to a newer model. What do you do?",
      options: ["Keep the prompt, as a newer model follows words better", "Run the type test again before you switch", "Write the line in capital letters for the new model"], ok: 1,
      miss: {
        0: "It may follow them better or worse. Only a test on your messages says which.",
        2: "Capital letters are still words. The model can still write another type, and you would not know how often.",
      },
      hint: "What decides if a model follows a sentence in the prompt?",
      then: ["A sentence in a prompt works as well as the model follows it. So test again when the model or the prompt changes."],
    },
    {
      id: "schema", kind: "show", title: "Cross out what does not fit",
      keep: "With a schema, the program removes each next token that would break the form, before a token is taken.",
      beats: [
        { say: "At each step, the model gives each next [[token|token]] a [[probability|probability]], and one of them is taken.\nThe program that runs the model **sees all of them first**.", pic: "A start of an answer, and under it the program with the list of next tokens and their probabilities. Then one token is taken.", panel: scene("jsonSchema", 0) },
        { say: "So give the program the form that you need, as data.\nThis is a **[[json-schema|JSON Schema]]**, or schema for short: it lists each field and its type.", pic: "A schema as a short list: order is a string, item is a string, quantity is an integer, price is a number.", panel: scene("jsonSchema", 1) },
        { say: "`properties` holds the fields, and `additionalProperties: false` forbids all others.\n`required` lists the fields that must be there.", pic: "The schema in JSON, with each field written short as { … }: type object, properties order, item, quantity and price, required with all four, and additionalProperties false. The lines properties, required and additionalProperties are marked.", panel: scene("jsonSchema", 2) },
        { say: "`item` also gets its allowed values, an **[[enum|enum]]**: lamp, chair, desk and five others.\nThe teams of the last lesson can be an enum too.", pic: "The field item with its enum of eight things. Under it, a field team with an enum of the six teams.", panel: scene("jsonSchema", 3) },
        { say: "In Anthropic’s request, the schema stands in a field of its own, `output_config.format`.\nIn Ollama, which runs our model, the field is `format`.", pic: "Two requests as JSON. At Anthropic: model, max_tokens, messages, and output_config, marked, with format of type json_schema. At Ollama: messages, and format, marked.", panel: scene("jsonSchema", 4) },
        { say: `Take the lamp message with our first prompt, “answer as JSON”.\nFor the first token, our model wants a code fence, with ${percent(FIRST.fence)}. The \`{\` has only ${percent(FIRST.brace)}.`, pic: `“${FENCED.message}” The first token of the answer: a bar for \`\`\` with ${percent(FIRST.fence)}, and a bar for { with ${percent(FIRST.brace)}.`, panel: scene("jsonSchema", 5) },
        { say: "JSON of this form can’t start with a code fence.\nSo before a token is taken, the program removes that one: **its probability becomes 0.**", pic: "The bar of the code fence is crossed out, and shows 0%.", panel: scene("jsonSchema", 6) },
        { say: `The rest is divided by its new total, so it grows.\nThe \`{\` goes from ${percent(FIRST.brace)} to ${percent(FIRST.masked)}, and **the answer starts as JSON**.`, pic: `The bar of { grows from ${percent(FIRST.brace)} to ${percent(FIRST.masked)}. One more token that fits, {", has ${percent(FIRST.quoted)}.`, panel: scene("jsonSchema", 7) },
        { say: "The program does this at each token, until the JSON is complete.\nThis is **[[constrained-decoding|constrained decoding]]**.", pic: "Three columns, as an example of the first three steps. At each one, one token is crossed out, and another is taken.", panel: scene("jsonSchema", 8) },
        { say: `The APIs call the result **[[structured-output|structured output]]**.\nWith the schema added to “only the JSON”, all ${typedSampled.types} answers had the right fields and types.`, pic: `Two bars out of ${N} answers with the right types: words alone ${onlySampled.types}, words and the schema ${typedSampled.types}.`, panel: scene("jsonSchema", 9) },
        { say: "So the form is now a rule of the program, and no longer a wish.\nIt holds while the answer ends normally. A cut answer or a [[refusal|refusal]] can break it.", pic: "The program holds the schema. Under it: the answer ends normally and the form holds, with a check mark. An answer cut at the limit and a refusal have a cross.", panel: scene("jsonSchema", 10) },
      ],
    },
    {
      id: "askschema", kind: "choice",
      ask: "At one step, the model gives `maybe` 60%, `true` 30% and `false` 10%. The schema allows only `true` and `false` there. What happens?",
      options: ["The model writes `maybe`, and the program repairs the answer after the end", "`maybe` is removed, and one of `true` or `false` is taken", "The call fails, as the likeliest token is not allowed"], ok: 1,
      miss: {
        0: "Nothing is repaired after the end. The program acts before a token is taken.",
        2: "No error comes. The program removes the tokens that do not fit, and goes on with the rest.",
      },
      hint: "When does the program remove a token: before it is taken, or after?",
      then: ["The program removes `maybe` before a token is taken. `true` and `false` stay, three times as likely `true` as `false`."],
    },
    {
      id: "wrong", kind: "show", title: "The right form, a wrong value",
      keep: "A valid form can hold a wrong value, or an invented one.",
      beats: [
        { say: "A schema knows the types. It knows nothing about your customer.\nOne customer writes: “D-73588. The keyboard, 45 euros. I want to return it.”", pic: `The message “${KEYBOARD.message}”, and under it the schema line "quantity": integer.`, panel: scene("jsonWrong", 0) },
        { say: "With the schema, our model wrote a quantity of 45. That is a whole number, so the form is right.\nBut **the customer has one keyboard**.", pic: `The answer with the schema, at temperature 0: ${line(KEYBOARD.answer)}. The 45 is marked. The check of the form passes it, and a warning sign says: the customer has one keyboard.`, panel: scene("jsonWrong", 1) },
        { say: `Now a message with no order number: “${NO_NUMBER.message}”\nBut the schema says that \`order\` is required, and a text.`, pic: `The message without an order number, and the schema line "order": {"type": "string"} in the list "required".`, panel: scene("jsonWrong", 2) },
        { say: "So the model had to write a text there, and it wrote `D-12345`.\nThis number stands in no message and in no prompt.", pic: `The answer ${line(NO_NUMBER.answer)}. The "D-12345" is marked: in no message, in no prompt.`, panel: scene("jsonWrong", 3) },
        { say: `${MISSING} of our ${N} messages have no order number, and **all ${MISSING} got an invented one**, ${COUNTS.invented.usual} times \`D-12345\`.\nThis is a [[hallucination|hallucination]] in a valid form.`, pic: `One bar of the ${N} messages: ${MISSING} have no order number, ${COUNTS.sets.no_price} have no price, and ${allGiven.n} give all values. Under it, two bars of the ${MISSING} messages without an order number: ${COUNTS.invented.usual} with D-12345, and ${MISSING - COUNTS.invented.usual} with 12345. A warning sign: all invented, and all in a valid form.`, panel: scene("jsonWrong", 4) },
        { say: "The obvious repair: let the model write `null`, which stands for no value.\nSo the schema now allows `null` for `order` and for `price`.", pic: "The schema, with the types string and number crossed out. order is now a string or null, and price a number or null.", panel: scene("jsonWrong", 5) },
      ],
    },
    {
      id: "guessnull", kind: "choice", guess: true,
      ask: `The schema now allows \`null\`, and the prompt stays the same. Of the ${MISSING} messages without an order number, how many get \`null\`?`,
      options: ["None of them", "About half of them", "Nearly all of them"], ok: 0,
      miss: {},
      hint: "What does the schema change: what the model is told, or which tokens it may write?",
      then: [`${COUNTS.nullable.order!.null} of ${MISSING}. Each one still got an invented number.`],
    },
    {
      id: "told", kind: "show", title: "Tell the model when",
      keep: "Allow `null` in the schema, say in the prompt when to write it, and test it with your model.",
      beats: [
        { say: "Why none? The program only removes tokens that break the schema.\nAn invented number is a text, so it fits, and nothing stops it.", pic: "The text D-12345 goes into the program, which allows a text, and gets a check mark. A warning sign says: invented.", panel: scene("jsonTold", 0) },
        { say: "And our model never read that `null` is now allowed.\nIn our test, Ollama did **not put the schema into the prompt**.", pic: "Two boxes: the model reads the prompt and the message. The program has the schema, in which order may be null.", panel: scene("jsonTold", 1) },
        { say: `Look at the place of the order number, for the lamp message without one.\nThe token that opens a text had ${tenth(OPENS.free)} without a schema, and ${tenth(OPENS.nullable)} with \`null\` allowed. \`null\` itself had ${hundredth(OPENS.nullNullable)}. So allowing it did not make the model want it.`, pic: `At the place of the order number, the token that opens a text has ${tenth(OPENS.free)} without a schema and ${tenth(OPENS.nullable)} with the schema that allows null. The token null has ${hundredth(OPENS.nullFree)} and ${hundredth(OPENS.nullNullable)}.`, panel: scene("jsonTold", 2) },
        { say: `Before we allowed \`null\`, the model wrote 0 for each of the ${COUNTS.priceZero.n} missing prices.\nA 0 has the right type, and **looks like a real price**.`, pic: `A bar: ${COUNTS.priceZero.zero} of ${COUNTS.priceZero.n} answers to a message without a price wrote "price": 0. A check mark says that 0 is a number, and a warning sign says that it is invented.`, panel: scene("jsonTold", 3) },
        { say: `And nobody told the model when to write \`null\`. So **say it in the prompt**:\n“${PROMPTS.sayNull}”`, pic: `The system prompt, with a new sentence at its end, marked: “${PROMPTS.sayNull}”`, panel: scene("jsonTold", 4) },
        { say: `With this sentence and the schema, \`order\` was \`null\` for ${told.order!.null} of those ${MISSING} messages.\nFor ${COUNTS.sets.no_price} messages without a price, \`price\` was \`null\` for all ${told.price!.null}.`, pic: `Two bars with the sentence and the schema: order null for ${told.order!.null} of ${MISSING}, and price null for ${told.price!.null} of ${COUNTS.sets.no_price}. Settings: temperature 0, and presence_penalty 0, so a token that was used before has no lower chance.`, panel: scene("jsonTold", 5) },
        { say: `For the other ${MISSING - told.order!.null} messages, \`order\` was \`D-12345\` again.\nAnd no \`null\` stood where the message gave the value: 0 of the other ${nullWhenGiven.order.n} for \`order\`, and 0 of the other ${nullWhenGiven.price.n} for \`price\`.`, pic: `Three bars for the two errors of null. No order number and no null: ${MISSING - told.order!.null} of ${MISSING}. The order given and still null: ${nullWhenGiven.order.null} of ${nullWhenGiven.order.n}. The price given and still null: ${nullWhenGiven.price.null} of ${nullWhenGiven.price.n}.`, panel: scene("jsonTold", 6) },
        { say: "You have seen this before: an output format needs words for “I don’t know”.\nHere the word is `null`, and the schema must allow it too.", pic: "“I don’t know” equals null. Under it: the prompt says when to write it, and the schema says that it is allowed.", panel: scene("jsonTold", 7) },
        { say: `Even this is not certain. A second small model got the same sentence and schema.\nIt wrote \`null\` for **only ${otherTold.order!.null} of the ${MISSING}** missing order numbers.`, pic: `Two bars out of ${MISSING}: our model ${told.order!.null}, a second small model ${otherTold.order!.null}.`, panel: scene("jsonTold", 8) },
        { say: "So allow `null`, say in the prompt when to write it, and test that with your model.\nAn enum needs such a way out too, such as `other`.", pic: "Three steps: null in the schema, a sentence in the prompt, and a test with your model. Under them, the enum of item gets one more value: other.", panel: scene("jsonTold", 9) },
      ],
    },
    {
      id: "asktold", kind: "choice",
      ask: "Your prompt says to write `null` when there is no order number. But your schema says that `order` is a text. A message has none. What stands in `order`?",
      options: ["`null`", "Nothing, as the call fails", "A text that is not a real number"], ok: 2,
      miss: {
        0: "The program removes each token that breaks the schema, and `null` breaks it here.",
        1: "Nothing compares the prompt with the schema, and no error comes. The program only follows the schema.",
      },
      hint: "Which of the two decides which tokens are allowed?",
      then: [`The schema decides, as it removes tokens. In our test, with the sentence about \`null\` in the prompt, ${toldTyped.order!.invented} of ${MISSING} got an invented number, and ${toldTyped.order!.placeholder} got the text \`"null"\`.`],
    },
    {
      id: "checks", kind: "show", title: "Code checks the values",
      keep: "Check the form, then the values against your own data. A `null` goes to the customer. A failed check goes to the model once more, and then to a person.",
      beats: [
        { say: "Each answer now has the right form. Is it right? No schema knows that.\nSo your code checks each answer twice: **first the form, then the values.**", pic: "An answer on its way through two checks, one after the other: check 1, the form, and check 2, the values.", panel: scene("jsonChecks", 0) },
        { say: "The first check is short: each field is there, with an allowed type.\nDo it with a schema too: an answer can be cut, and another model or provider may not hold the form.", pic: "Check 1 is marked: the four fields, each with its type and a check mark.", panel: scene("jsonChecks", 1) },
        { say: "The second check compares the values with what the shop knows.\nThe two checks together are **[[validation|validation]]**.", pic: "Check 2 is marked, with the shop’s table of orders under it: order, customer, item, how many were bought, and the price.", panel: scene("jsonChecks", 2) },
        { say: "Does this order exist?\nAnd is it this customer’s order?", pic: "The row of the order in the table is marked. Check 2 says: the order exists, and its customer sent the message.", panel: scene("jsonChecks", 3) },
        { say: "Was this item in the order, and can this many go back?\nOur keyboard customer bought 1, so **a quantity of 45 fails**.", pic: "The quantity 45 in the answer is marked. Check 2: a keyboard was bought, with a check mark, and 45 go back while 1 was bought, with a cross.", panel: scene("jsonChecks", 4) },
        { say: `Say a customer returns ${CHAIRS.bought} chairs, and the answer says 1.\nBoth checks pass, as 1 of ${CHAIRS.bought} chairs can go back. A check says **what is possible**, and not what the message says.`, pic: `As an example: “${WHOLE.message}” The answer says quantity 1, marked. Check 1 and check 2 pass. A warning sign: the message says both chairs.`, panel: scene("jsonChecks", 5) },
        { say: "Take the lamp message without an order number. The model wrote `null`, and that is right.\nOnly the customer knows the number, so **ask the customer**.", pic: `“${NO_NUMBER.message}” The answer: ${line(NO_NUMBER.told)}. The null is marked. Check 1 passes, and your code asks the customer: “What is your order number?”`, panel: scene("jsonChecks", 6) },
        { say: "A failed check can be a mistake of the model, or of the customer, who may ask for 3 of 2 chairs.\nAsk the model once more. When a check fails again, **give it to a person**, who can ask the customer.", pic: "Check 2 fails. Then: ask the model once more with the error. When a check fails again, give it to a person, who can ask the customer.", panel: scene("jsonChecks", 7) },
        { say: "And the price? The shop has it in its own table, so don’t ask a model for what your data says.\nWe still ask here, to see how well the model reads it. Your app takes it from the table.", pic: "The price in the answer is crossed out. The row of the order in the table is marked, and your app takes the price from there.", panel: scene("jsonChecks", 8) },
      ],
    },
    {
      id: "askchecks", kind: "choice",
      ask: "Your code asks again after each failed check, with no limit. `order` must be a text, and a message has none. What happens?",
      options: ["After some tries, the model writes `null` for it", "It may never pass, as there is no number to find", "The second try passes, as the model now reads the error"], ok: 1,
      miss: {
        0: "The schema wants a text, so the program removes `null` at each try.",
        2: "The error does not add the number. The model can only invent one again.",
      },
      hint: "Where could the model find the order number?",
      then: [`In our test, with no \`null\` in the schema or the prompt, ${COUNTS.sameNumber.same} of ${COUNTS.sameNumber.n} retries wrote the same invented number. So ask once more, then give it to a person.`],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Your code sends the prompt and the schema, checks the form and then the values, and asks the customer before it acts.",
      beats: [
        { say: "A customer writes about two chairs:\n“Order D-51077: please take back both chairs. They were 120 euros each.”", pic: "The diagram. The box “Question” is marked, with the message of the customer.", pipe: stop("question"), panel: { p: "stop", lines: [`“${WHOLE.message}”`] } },
        { say: "Your code puts it into a request, with the system prompt and the schema.", pic: "The box “Prompt” is marked. The request holds the system prompt, the schema and the message.", pipe: stop("prompt"), panel: { p: "stop", title: "The request", lines: ["The system prompt, with the rule for null", "The schema", "The message"] } },
        { say: "The program removes each token that breaks the schema, so the answer fits the schema.", pic: `The box “Model” is marked. Its answer: ${line(WHOLE.answer)}.`, pipe: stop("model"), panel: { p: "stop", title: "The answer", lines: [line(WHOLE.answer)] } },
        { say: "First check: the four fields are there, with the right types.", pic: "The box “Answer” is marked. Under it, two checks: the check of the form passes, with four fields, each with an allowed type. The check of the values comes next.", pipe: stop("answer"), panel: scene("jsonWhole", 0) },
        { say: "Second check: the order exists, it is this customer’s, and they bought two chairs.", pic: "The box “Answer” is marked. Both checks pass. The check of the values: the order is theirs, 2 chairs were bought and 2 go back, and the price is the one in the table. Under it, the row of the order in the table.", pipe: stop("answer"), panel: scene("jsonWhole", 1) },
        { say: "A check says only what is possible, so your code shows the customer what it read: 2 chairs from order D-51077.\nAfter a yes, the return starts, with the price from the shop’s table.", pic: "The box “Answer” is marked. Under it: the customer is shown 2 chairs from D-51077, says yes, and the return starts with the price from the table.", pipe: stop("answer"), panel: { p: "stop", title: "Ask, then use it", lines: ["Shown: 2 chairs from D-51077", "After a yes, the return starts", "The price comes from the table"] } },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know how a schema keeps the form, why a value can still be wrong, and how code checks it.\nNext, you calculate one step of constrained decoding, see where it breaks, and build the checks." },
    {
      id: "why", kind: "show", title: "Why a schema?",
      keep: "Patterns break on new wording, words alone break at times, JSON mode keeps only the syntax, and a schema keeps the form.",
      beats: [
        { say: "Before language models, code found fields in free text with patterns, such as “D-” and five digits.\nIt fails as soon as a customer writes it another way.", pic: "A pattern for “D-” and five digits finds D-48213, and misses “my order 48213”.", panel: scene("jsonWhy", 0) },
        { say: "A model reads any wording. So the obvious next step was to ask for JSON in words.\nCode then repaired what broke, as you saw.", pic: "A free message goes to a model, its JSON goes through repair code, and then to your code.", panel: scene("jsonWhy", 1) },
        { say: "Then APIs got **[[json-mode|JSON mode]]**: the program keeps the answer valid JSON, but with any fields.\nA schema also fixes the fields and their types.", pic: "Two answers: with JSON mode, a valid JSON with other field names. With a schema, the four fields.", panel: scene("jsonWhy", 2) },
        { say: "Some APIs also take a pattern in a schema, such as “D-” and five digits.\n**An invented number still fits it.** Each API supports only a part of JSON Schema, so read its list.", pic: "The field order with a pattern. The number D-12345 fits it, and it is invented.", panel: scene("jsonWhy", 3) },
        { say: "Today the APIs of OpenAI, Claude and Gemini take a schema, and Ollama has a field `format`.\nFor open models, XGrammar and Outlines do this job.", pic: "Names of tools in two groups: APIs of providers and Ollama, and libraries for open models.", panel: scene("jsonWhy", 4) },
        { say: "In your code, Pydantic for Python or Zod for TypeScript writes the schema from your types.\nBoth also check an answer against it.", pic: "A type in code becomes a schema, and the answer is checked against the same type.", panel: scene("jsonWhy", 5) },
        { say: "Your own check **can be too kind**.\nPydantic turns the text `\"2\"` into the number 2, unless you ask for its strict mode.", pic: "The text \"2\" enters Pydantic. Without strict mode it comes out as 2. With strict mode it is an error.", panel: scene("jsonWhy", 6) },
      ],
    },
    {
      id: "hand", kind: "show", title: "One step, by hand",
      keep: "The program removes what does not fit, and divides each probability that is left by their total.",
      beats: [
        { say: "Say the model is at the value of `order`.\nIts next tokens are `\"` 50%, `null` 20%, `unknown` 20% and `the` 10%.", pic: "Four bars: a quote mark 50%, null 20%, unknown 20%, the 10%.", panel: scene("jsonHand", 0) },
        { say: "The schema allows a text or `null`. So `\"`, which opens a text, stays, and `null` stays.\nThe other two get 0%.", pic: "The bars of unknown and the are crossed out. The bars of the quote mark and null stay.", panel: scene("jsonHand", 1) },
        { say: "What stays has this much together:\n50 + 20 = 70%\nDivide each by this total. So `\"` gets 50 ÷ 70, which is 71.4%, and `null` gets 28.6%.", pic: "The quote mark grows from 50% to 71.4%, with 50 ÷ 70 under it. null grows from 20% to 28.6%, with 20 ÷ 70.", panel: scene("jsonHand", 2) },
        { say: "You know this from [[top-k|top-k]], which keeps only the likeliest tokens: remove some, then divide by the new total.\nOnly the reason to remove them is new.", pic: "Top-k removes unlikely tokens, and a schema removes tokens that break the form. Both divide by the new total.", panel: scene("jsonHand", 3) },
      ],
    },
    {
      id: "handask", kind: "number",
      ask: "The schema wants a whole number. The next tokens are `1` 35%, `2` 20%, `-` 5%, `two` 30% and `a` 10%. What is the new probability of `2`?",
      value: Math.round((20 / 60) * 1000) / 10, tolerance: 0.5, unit: "%",
      hint: "First find the tokens that can be a part of a whole number.",
      then: ["`1`, `2` and `-` stay: 35 + 20 + 5 = 60%. So `2` gets 20 ÷ 60, about 33.3%. New probability = old probability ÷ total of the allowed tokens."],
    },
    {
      id: "states", kind: "show", title: "What is allowed next?",
      keep: "The program follows where it is in the JSON, and each place has its own allowed characters.",
      beats: [
        { say: "How does the program know which tokens fit? It reads what is written so far.\nAt the value of `quantity`, it is at the start, inside the number, or done.", pic: "The answer so far, at the value of quantity, and three places, one under the other: start, inside and done.", panel: scene("jsonStates", 0) },
        { say: "At the start, a digit or a minus sign fits. A digit leads inside the number.\nAfter a minus sign, only a digit fits, and it leads inside too.", pic: "From start, a digit leads to inside. A minus sign leads to the place “after -”, and from there a digit leads to inside. A comma leads from inside to done.", panel: scene("jsonStates", 1) },
        { say: "Inside, after a 5, more digits or a `,` fit.\nA `}` **does not fit yet**, as `price` is required and still missing.", pic: "After \"quantity\": 5, the program allows a whole number: a digit stays inside, and a comma is done and leads on to price. A } is crossed out, as price is still missing.", panel: scene("jsonStates", 2) },
        { say: "A token is often several characters, so the program checks them one after the other.\nThe token stays only when all of them fit.", pic: "Three tokens in the program, at the start of the number: “12” stays, “12,” stays, “5}” is crossed out.", panel: scene("jsonStates", 3) },
        { say: "This check is needed for each token in the [[vocabulary|vocabulary]], at each step.\nSo libraries prepare lists for each place in advance, to save time.", pic: "A grid of many tokens for the vocabulary, and for the places start, “after -” and inside a ready list of their allowed characters.", panel: scene("jsonStates", 4) },
      ],
    },
    {
      id: "sees", kind: "show", title: "Does the model see the schema?",
      keep: "Do not count on the model to see the schema. Say each rule in words in the prompt.",
      beats: [
        { say: `How do we know that our model did not get the schema? We counted the [[input-output-tokens|input tokens]].\nWith and without the schema, **the count was the same** for each of the ${COUNTS.sameInput.ours} messages.`, pic: `Two requests, with and without the schema, with the same count of input tokens. A bar: the count was the same for ${COUNTS.sameInput.ours} of ${N} messages.`, panel: scene("jsonSees", 0) },
        { say: "Other providers can differ. Anthropic, for one, adds its own system prompt about the format.\nOllama’s page advises you to write the schema into your prompt.", pic: "Two requests. At Anthropic, the provider adds its own lines about the format. With Ollama, you write the schema into the prompt.", panel: scene("jsonSees", 1) },
        { say: "A field can also have a `description`, with a rule in words. Some providers give it to the model.\nIn our test, Ollama gave the model no part of the schema. So **the prompt is the safe place**.", pic: "A schema with a description at one field. It reaches the model of one provider, and stays at the program in Ollama.", panel: scene("jsonSees", 2) },
        { say: `So we wrote the whole schema into the prompt, without the sentence about \`null\`.\nThen \`price\` was \`null\` for ${inPrompt.price!.null} of ${COUNTS.sets.no_price} messages without one, but \`order\` for only ${inPrompt.order!.null} of ${MISSING}. A clear rule in words is still needed.`, pic: `Two bars with the schema written into the prompt, without the sentence about null: price null for ${inPrompt.price!.null} of ${COUNTS.sets.no_price}, and order null for ${inPrompt.order!.null} of ${MISSING}. Settings: temperature 0.`, panel: scene("jsonSees", 3) },
      ],
    },
    {
      id: "asksees", kind: "choice",
      ask: "A rule stands only in the `description` of a field, and the answers ignore it. The count of input tokens is the same with and without the schema. Why?",
      options: ["The model read the rule, and did not follow it", "The model never got the description", "The program removed the words of the rule"], ok: 1,
      miss: {
        0: "Then the input would be longer with the schema. Its count was the same.",
        2: "The program removes tokens of the answer, and no words of a schema.",
      },
      hint: "What does an equal count of input tokens tell you?",
      then: ["The schema did not reach the model, and its `description` did not either. Write the rule in the prompt."],
    },
    {
      id: "cut", kind: "show", title: "The answer can end early",
      keep: "Read the stop reason before you parse. Never repair a cut answer. Ask once more with a higher limit, then hand it on.",
      beats: [
        { say: "The program keeps the form token by token.\nWhat if the answer stops before its last token?", pic: `A JSON answer that stops in the middle: ${line(CUT.answer)}`, panel: scene("jsonCut", 0) },
        { say: `We sent ${cut.n} messages again, with a limit of 30 [[max-tokens|output tokens]].\nAll ${cut.atLimit} answers stopped at the limit, and **${cut.atOnce} of the ${cut.n} parsed**.`, pic: `“${CUT.message}” The answer at a limit of 30 tokens: ${line(CUT.answer)}. It has no price and no closing bracket. Two bars: ${cut.atLimit} of ${cut.n} stopped at the limit, and ${cut.atOnce} of ${cut.n} parsed.`, panel: scene("jsonCut", 1) },
        { say: "So read the [[stop-reason|stop reason]] first, as after each call, and parse only a whole answer.\nA [[refusal|refusal]] is not your JSON either.", pic: "Three replies with their stop reasons in Anthropic’s API: a whole answer, end_turn, goes to the parser. A cut answer, max_tokens, and a refusal do not.", panel: scene("jsonCut", 2) },
        { say: "And do not repair a cut answer in code. Say a price of 120 is cut after `12`.\nWith a bracket added, it parses, and no type check sees it.", pic: "The cut text \"price\": 12 gets a closing bracket from code. It parses, and a warning sign says that the price was 120.", panel: scene("jsonCut", 3) },
      ],
    },
    {
      id: "askcut", kind: "choice",
      ask: "A list of items is cut. Your code adds the closing brackets, and all checks pass. What can be wrong?",
      options: ["Nothing, as each item passed", "Items are missing", "The new brackets break the schema"], ok: 1,
      miss: {
        0: "A check reads the items that are there. It can’t see one that never came.",
        2: "With the brackets, the text fits the form again. So nobody sees the loss.",
      },
      hint: "Which items does a check of the values read?",
      then: ["The items after the cut are gone, and the last value can be short. Read the stop reason, ask once more with a higher limit, and then hand it on."],
    },
    {
      id: "order", kind: "show", title: "Which field comes first?",
      keep: "With `allowed` first, the model chose before it gave its reason, and was right as often as a coin.",
      beats: [
        { say: "Take a second job: the shop pays for a return when the things cost more than 50 euros together.\nThe answer has two fields: `allowed`, true or false, and `reason`.", pic: "The rule of the shop, and a schema with allowed, a boolean, and then reason, a string.", panel: scene("jsonOrder", 0) },
        { say: `A customer writes: “${CASE.message}”\nOur model wrote \`false\`, and then: “… 64 euros, which exceeds the 50 euro threshold.”`, pic: `The answer with the schema: ${line(CASE.allowedFirst!)}. The false and the word “exceeds” are marked. A warning sign: the reason says yes, the decision says no.`, panel: scene("jsonOrder", 1) },
        { say: "The reason says yes, and **the decision says no**.\nThe model chose `false` before it wrote its reason.", pic: "The two parts in the order they were written: false first, and after it the reason with 64 euros.", panel: scene("jsonOrder", 2) },
        { say: `We gave it ${cost.n} such cases, and half of them were “yes”. With \`allowed\` first, ${cost.allowedFirst.right} were right.\nThat is what a coin gives. But our model did not guess: it said \`false\` to all ${cost.n}.`, pic: `Three bars of cases that were right: none of ${cost.yes} where the answer is yes, ${cost.n - cost.yes} of ${cost.n - cost.yes} where it is no, and ${cost.allowedFirst.right} of ${cost.n} in all. The model said false to each.`, panel: scene("jsonOrder", 3) },
      ],
    },
    {
      id: "guessorder", kind: "choice", guess: true,
      ask: `Now \`reason\` stands first in the schema and in the prompt, and \`allowed\` after it. How many of the ${cost.n} cases are right?`,
      options: [`About ${cost.allowedFirst.right} again, as the model is the same`, `Nearly all ${cost.n}`, "About 45"], ok: 1,
      miss: {},
      hint: "What can the model read when it writes `allowed`?",
      then: [`${cost.reasonFirst.right} of ${cost.n} were right.`],
    },
    {
      id: "reasonfirst", kind: "show", title: "Reason first",
      keep: "A model writes its fields in order, so put the reason before the decision. It helps when the model can do the step that the reason holds.",
      beats: [
        { say: `With the reason first, the sum is in the text when the model comes to \`allowed\`.\nSo it can use it, and **${cost.reasonFirst.right} of ${cost.n} were right**.`, pic: `The answer with the reason first: ${line(CASE.reasonFirst!)}. The 64 and the true are marked.`, panel: scene("jsonReason", 0) },
        { say: "So put the field that does the work **before the field that decides**.\nOpenAI writes the fields in the order of your schema.", pic: "Two orders of the fields: allowed and then reason. Under it, marked as the one to use: reason and then allowed.", panel: scene("jsonReason", 1) },
        { say: "Anthropic does so for the required fields of a JSON answer.\nIn its tool calls, where the model asks your code to run a function, the order can change.", pic: "A JSON answer keeps the order of its required fields. The arguments of a tool call can come in any order.", panel: scene("jsonReason", 2) },
        { say: "We tested one small model, with thinking off. A model that thinks first can do the sum before the JSON starts.\nThe order costs nothing, so keep it, and test.", pic: "Two answers: ours starts with the JSON. A model that thinks writes its sum first, and then the JSON, with the reason before allowed.", panel: scene("jsonReason", 3) },
        { say: `The order helps only **when the model can do the step**. We also asked ${days.n} questions of the shop: was this delivered at most 30 days ago?\nReason first got ${days.reasonFirst.right} right, and the other order ${days.allowedFirst.right}.`, pic: `Two pairs of bars out of ${days.n}. Cost cases: ${cost.allowedFirst.right} with the decision first, ${cost.reasonFirst.right} with the reason first. Date cases: ${days.allowedFirst.right} and ${days.reasonFirst.right}.`, panel: scene("jsonReason", 4) },
        { say: `There, only ${days.reasonFirst.number} of ${days.n} reasons named the right number of days. One said “${DATES.said} days ago” where it was ${DATES.days} days, and then \`false\`.\nThe decision follows **a wrong count**.`, pic: `The answer to “${DATES.message}”: ${line(DATES.answer)}. The ${DATES.said} is marked, and the right number is ${DATES.days}. A bar: ${days.reasonFirst.number} of ${days.n} reasons named the right number of days.`, panel: scene("jsonReason", 5) },
        { say: "Can a schema make answers worse? A study found that it can, on tasks that need thinking.\nIt can happen when the schema leaves **no room to write first**.", pic: "Two answers as an example: one with only allowed, with no room to write first, and one with reason and then allowed.", panel: scene("jsonReason", 6) },
        { say: "A company with the name .txt repeated some of its tests with better prompts, and found no loss.\nIt sells tools for schemas.", pic: "The study, and under it the reply of a company with the name .txt, with what each found.", panel: scene("jsonReason", 7) },
        { say: `Do values get worse with a schema? Take the ${allGiven.n} messages that give every value.\n${allGiven.only} answers had all values right without the schema, and ${allGiven.typed} with it. That is **no clear difference**: about one answer in three was wrong either way.`, pic: `Two counts of answers with all values right, of ${allGiven.n}, at temperature 0: ${allGiven.only} without the schema, ${allGiven.typed} with it.`, panel: scene("jsonReason", 8) },
      ],
    },
    {
      id: "askorder", kind: "choice",
      ask: "A teammate moves `evidence` after `spam` in your schema, so that your code gets `spam` sooner. What do you say?",
      options: ["No: the model would decide before it writes the evidence", "Yes: the evidence still explains the choice in your logs", "Yes: the model has read the whole message before it starts"], ok: 0,
      miss: {
        1: "It would explain a choice that was made without it. In our test, such a reason even argued against the choice.",
        2: "It has read the message, and it has not yet worked on it in writing. The evidence is that work.",
      },
      hint: "What stands in the text when the model writes `spam`?",
      then: ["The evidence helps only when it comes first. To get the decision sooner, you would give up that help."],
    },
    {
      id: "again", kind: "show", title: "Ask once more",
      keep: "One more try can fix a slip. Checks stop what is impossible, not what is wrong and possible.",
      beats: [
        { say: "A check failed, so your code sends the chat again.\nIt adds the answer, and one message with what the check found.", pic: "The chat: the message of the customer, the first answer, and a new message “A check of this answer failed: this quantity is not possible.”", panel: scene("jsonAgain", 0) },
        { say: `In our test, the checks sent ${COUNTS.retry.n} answers back.\nOf ${COUNTS.retry.quantity.n} wrong quantities, ${COUNTS.retry.quantity.right} were right at the second try, such as the 45 keyboards.`, pic: `Check 2 with two tries at the keyboard: a quantity of 45 does not pass, and 1 does. A bar: ${COUNTS.retry.quantity.right} of ${COUNTS.retry.quantity.n} wrong quantities right at the second try.`, panel: scene("jsonAgain", 1) },
        { say: `Of ${COUNTS.retry.price.n} wrong prices, **only ${COUNTS.retry.price.right} was right** then.\nFor ${COUNTS.retry.price.calculated} of them, the price needed a calculation, such as one lamp from a total.`, pic: `“${TOTAL.message}” Check 2 with two tries: a price of ${JSON.parse(TOTAL.answer).price}, then ${JSON.parse(TOTAL.again).price}, each with a cross, as one lamp cost 30. A bar: ${COUNTS.retry.price.right} of ${COUNTS.retry.price.n} wrong prices right at the second try.`, panel: scene("jsonAgain", 2) },
        { say: `The other ${COUNTS.retry.order.n} had an order number that does not exist. All ${COUNTS.retry.order.inventedNull} invented ones became \`null\` at the second try.\nAnd ${COUNTS.retry.order.noPrefix} had lost their \`D-\`: ${COUNTS.retry.order.noPrefixRight} of those answers were then fully right.`, pic: `Two bars: ${COUNTS.retry.order.inventedNull} of ${COUNTS.retry.order.invented} invented numbers were null at the second try, and ${COUNTS.retry.order.noPrefixRight} of ${COUNTS.retry.order.noPrefix} answers without D- were then fully right.`, panel: scene("jsonAgain", 3) },
        { say: "So a second try can fix a slip, and it **seldom fixes a calculation**.\nAsk once more. When a check fails again, give it to a person, who can ask the customer.", pic: "The first answer fails a check. Ask the model once more. A check fails again. Then give it to a person, who can ask the customer.", panel: scene("jsonAgain", 4) },
        { say: `And what passes both checks **can still be wrong**. The checks sent back ${COUNTS.checks.ask} of the ${N - told.values} wrong answers, so only ${COUNTS.checks.usedWrong} of the ${COUNTS.checks.use} that passed were wrong.\nEach of them needed a subtraction.`, pic: `“${WRONG_BUT_POSSIBLE}” The answer says quantity 2, and passes both checks. A warning sign: 4 go back. ${COUNTS.checks.usedWrong} of ${COUNTS.checks.use} answers that passed were wrong in this way.`, panel: scene("jsonAgain", 5) },
        { say: "Our table is easy: one item for each order, and most customers return all of it. The shelf order is an exception.\nA real order holds more items, so more wrong answers can pass.", pic: "Our table, with one item in the order, and, as an example, an order of a real shop with three items and larger numbers.", panel: scene("jsonAgain", 6) },
      ],
    },
    {
      id: "askagain", kind: "choice",
      ask: "Both checks pass. The order is this customer’s, they bought 3 lamps, and the answer says that 3 go back. Can your code trust the 3?",
      options: ["Yes, as each value agrees with the shop’s table", "No: 1 or 2 would pass the checks too", "No: a return of all 3 is rare, so a person must look"], ok: 1,
      miss: {
        0: "The table says what is possible, and not what the customer wants now.",
        2: "Nothing says that it is rare. The problem is that no check reads the message.",
      },
      hint: "Which other quantities would pass the same check?",
      then: ["A check can only say what is possible. Show the customer what you read before any money moves."],
    },
    {
      id: "grow", kind: "show", title: "When the form changes",
      keep: "Let a new field be `null`, and change the code that reads before the request.",
      beats: [
        { say: "Next month the shop wants one more field: was the box opened?\nOld messages and old records do not have it.", pic: "Old records with four fields, and a new schema with a fifth field, opened.", panel: scene("jsonGrow", 0) },
        { say: "So add `opened` as a field that may be `null`.\n**First change the code that reads** the answer, and then the request that asks for it.", pic: "Step 1: the code that reads accepts records with and without opened. Step 2: the schema in the request gets the field.", panel: scene("jsonGrow", 1) },
      ],
    },
    {
      id: "build", kind: "build", title: "Build the checks around an answer", keep: "You wrote the check of the form, the mask, the check of the values and the next step.",
      task: [
        "`right_form(answer, kinds)` is true when the answer has exactly the fields of `kinds`, each with an allowed type. `mask(probabilities, allowed)` keeps the allowed tokens, and divides each probability by their total.",
        "`value_problem(answer, orders, customer)` says what is wrong with the values, or gives an empty text. `next_step(order, problem, tries)` gives `\"show it to the customer\"`, `\"ask the model again\"`, `\"ask the customer\"` or `\"give it to a person\"`.",
      ],
      given: GIVEN,
      data: ["returns"],
      parts: [
        {
          title: "The form",
          say: "`answer` is the JSON of the model, turned into Python. `kinds` says which fields there are, and which types each one may have. For each field, `allowed` is that list of types. `type(value)` is the type of the value that the model wrote. Python writes `null` as `None`, and `true` as `True`. When is the form wrong?",
          code: "def right_form(answer, kinds):\n    if type(answer) is not dict:\n        return False\n    if len(answer) != len(kinds):\n        return False\n    for name, allowed in kinds.items():\n        if name not in answer:\n            return False\n        value = answer[name]\n        if ___:\n            return False\n    return True\n",
          fill: ["type(value) not in allowed"],
          python: [
            { code: "type(answer) is not dict", means: "A `dict` is a JSON object in Python. The answer can also be something else, such as `None`." },
            { code: "for name, allowed in kinds.items():", means: "This goes through the fields one by one. `name` is the name of the field, and `allowed` is its list of types." },
            { code: "type(value)", means: "`type` gives the type of a value, such as `str` (text), `int` (a whole number) or `float` (a number with a point)." },
            { code: "name not in answer", means: "`x not in y` is true when `x` is not one of the things in `y`." },
          ],
          tests: [
            { why: "All four fields with the right types", call: "right_form({'order': 'D-48213', 'item': 'lamp', 'quantity': 1, 'price': 49.9}, KINDS)", want: "True" },
            { why: "The quantity is a text", call: "right_form({'order': 'D-51077', 'item': 'chair', 'quantity': '2', 'price': 120}, KINDS)", want: "False" },
            { why: "The order number may be null", call: "right_form({'order': None, 'item': 'lamp', 'quantity': 1, 'price': 49.9}, KINDS)", want: "True" },
            { why: "The quantity may not be null", call: "right_form({'order': 'D-48213', 'item': 'lamp', 'quantity': None, 'price': 49.9}, KINDS)", want: "False" },
            { why: "A field has another name", call: "right_form({'order_number': 'D-48213', 'item': 'lamp', 'quantity': 1, 'price': 49.9}, KINDS)", want: "False" },
            { why: "The whole answer is null", call: "right_form(None, KINDS)", want: "False" },
          ],
          hint: "The form is wrong when the type of the value is not one of the allowed types.",
        },
        {
          title: "The mask",
          say: "`probabilities` gives each next token its probability. `allowed` holds the tokens that the schema allows here. `total` is the sum of the allowed ones. The others are removed. What is the new probability of an allowed token?",
          code: "def mask(probabilities, allowed):\n    total = 0\n    for token, p in probabilities.items():\n        if token in allowed:\n            total = total + p\n    new = {}\n    for token, p in probabilities.items():\n        if token in allowed:\n            new[token] = ___\n    return new\n",
          fill: ["p / total"],
          tests: [
            { why: "By hand: 50 ÷ 70 and 20 ÷ 70", call: "mask({'quote': 0.5, 'null': 0.2, 'unknown': 0.2, 'the': 0.1}, ['quote', 'null'])", want: "{'quote': 0.7142857, 'null': 0.2857143}", near: 1e-6 },
            { why: "One allowed token gets everything", call: "mask({'fence': 0.9, 'brace': 0.1}, ['brace'])", want: "{'brace': 1.0}", near: 1e-6 },
            { why: "Everything allowed: nothing changes", call: "mask({'a': 0.6, 'b': 0.4}, ['a', 'b'])", want: "{'a': 0.6, 'b': 0.4}", near: 1e-6 },
          ],
          hint: "By hand, you divided 50 by the 70 that are left. So divide by the total of the allowed ones.",
        },
        {
          title: "The values",
          say: "`orders` is the shop’s table. For each order it holds the customer, and each item with how many they bought and the price of one. `customer` is who sent the message. `quantity` is how many the model says go back. When is this quantity not possible?",
          code: "def value_problem(answer, orders, customer):\n    order = answer[\"order\"]\n    if order not in orders:\n        return \"there is no such order\"\n    if orders[order][\"customer\"] != customer:\n        return \"this order is from another customer\"\n    things = orders[order][\"things\"]\n    item = answer[\"item\"]\n    if item not in things:\n        return \"this thing is not in the order\"\n    bought, paid = things[item]\n    quantity = answer[\"quantity\"]\n    if ___:\n        return \"this quantity is not possible\"\n    price = answer[\"price\"]\n    if price is not None and price != paid:\n        return \"the price is not the price in the order\"\n    return \"\"\n",
          fill: ["quantity < 1 or quantity > bought"],
          python: [
            { code: "bought, paid = things[item]", means: "The table holds two numbers for each item. This line gives each of them a name." },
            { code: "quantity = answer[\"quantity\"]", means: "`answer[\"quantity\"]` reads the field `quantity`, as `answer.quantity` does in other languages." },
          ],
          tests: [
            { why: "A keyboard: 45 go back, 1 was bought", call: "value_problem({'order': 'D-73588', 'item': 'keyboard', 'quantity': 45, 'price': 45}, ORDERS, 'C-120')", want: "'this quantity is not possible'" },
            { why: "All that was bought goes back", call: "value_problem({'order': 'D-51077', 'item': 'chair', 'quantity': 2, 'price': 120}, ORDERS, 'C-102')", want: "''" },
            { why: "Two of five lamps go back", call: "value_problem({'order': 'D-38847', 'item': 'lamp', 'quantity': 2, 'price': 30}, ORDERS, 'C-201')", want: "''" },
            { why: "None goes back", call: "value_problem({'order': 'D-51077', 'item': 'chair', 'quantity': 0, 'price': 120}, ORDERS, 'C-102')", want: "'this quantity is not possible'" },
            { why: "The order of another customer", call: "value_problem({'order': 'D-51077', 'item': 'chair', 'quantity': 1, 'price': 120}, ORDERS, 'C-101')", want: "'this order is from another customer'" },
            { why: "An order number that the model made up", call: "value_problem({'order': 'D-12345', 'item': 'lamp', 'quantity': 1, 'price': 49.9}, ORDERS, 'C-101')", want: "'there is no such order'" },
          ],
          hint: "Two things make it impossible: fewer than 1, or more than the customer bought. `or` is true when one of the two is true.",
        },
        {
          title: "What happens next",
          say: "`order` is what the model wrote for the order number, `problem` is what the checks found, and an empty text means nothing. `tries` counts how often you asked the model. Without an order number, only the customer can help. A good answer goes to the customer for a yes. When is it worth asking the model again?",
          code: "def next_step(order, problem, tries):\n    if order is None:\n        return \"ask the customer\"\n    if problem == \"\":\n        return \"show it to the customer\"\n    if ___:\n        return \"ask the model again\"\n    return \"give it to a person\"\n",
          fill: ["tries < 2"],
          tests: [
            { why: "Nothing found", call: "next_step('D-48213', '', 1)", want: "'show it to the customer'" },
            { why: "The first answer failed a check", call: "next_step('D-73588', 'this quantity is not possible', 1)", want: "'ask the model again'" },
            { why: "The second answer failed too", call: "next_step('D-73588', 'this quantity is not possible', 2)", want: "'give it to a person'" },
            { why: "The message has no order number", call: "next_step(None, 'there is no such order', 1)", want: "'ask the customer'" },
          ],
          hint: "Ask once more, and only once. `tries` is 1 after the first answer.",
        },
      ],
      play: `count, wrong = {}, 0
for text, stop, customer, right in STORED:
    if stop != "stop":  # this API says "stop" for the normal end
        step = "cut"
    else:
        answer = json.loads(text)
        order, problem = "", "the form is wrong"
        if right_form(answer, KINDS):
            order, problem = answer["order"], value_problem(answer, ORDERS, customer)
        step = next_step(order, problem, 1)
        if step == "show it to the customer" and answer != right:
            wrong = wrong + 1
    count[step] = count.get(step, 0) + 1

for step, n in count.items():
    print(n, step)
print("of those that your code shows,", wrong, "do not say what the message says")`,
      tries: {
        say: "Try an answer of your own. A press puts the line last and runs it.",
        lines: [
          { name: "a price of 150", code: "answer = json.loads('{\"order\": \"D-48213\", \"item\": \"lamp\", \"quantity\": 1, \"price\": 150}')\nprint(right_form(answer, KINDS))\nprint(value_problem(answer, ORDERS, \"C-101\"))" },
          { name: "a price as text", code: "answer = json.loads('{\"order\": \"D-48213\", \"item\": \"lamp\", \"quantity\": 1, \"price\": \"49.90\"}')\nprint(right_form(answer, KINDS))" },
          { name: "another customer", code: "answer = json.loads('{\"order\": \"D-48213\", \"item\": \"lamp\", \"quantity\": 1, \"price\": 49.9}')\nprint(value_problem(answer, ORDERS, \"C-999\"))" },
        ],
      },
      starter: "def right_form(answer, kinds):\n    # True when the answer is an object with exactly the fields of kinds, each with an allowed type\n    return True\n\ndef mask(probabilities, allowed):\n    # keep the allowed tokens, and divide each probability by their total\n    return probabilities\n\ndef value_problem(answer, orders, customer):\n    # what is wrong with the values, or \"\" when nothing is\n    return \"\"\n\ndef next_step(order, problem, tries):\n    # \"show it to the customer\", \"ask the model again\", \"ask the customer\" or \"give it to a person\"\n    return \"show it to the customer\"\n",
      tests: [
        { why: "The quantity is a text", call: "right_form({'order': 'D-51077', 'item': 'chair', 'quantity': '2', 'price': 120}, KINDS)", want: "False" },
        { why: "All four fields with the right types", call: "right_form({'order': 'D-48213', 'item': 'lamp', 'quantity': 1, 'price': 49.9}, KINDS)", want: "True" },
        { why: "By hand: 50 ÷ 70 and 20 ÷ 70", call: "mask({'quote': 0.5, 'null': 0.2, 'unknown': 0.2, 'the': 0.1}, ['quote', 'null'])", want: "{'quote': 0.7142857, 'null': 0.2857143}", near: 1e-6 },
        { why: "45 keyboards", call: "value_problem({'order': 'D-73588', 'item': 'keyboard', 'quantity': 45, 'price': 45}, ORDERS, 'C-120')", want: "'this quantity is not possible'" },
        { why: "The order of another customer", call: "value_problem({'order': 'D-51077', 'item': 'chair', 'quantity': 1, 'price': 120}, ORDERS, 'C-101')", want: "'this order is from another customer'" },
        { why: "Two of five lamps go back", call: "value_problem({'order': 'D-38847', 'item': 'lamp', 'quantity': 2, 'price': 30}, ORDERS, 'C-201')", want: "''" },
        { why: "The second answer failed too", call: "next_step('D-73588', 'this quantity is not possible', 2)", want: "'give it to a person'" },
        { why: "The message has no order number", call: "next_step(None, 'there is no such order', 1)", want: "'ask the customer'" },
      ],
      hints: [
        "The form is wrong when a value has a type that is not allowed. The mask divides by the total of the allowed tokens.",
        "A quantity is impossible below 1 or above what was bought. Ask the model again only while `tries` is below 2.",
        "`type(value) not in allowed`, `p / total`, `quantity < 1 or quantity > bought` and `tries < 2`.",
      ],
      solution: "def right_form(answer, kinds):\n    if type(answer) is not dict:\n        return False\n    if len(answer) != len(kinds):\n        return False\n    for name, allowed in kinds.items():\n        if name not in answer:\n            return False\n        value = answer[name]\n        if type(value) not in allowed:\n            return False\n    return True\n\ndef mask(probabilities, allowed):\n    total = 0\n    for token, p in probabilities.items():\n        if token in allowed:\n            total = total + p\n    new = {}\n    for token, p in probabilities.items():\n        if token in allowed:\n            new[token] = p / total\n    return new\n\ndef value_problem(answer, orders, customer):\n    order = answer[\"order\"]\n    if order not in orders:\n        return \"there is no such order\"\n    if orders[order][\"customer\"] != customer:\n        return \"this order is from another customer\"\n    things = orders[order][\"things\"]\n    item = answer[\"item\"]\n    if item not in things:\n        return \"this thing is not in the order\"\n    bought, paid = things[item]\n    quantity = answer[\"quantity\"]\n    if quantity < 1 or quantity > bought:\n        return \"this quantity is not possible\"\n    price = answer[\"price\"]\n    if price is not None and price != paid:\n        return \"the price is not the price in the order\"\n    return \"\"\n\ndef next_step(order, problem, tries):\n    if order is None:\n        return \"ask the customer\"\n    if problem == \"\":\n        return \"show it to the customer\"\n    if tries < 2:\n        return \"ask the model again\"\n    return \"give it to a person\"\n",
      then: [
        `The run shows ${COUNTS.checks.use} of the ${N} answers to the customer, and ${COUNTS.checks.usedWrong} of those do not say what the message says. Why did the checks not catch them?`,
        "Each is possible for the order, and no check reads the message. So the customer says yes first. A real check also takes off what already went back.",
        "A real app counts money in whole cents. The lesson on document extraction shows why.",
      ],
    },
  ],
  links: [
    { title: "Creating your first schema", from: "JSON Schema", url: "https://json-schema.org/learn/getting-started-step-by-step", type: "Docs", level: "Easy", length: "10 min", why: "The language of schemas, with a product and its price as the example.", part: "From “Create a schema definition” to the end of “Define required properties”", ask: "A field stands in `properties` and not in `required`. What does that mean?" },
    { title: "Introducing Structured Outputs in the API", from: "OpenAI", url: "https://openai.com/index/introducing-structured-outputs-in-the-api/", type: "Article", level: "Easy", length: "8 min", why: "How a provider made the form hold, with the masked tokens.", part: "“Under the hood”, the parts “Constrained decoding” and “Alternate approaches”", ask: "Why must the allowed tokens change after each token?" },
    { title: "Troubleshooting structured outputs", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/build-with-claude/structured-outputs/troubleshooting", type: "Docs", level: "Medium", length: "5 min", why: "The cases in which the form is not kept, and what to do.", part: "“The JSON is cut off”, “Claude refuses the request” and “A value is made up or missing”", ask: "When may you parse the answer?" },
    { title: "Say What You Mean", from: ".txt", url: "https://blog.dottxt.ai/say-what-you-mean.html", type: "Article", level: "Medium", length: "10 min", why: "How a test of schemas goes wrong when the two prompts differ. The authors sell tools for this.", part: "The start and “The Quick Rebuttal”", ask: "What must be the same in a fair test?" },
  ],
  sources: [
    { title: "Structured model outputs", from: "OpenAI docs", url: "https://developers.openai.com/api/docs/guides/structured-outputs", year: 2026, backs: "JSON mode keeps only valid JSON. A schema takes patterns, does not check values, and keys come in its order. Say when to return null." },
    { title: "JSON Schema limitations", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/build-with-claude/structured-outputs/schema-rules", year: 2026, backs: "Required fields keep their order, and tool inputs can come in any order. Simple patterns work." },
    { title: "XGrammar: Flexible and Efficient Structured Generation", from: "Dong and others", url: "https://arxiv.org/abs/2411.15100", year: 2024, backs: "Forbidden tokens get probability zero, the others keep their ratios, and a token can cross a border of the grammar." },
    { title: "Structured outputs", from: "Ollama docs", url: "https://docs.ollama.com/capabilities/structured-outputs", year: 2026, backs: "Ollama takes a schema in format, and advises to write the schema into the prompt too." },
    { title: "Models", from: "Pydantic docs", url: "https://docs.pydantic.dev/latest/concepts/models/", year: 2026, backs: "Pydantic converts types unless you ask for strict mode." },
    { title: "Let Me Speak Freely?", from: "Tam and others", url: "https://arxiv.org/abs/2408.02442", year: 2024, backs: "A rule on the format can lower the results of tasks that need thinking." },
  ],
};
