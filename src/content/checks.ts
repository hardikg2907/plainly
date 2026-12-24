export interface Check { id: string; ask: string; options: { text: string; why: string }[]; ok: number }

const o = (text: string, why: string) => ({ text, why });

/** The key is the id of the interview question. Three for the lesson, then two sets of three for return days. */
export const CHECKS: Record<string, Check[]> = {
  rag: [
    { id: "rag-1", ask: "Deskly added a new delivery option last week. The assistant tells a customer that it does not exist. Why?", ok: 1, options: [
      o("The assistant checks our website by itself, but it only does that once in a while", "A model does not visit your website. It knows its training and what you send."),
      o("The model learned before the option existed, and nobody sent it the page", "Its training stopped before this, so only a page in the prompt can tell it."),
      o("The model read the new page and did not believe what it said", "It never read the page. Nothing was sent to it."),
    ] },
    { id: "rag-2", ask: "A teammate wants a bigger model to fix the wrong refund days. What do you say?", ok: 0, options: [
      o("Send the refund page with the question. The model needs the fact, not more size", "The fact is in your page, so put the page into the prompt."),
      o("Good idea. A bigger model has read more, so it will know our refund rules by itself", "However big it is, it has not read Deskly’s own pages."),
      o("Better to add one line to the prompt: be very careful and only say true things", "Being careful adds no facts. The model still has not seen the page."),
    ] },
    { id: "rag-3", ask: "Search sends the model the wrong page. The prompt says: say “I don’t know” if the page has no answer. What can you count on?", ok: 2, options: [
      o("It will say “I don’t know”, because a model always follows a rule in its prompt", "A rule is a request, not code. Our small model had it and still answered."),
      o("It will notice the mistake, search again by itself and bring back the right page", "The model only writes from what it gets. It does not search."),
      o("Not much. It may still answer, so show the source and test the search", "The rule helps, but you need other ways to catch a wrong answer."),
    ] },
    { id: "rag-4", ask: "Deskly grows to 5,000 help pages. A teammate says: skip search and send all of them each time. What is wrong with that?", ok: 0, options: [
      o("They may not fit in one call, and you pay for every page on every question", "Each call has a limit, and you pay for each token in it."),
      o("Nothing. More pages can only help, because the model picks the right one from all of them", "There is a limit on the text in one call, and extra pages can distract."),
      o("The model will learn the pages after some days, so you would pay for nothing", "A model does not learn from your calls. You would send the pages every time."),
    ] },
    { id: "rag-5", ask: "The assistant gave a wrong warranty time. The log shows that search sent the delivery page. What do you fix first?", ok: 1, options: [
      o("The model: a larger one will see that the page does not fit the question", "A larger model still answers from what it gets. The right page must arrive."),
      o("The search, so that the right page reaches the model", "The answer can only be as good as the page that search finds."),
      o("The prompt: tell the model in strong words that it must never give a wrong time", "The right fact is still missing, and strong words do not add it."),
    ] },
    { id: "rag-6", ask: "A candidate says: “The model gave a wrong price because it is broken.” What is the better explanation?", ok: 2, options: [
      o("It read our price, and then a random software error changed the number", "It never had the price, so there was nothing to change."),
      o("It has our price stored inside, but it could not find it in time for this call", "Your own prices are not in the model. Only what you send is there."),
      o("It never saw our price, so it wrote one that sounds likely", "A model writes what sounds likely, also when it does not know."),
    ] },
    { id: "rag-7", ask: "A candidate says: “For each question, I put our 5,000 pages into the prompt.” Which step is missing?", ok: 1, options: [
      o("Train the model on the pages first, so that it can understand them when they arrive", "A model can read the text that you send. It needs no training for that."),
      o("Search first, so that only the pages that match go into the prompt", "That is the retrieval step in RAG."),
      o("Let the model answer first, then add the pages so that it can check itself", "The pages must be there before the model writes its answer."),
    ] },
    { id: "rag-8", ask: "A small shop has five short help pages that change often. Does it need a search step?", ok: 2, options: [
      o("Yes. A model can only take one page in each call, so something must choose it", "A call can hold many pages, up to its limit. Five short ones are far below it."),
      o("Yes. Without a search step the model cannot read any page at all", "The model reads whatever is in the prompt. Search only picks what goes in."),
      o("Not yet. Everything fits, so send all five pages with each question", "Search helps when you cannot send everything. Here you can."),
    ] },
    { id: "rag-9", ask: "The assistant sounds very sure about a refund rule. A teammate says that the sure tone shows it is right. What do you say?", ok: 0, options: [
      o("Tone shows nothing. Show the source page, so that people can check it", "A wrong answer comes in the same sure tone as a right one."),
      o("Agree. When a model does not know something, it writes in a careful, unsure way", "It often does not. The answer from the wrong page sounded sure too."),
      o("Agree, as long as the prompt has the rule to say “I don’t know” when unsure", "The rule helps, but the model does not always follow it."),
    ] },
  ],
};
