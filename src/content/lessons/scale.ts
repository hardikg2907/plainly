import { afterOf, effortOf, scale as measured } from "../../lib/measured";
import { data } from "../../lib/search";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const count = (n: number) => n.toLocaleString("en-US");
const { small, large, filter } = measured;
const usual = effortOf(100);
const exact = Math.round(large.exactMs), fast = Math.round(usual.ms);
const PLAN = 10_000_000, times = PLAN / large.pieces, seconds = ((large.exactMs * times) / 1000).toFixed(1);
const pieces = data.sets.section.chunks.length;
const full: NodeId[] = ["question", "pages", "cut", "meaning", "keyword", "join", "prompt", "model", "answer"];
const ride: NodeId[] = ["question", "meaning", "keyword", "join", "prompt", "model", "answer"];
/** The question has come to this box. */
const stop = (at: NodeId): Pipe => ({ show: full, focus: at, past: ride.slice(0, ride.indexOf(at)) });

export const scale: Lesson = {
  id: "scale", chapter: "search", title: "Big and private search", minutes: 13, question: "scale",
  see: "You will see how a search skips most of its pieces, what it can miss, and how each customer gets only their own pages.",
  steps: [
    {
      id: "skip", kind: "show", title: "Skip most of the pieces",
      keep: "An index links similar pieces, so the search compares the question with only a small part of them.",
      beats: [
        { say: `The assistant works for Deskly, and its search has only ${pieces} pieces.\nNow many other shops want it too. Soon, there will be 10 million pieces.`, pic: "A box for each shop. One of them is Deskly.", panel: scene("skip", 0) },
        { say: `Until now, the search compared the question with every piece. How long does this take?\n${count(small.pieces)} pieces take ${Math.round(small.exactMs)}\u00a0ms, and ten times more take about ten times longer.`, pic: `Two bars: ${Math.round(small.exactMs)} ms, and ${exact} ms.`, panel: scene("skip", 1) },
        { say: `And 10 million? That is ${times} times more again, so we expect about ${seconds} seconds.\nThat is a long wait, because the model starts to write only after the search.`, pic: `A third bar, with ${seconds} seconds. The other two look tiny next to it.`, panel: scene("skip", 2) },
        { say: "So the search has to skip most of the pieces. We prepare this before the first question comes.\nWe link each piece to a few similar pieces. These links are called an [[index]].", pic: "A map with many points. Short lines link the neighbours.", panel: scene("skip", 3) },
        { say: "Now the search can go from piece to piece. But with short links, a long way takes many steps.\nSo there is a second map above this one, with only a few of the points and long links.", pic: "A map with few points and long links appears above the first one.", panel: scene("skip", 4) },
        { say: "The search starts on the upper map. It compares the question with the points that are linked to its place, and goes to the closest one.\nThen it does the same from there.", pic: "On the upper map, a line goes over long links towards the question.", panel: scene("skip", 5) },
        { say: "When no linked point is closer, the search goes down to the same point on the lower map.\nThere it goes on in short steps, until it has found the closest piece.", pic: "The line goes down, and then over short links to the closest piece.", panel: scene("skip", 6) },
        { say: "The search compared the question only with the marked points. It skipped all the others.\nAn index with maps like these is called [[hnsw|HNSW]].", pic: "The points near the way are marked. Most points are small and pale.", panel: scene("skip", 7) },
      ],
    },
    {
      id: "skip-ask", kind: "choice",
      ask: "A music app has 50 million songs, each with its list of numbers. What does an index change when you search for a similar song?",
      options: ["Each song gets a shorter list, so it is faster to compare", "The search compares your song with only a small part of the others", "The results for every song are saved before, so nothing is compared"], ok: 1,
      miss: { 0: "The lists stay as they are. The search just compares fewer of them.", 2: "Only the links are ready before. The search still compares your song with the ones on its way." },
      hint: "Did the search look at every point on the two maps?",
      then: ["It follows the links from song to song. Nearly all of the 50 million are never compared."],
    },
    {
      id: "miss", kind: "show", title: "Fast, but it can miss some",
      keep: "An index can miss close pieces. Compare it with the exact search to see how many.",
      beats: [
        { say: `How much time does this save? We searched ${count(large.pieces)} pieces in both ways.\nComparing all of them is called exact search, and it took ${exact}\u00a0ms. The index took about ${fast}\u00a0ms.`, pic: "A long bar for the exact search, and a very short one for the index.", panel: scene("effort", 0) },
        { say: "But the search sees only the points that are linked to its way.\nThis point is close to the question too. No point on the way has a link to it, so the search missed it.", pic: "The two maps with the way. One close point has a dashed ring: missed.", panel: scene("skip", 8) },
        { say: "How do you notice this? There is no error, and you still get ten results.\nSo we ask the same question with the exact search too. It is slow, but it finds the true top ten.", pic: "A row with the true top ten.", panel: scene("effort", 1) },
        { say: `Now we compare the two lists. In this example, the index found nine of the ten.\nWith ${count(measured.questions)} real questions, it found ${usual.found.toFixed(1)} of the true ten on average.`, pic: `Under the top ten, nine ticks and one cross.`, panel: scene("effort", 2) },
        { say: "Can the index find more? Yes, when it looks further before it stops. But then it takes longer.\nMove the slider and watch both bars. No setting is right for everybody, so test with your own questions.", pic: "Two bars, “Found” and “Time”, and a slider for how far the search looks.", panel: scene("effort", 3) },
      ],
    },
    {
      id: "miss-ask", kind: "choice",
      ask: "Since yesterday, your search takes 2 ms and not 8. The pages are the same. A teammate is happy. What do you check?",
      options: ["How many of the true top 10 it still finds", "Nothing, because the same pages give the same results", "The score of the first result, because a high score means that nothing was missed"], ok: 0,
      miss: { 1: "With an index, the setting matters too. Perhaps the search stops earlier now, and misses more.", 2: "This score is about the piece that was found. It says nothing about the pieces that were missed." },
      hint: "The slider changed two values, and the time was only one of them.",
      then: ["Ask some real questions with the exact search too, and count what the fast one misses."],
    },
    {
      id: "rights", kind: "show", title: "Only your own pages",
      keep: "The filter for rights is part of the search, and it comes from the login.",
      beats: [
        { say: "The search is fast now. But all shops share one index.\nA customer of Deskly asks for a discount, and two of the three closest pages belong to other shops.", pic: "A question, and three results from three shops.", panel: scene("rights", 0) },
        { say: "This customer may not see them, and one is even a secret.\nIn a shared system, each shop is called a [[tenant]]. A tenant may see only its own pages.", pic: "Deskly’s page is marked “may see it”, and the other two “may not”.", panel: scene("rights", 1) },
        { say: "Can we write “Use only pages of Deskly” into the prompt? You know that a rule helps, but is no guarantee.\nThe secret page is in the prompt too, so the model can still repeat it.", pic: "The rule and a secret page in the prompt. The answer gives the secret away.", panel: scene("rights", 2) },
        { say: "So this page must never get into the prompt. The search needs a filter that leaves it out.\nBut who names the shop?", pic: "The filter crosses out two pages. Only “Gift cards” goes into the prompt.", panel: scene("rights", 3) },
        { say: "Not the user. They can type anything, even another shop’s name.\nSo the app takes the shop from the login. The typed text only says what to look for.", pic: "Two separate ways: from the login to the filter, and from the typed text to “Look for”.", panel: scene("rights", 4) },
        { say: "When does the filter work? We could take the best ten results of all shops, and then remove the wrong ones.\nBut none of these ten belongs to Deskly, so nothing is left.", pic: "Ten results, each with the letter of its shop. None has a D, and all get a cross.", panel: scene("rights", 5) },
        { say: `Was this bad luck? No. Say that Deskly has 1% of all pieces. Then about 1 of 100 results is from Deskly.\nOf ten results, that is ${afterOf(10).back.toFixed(1)} on average. So mostly, nothing is left.`, pic: "A hundred results. Only one has a D, and it is not in the first ten.", panel: scene("rights", 6) },
        { say: `So the filter must be a part of the search, which then looks only at the pieces of this shop.\nNow all ${filter.own.back} results belong to Deskly.`, pic: "Ten results, each with a D and a tick.", panel: scene("rights", 7) },
      ],
    },
    {
      id: "rights-ask", kind: "number", value: 1, tolerance: 0, unit: "of 50",
      ask: "A shop owns 2% of all pieces, and the pieces of all shops are well mixed. The search takes the best 50, and then the filter removes the other shops. About how many are left?",
      hint: "How much is 2% of 50?",
      then: ["About one, and sometimes none. The shop may have ten good pieces, but the model gets only one of them.", `To take more first is a weak repair. In our test, the best ${count(afterOf(1000).take)} still held only ${afterOf(1000).found.toFixed(1)} of the 10 right pieces, and took ${Math.round(afterOf(1000).ms / afterOf(100).ms)} times longer than the best 100.`],
    },
    {
      id: "copy", kind: "show", title: "The index is a copy",
      keep: "When a page changes or goes away, its pieces in the index must change too.",
      beats: [
        { say: "The search is fast and private now. But where does its text come from?\nNot from the page itself. The index has a copy of each page: its pieces and their numbers.", pic: "A page and its copy in the index. Both say 9.90 euros.", panel: scene("fresh", 0) },
        { say: "One day, Deskly raises the price for fast shipping, and somebody changes the page.\nBut the copy in the index still has the old price.", pic: "The page says 12.90 euros, and the copy still says 9.90.", panel: scene("fresh", 1) },
        { say: "Then a customer asks for the price. The search finds the old copy.\nSo the assistant names the old price, although the page is right.", pic: "The customer’s question, and the wrong answer: 9.90 euros.", panel: scene("fresh", 2) },
        { say: "So each change must reach the index too.\nWe cut the changed page again. The new pieces get new numbers, and they replace the old ones.", pic: "The copy has the new price and new numbers.", panel: scene("fresh", 3) },
        { say: "And when somebody deletes a page? The index does not notice this by itself, so the search can still find the text.\nSo we delete its pieces too.", pic: "The page “Summer sale” is deleted, but its copy is still there.", panel: scene("fresh", 4) },
        { say: "An update can also get lost, and nobody sees it.\nSo we compare two lists, for example every night: the pages that exist, and the pages in the index. Where they differ, we repair the index.", pic: "A table with three pages. One is only in the index, one is missing there, and it says what to do.", panel: scene("fresh", 5) },
      ],
    },
    {
      id: "copy-ask", kind: "choice",
      ask: "A shop leaves and wants all of its pages deleted. A teammate deletes the files and says: “Done.” What is missing?",
      options: ["The pieces of these pages in the index", "A line in the prompt that forbids answers about this shop", "Nothing, because a search can’t find a deleted file"], ok: 0,
      miss: { 1: "The text would still be there, and a prompt can’t protect it.", 2: "The search does not look at the files. It looks at its copy." },
      hint: "Where does the search look?",
      then: ["The search can still find the text in the index. Delete the pieces too, and then search for them as a check. A copy of the rights in the index must change in the same way."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "The login sets the filter, the index makes it fast, and a reranker comes last, if it helps.",
      beats: [
        { say: "Let us follow a question through the large system. The app knows the shop from the login.", pic: "The box “Question” is marked.", pipe: stop("question"), panel: { p: "stop", lines: ["“How much is fast shipping?”", "Login: Deskly"] } },
        { say: "The index keeps vector search fast, even with 10 million pieces. The filter lets only Deskly’s pieces through.", pic: "The box “Vector search” is marked.", pipe: stop("meaning"), panel: { p: "stop", title: "Filter", lines: ["Only pages of Deskly"] } },
        { say: "Keyword search needs the same filter. Without it, a page of another shop could come in here.", pic: "The box “Keyword search” is marked.", pipe: stop("keyword"), panel: { p: "stop", title: "Filter", lines: ["Only pages of Deskly"] } },
        { say: "The join makes one list. A [[reranker]] could sort it again, as with the error codes. That takes time, so add it only if your test shows that it helps.", pic: "The box “Join” is marked.", pipe: stop("join"), panel: { p: "stop", title: "First in the joined list", lines: ["Shipping costs › Fast shipping"] } },
        { say: "The best three pieces go into the prompt. All of them belong to Deskly, so no secret of another shop can come out.", pic: "The box “Prompt” is marked.", pipe: stop("prompt"), panel: { p: "stop", lines: ["Three pieces of Deskly", "“How much is fast shipping?”"] } },
        { say: "The model reads the new price, because the change has reached the index too.", pic: "The box “Model” is marked.", pipe: stop("model"), panel: { p: "stop", lines: ["Reads “12.90 euros”"] } },
        { say: "The customer gets the right price, from a search that is fast, private and up to date.", pic: "The box “Answer” is marked.", pipe: stop("answer"), panel: { p: "stop", lines: ["“Fast shipping costs 12.90 euros.”"] } },
      ],
    },
  ],
  links: [
    { title: "A Visual Guide to HNSW", from: "Chris Fu", url: "https://similarity-search-data-structures.pages.dev/blog/2024-05_visual-guide-to-hnsw", type: "Article", length: "15 min", why: "Walk through the map yourself. The demos show each step, and how the links are made." },
    { title: "RAG with permissions", from: "Supabase docs", url: "https://supabase.com/docs/guides/ai/rag-with-permissions", type: "Article", length: "8 min", why: "The filter for rights as a rule in the database, with the SQL." },
  ],
  sources: [
    { title: "Efficient and robust approximate nearest neighbor search", from: "Malkov and Yashunin", url: "https://arxiv.org/abs/1603.09320", year: 2016, backs: "HNSW starts on a layer with few points and long links, and goes down to the layer with all points." },
    { title: "pgvector", from: "pgvector on GitHub", url: "https://github.com/pgvector/pgvector", year: 2026, backs: "An index gives up some right results for speed. Compare it with exact search. Tenants need their own part." },
    { title: "Vector query filters", from: "Azure AI Search docs", url: "https://learn.microsoft.com/en-us/azure/search/vector-search-filters", year: 2026, backs: "A filter after the search can return too few results when it lets only few pieces through." },
    { title: "Vector and embedding weaknesses", from: "OWASP", url: "https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/", year: 2025, backs: "In a shared index, the text of one group can come up for another. The search must know the rights." },
    { title: "Design a secure multitenant RAG solution", from: "Azure Architecture Center", url: "https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/secure-multitenant-rag", year: 2026, backs: "The app takes the tenant from the login, and only text that the user may see goes to the model." },
    { title: "Changed and deleted files", from: "Azure AI Search docs", url: "https://learn.microsoft.com/en-us/azure/search/search-how-to-index-azure-blob-changed-deleted", year: 2026, backs: "The index does not notice a deleted file by itself, so its text stays until you remove it." },
  ],
};
