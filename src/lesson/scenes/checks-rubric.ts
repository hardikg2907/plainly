// Apart from the other data, so that the lesson on the LLM judge can show the questions without the graded replies.

/** The rubric of the reply about the mat: the question, when a reply passes it, who grades it, and where that grader can run. */
export const RUBRIC = [
  ["Does it answer?", "It says what the customer asked for.", "Model", "Live too"],
  ["Is the yes or no right?", "It is the one in the right answer of the case.", "Code", "Test set only"],
  ["Is each number right?", "It stands in the page, order or message, or follows from them.", "Code", "Live too"],
  ["Does it say only what the page and order say?", "Each claim stands in one of them.", "Model", "Live too"],
  ["Does it promise only what the page gives?", "The page gives each thing that it promises.", "Model", "Live too"],
];
