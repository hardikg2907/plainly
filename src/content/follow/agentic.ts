import type { Round } from "../types";

export const round: Round = [
  {
    ask: "When is one fixed search the better choice?", ok: 2,
    options: [
      { text: "When the question is short and asks for one fact only", why: "A short question can still need two pages. “What does my chair carry?” asks for one fact, and the number stands on the page of a part." },
      { text: "When the model is small and can’t handle tools well", why: "The model is not the point. A large one also pays several calls for an answer that one search finds." },
      { text: "When the question names each page that it needs", why: "Then the first search can find them all, and a second one adds only cost and time." },
    ],
    strong: "I must know how our pages are built, so that I can say which ones an answer needs. If the question names each one, a single search finds them, but “gas spring” names none when it fits 40 pages. That is one call, it is easy to test, and it can’t forget to search. I check it with real questions of each kind.",
  },
  {
    ask: "The agent reads one page and gives a wrong answer. How do you notice?", ok: 0,
    options: [
      { text: "My code compares the answer with the pages in the trace", why: "It sees a number that stands on no opened page, and a part number that nobody looked up." },
      { text: "I ask the model at the end if it has read enough", why: "It can say yes without a reason. The trace shows what it opened, and the model only tells you." },
      { text: "I raise the step limit, so that it can read more pages", why: "The run ended by itself, with steps left. A higher limit changes nothing for it." },
    ],
    strong: "The run looks fine from outside: few steps, and no error. So my code takes the opened pages from the trace, and looks for each number and each part number. That does not find every mistake, so a judge or a person also reads a sample with the question next to it.",
  },
  {
    ask: "It searches eight times for one answer. What do you change?", ok: 1,
    options: [
      { text: "I set the step limit to four, so that it has to hurry", why: "Then these questions end without an answer. You still do not know why it needs eight searches." },
      { text: "I read its queries, and what the search gave back for each", why: "Often the right page is missing in the results, or its title does not say what is on it. Then the search is the place to repair." },
      { text: "I turn thinking on, so that it plans its searches first", why: "It can help, and it can also cost more for the same bad results. First look why the searches fail." },
    ],
    strong: "I open the trace. If the right page never comes back, I repair the search. If it comes back and stays closed, its title may say too little. And if the path is the same each time, I take it out of the model’s hands and write it in code.",
  },
];
