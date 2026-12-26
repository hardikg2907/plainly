import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
  { id: "chunk-1", ask: "A handbook has one long page with 30 topics. It is saved as one chunk, and search nearly never finds it. Why?", ok: 0, options: [
    o("Its one point stands for 30 topics, so it can’t be close to every query", "A chunk for each topic gets its own place on the map."),
    o("Its text is too long, and search leaves out pages with many words", "No page is left out for its length. A model may truncate a very long text, but the page still gets a point."),
    o("Its title is too short, and search looks at the title of a page first", "The title helps, but one title can’t repair 30 mixed topics."),
  ] },
  { id: "chunk-2", ask: "Search finds this chunk: “This takes up to five days.” The customer asked about repairs. What went wrong when the page was cut?", ok: 2, options: [
    o("The chunk is too large, so the time stands between other topics", "It is only one sentence. The problem is that it is too small."),
    o("The chunk should be repeated in the prompt, so that the model believes it", "The model can read it once. But nobody can tell what “this” means."),
    o("The cut took the time away from the thing that it belongs to", "Without its heading and the sentence before, the chunk could be about anything."),
  ] },
  { id: "chunk-3", ask: "A teammate asks you for the best chunk size, as one number for all projects. What do you answer?", ok: 1, options: [
    o("200 words, because small chunks always have the clearest meaning", "Small chunks can lose their subject. In our test, 12 words lost many answers."),
    o("There is none. Cut at the headings and test on real questions", "The text shows where to cut, and the test shows if it works."),
    o("One full page, because then no sentence is ever cut in two", "On long pages this mixes topics and sends a lot of extra text."),
  ] },
  { id: "chunk-4", ask: "With whole pages, search finds as many answers as with sections. A teammate says: “So the chunk size does not matter.” What is missing?", ok: 1, options: [
    o("Nothing. When both find the same number of answers, you can take either one", "The found answers are only one side. Look at what goes into the prompt."),
    o("Whole pages send much more text, and you pay for it with every question", "In our test it was more than twice as many words."),
    o("Whole pages take longer to cut, so the first setup is more expensive", "Whole pages need no cut. The cost comes later, with each question."),
  ] },
  { id: "chunk-5", ask: "Many product pages have the section “Care”. Search finds “Wipe it with a dry cloth”, but for the wrong product. What do you change?", ok: 0, options: [
    o("Put the product name and the heading on each chunk, before you embed it", "Then the chunks are no longer alike, and search can tell them apart."),
    o("Make the chunks smaller, so that each has only one sentence", "Then even more chunks would look the same."),
    o("Delete the section on all pages but one, because the text is the same", "Then the other products have no answer. The text needs its product name."),
  ] },
  { id: "chunk-6", ask: "You get the text of a long interview, without any heading. How do you cut it?", ok: 2, options: [
    o("Keep it as one chunk, because a text without headings has only one topic", "An interview can have many topics. One point can’t stand for all of them."),
    o("One chunk for each sentence, because a sentence is the only clear border", "Many sentences need the one before. Alone, they say too little."),
    o("Into chunks that each repeat the end of the one before", "This is overlap. A sentence at the cut is then in both chunks. If you know who speaks, cut where the speaker changes."),
  ] },
  { id: "chunk-7", ask: "A candidate says: “I cut after every 100 words. It is simple, and it works for all files.” What do you worry about?", ok: 2, options: [
    o("Nothing. A fixed size makes all points on the map equally exact", "The size is equal, but the content is not. A cut can fall anywhere."),
    o("100 words are too many for an embedding model, so it will skip some", "This is a short text for a model. The problem is where the cuts fall."),
    o("Cuts can fall inside a rule, and split a number from its subject", "It is the same problem as “earbuds” in one chunk and “14 days” in the next."),
  ] },
  { id: "chunk-8", ask: "You change the cut from whole pages to sections. How do you find out if this helps?", ok: 0, options: [
    o("Ask the same real questions with both, and count the answers found", "Then only the cut is different, so the numbers can be compared."),
    o("Look at ten chunks, and check that each one reads well", "This is a good first look, but it does not show what search finds."),
    o("Count the chunks, because more chunks mean a more exact search", "Very small chunks give the highest count, and they lost many answers."),
  ] },
  { id: "chunk-9", ask: "Your prompt always gets the top 3 chunks. The model often gets a price list, a return rule and a company history for one small question. What do you check?", ok: 1, options: [
    o("If the model is large enough to read three topics at the same time", "It can read them. But the text costs money and can be avoided."),
    o("If the chunks are too large and hold more than one topic", "A chunk should have one idea, so that the prompt gets only what it needs."),
    o("If the chunks have overlap, so that the topics are connected better", "Overlap repeats the end of a chunk. It does not remove other topics."),
  ] },
];
