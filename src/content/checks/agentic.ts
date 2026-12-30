import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "agentic-1", ask: "An app answers questions about 300 help pages. In a test, one search puts the right page into the prompt for 98 of 100 questions, and no question needs two pages. A teammate wants to change to agentic search. What do you say?", ok: 1, options: [
      o("Yes, as the agent can also find the last 2", "It might, but all 100 questions then pay for several calls. Look at these 2 first: perhaps the page uses other words."),
      o("No, as one search is enough for these questions", "Each question can name its page. An agent would cost more, and it can also leave the search out."),
      o("Yes, but only with a check for each number", "The check repairs a problem that only the agent brings. The fixed search always looks."),
    ] },
    { id: "agentic-2", ask: "A travel agent answers: “The night train takes 9 hours.” The trace shows one search with five titles, and then the answer. One title is “Night trains”. What does your code do with this answer?", ok: 2, options: [
      o("It sends it out, as the right page was among the results", "The model saw only its title. The 9 hours do not come from this page, as nobody opened it."),
      o("It ends the run, as the search has failed", "The search worked well. The page was there, and the model did not open it."),
      o("It sends it back, as no page was opened", "A title is no source for 9 hours. One more try can open the page that is already there."),
    ] },
    { id: "agentic-3", ask: "Users ask an energy company: “Who is my contact?” The page of the user’s town names a region, and the page of the region names the contact. It is always these two pages. What do you build?", ok: 0, options: [
      o("Code that opens the first page, and then the second", "The path never changes, so you can write it down. It costs no extra call, and it leaves nothing out."),
      o("An agent, as the second page is not in the question", "It is true that one search can’t find it. But nobody has to decide anything here, so code can go this way."),
      o("One search that brings ten pages in place of three", "The page of the region does not name the town. It can be missing among ten pages too."),
    ] },
    { id: "agentic-4", ask: "A machine shop has 2,000 pages for parts that look alike. The app now sends 40 pages with each question, and not 5. Fewer answers have a number from nowhere. What do you look for next?", ok: 1, options: [
      o("Nothing, as the numbers now come from real pages", "A number can come from a real page and belong to another part. That is harder to see, and just as wrong."),
      o("Numbers that belong to another part", "With 40 pages that look alike, the model can take the number next to the right one."),
      o("Answers that are too long, as the prompt is longer", "The length of the prompt does not decide the length of the answer. The wrong part does more harm."),
    ] },
    { id: "agentic-5", ask: "A museum’s agent opens the page “Tickets”: “Children 7 euros.” For two children, it answers: “You pay 14 euros.” Your check for numbers stops this, as 14 stands on no page. What do you do?", ok: 2, options: [
      o("I take the check out, as it stops right answers", "Then invented numbers go out again. It is better to repair the case that the check does not know."),
      o("I let it search on until it finds a page with 14", "There is no such page, so this only costs calls, and then the right answer is lost."),
      o("I let the answer name the numbers behind a sum", "Then your code can look for 2 and 7, and do the sum itself. A number that was calculated needs its own rule."),
    ] },
    { id: "agentic-6", ask: "The model writes: “I have searched all help pages, and this information is not there.” The trace of this run has no search. What do you take from that?", ok: 0, options: [
      o("Nobody knows yet if the page is there", "The trace shows what was done, and the text only what the model wrote. The search never ran."),
      o("The page is missing, so somebody must write it", "Perhaps the page is there. Look for it before you write a second one."),
      o("The trace is broken, as the model searched", "Your code runs each tool and writes the trace. A search that it did not run did not happen."),
    ] },
    { id: "agentic-7", ask: "You read 50 failed runs of your agent, and write two checks for what you saw. Then you try them on the same 50 runs, and they find 49. Your boss asks how many failures the checks will find next month. What do you say?", ok: 2, options: [
      o("About 98 of 100, as the test shows", "The checks were made for exactly these runs. New runs can fail in ways that you have not seen."),
      o("About half of them, to be on the safe side", "This number comes from nowhere. A test with new runs can give you a real one."),
      o("I don’t know until I try them on new runs", "The 49 show that the checks do what you built them for. They say little about other failures."),
    ] },
    { id: "agentic-8", ask: "One fixed search reads 500 tokens. The agent reads 6,000 for a question that needs it. You sort first: 70 of 100 questions go to the fixed search, and 30 to the agent. How many input tokens do all 100 read?", ok: 0, options: [
      o("215,000 tokens", "70 × 500 + 30 × 6,000 = 35,000 + 180,000. The 30 questions for the agent make most of it."),
      o("6,500 tokens", "That is one question of each kind. Each kind must be multiplied by how many there are."),
      o("600,000 tokens", "This is what 100 questions read when all of them go to the agent."),
    ] },
    { id: "agentic-9", ask: "A company has 400,000 documents. A teammate says: “The agent can open folders and files by itself. So we can switch our search off, and save its cost.” What do you say?", ok: 1, options: [
      o("Yes, as the agent finds each file if it has enough steps", "With this many files, it opens many and still misses the right one. Each file that it opens costs tokens."),
      o("No, the search finds the files, and the agent reads them", "In a study with about 500,000 documents, an agent without a ranked search did worse than one search."),
      o("No, and the agent should go, as the search is enough", "Questions whose second page is named on the first one still need another search."),
    ] },
];
