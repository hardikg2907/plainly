import { afterOf, effortOf, reranker, scale as measured } from "../../lib/measured";
import { data } from "../../lib/search";
import type { Lesson } from "../types";
import { scene } from "./scene";

const count = (n: number) => n.toLocaleString("en-US");
const { small, large, filter } = measured;
const usual = effortOf(100), low = large.index[0]!, high = large.index.at(-1)!;
const exact = Math.round(large.exactMs);
const base = ["question", "pages", "cut", "meaning", "keyword", "join", "prompt", "model", "answer"] as const;

export const scale: Lesson = {
  id: "scale", chapter: "search", title: "Big and private search", minutes: 10, question: "scale",
  see: "You will see how a search skips most of its pieces, what it can miss, and how each customer gets only their own pages.",
  steps: [
    {
      id: "skip", kind: "show", title: "Skip most of the pieces",
      keep: "An index links similar pieces, so the search compares the question with only a small part of them.",
      pipe: { show: [...base], focus: "meaning" },
      beats: [
        { say: `Deskly’s search has ${data.sets.section.chunks.length} pieces. Many other shops want this assistant too, and soon there will be 10 million pieces.`, pic: "A field of small boxes, one for each shop. One of them is Deskly.", panel: scene("skip", 0) },
        { say: `Until now, the search compared the question with every piece. Ten times more pieces take about ten times longer: ${Math.round(small.exactMs)} ms, and then ${exact} ms.`, pic: `Two bars: ${Math.round(small.exactMs)} ms for ${count(small.pieces)} pieces, and ${exact} ms for ${count(large.pieces)}.`, panel: scene("skip", 1) },
        { say: "An [[index]] helps. Before the first question comes, it links each piece to a few similar pieces.", pic: "A map with many points. Short lines link each point to its neighbours.", panel: scene("skip", 2) },
        { say: "The search starts on a thin map with few points and long links. It goes to the neighbour closest to the question, again and again.", pic: "From the start, a line goes over large points with long links towards the question.", panel: scene("skip", 3) },
        { say: "Then it takes small steps on the full map, until no neighbour is closer. This kind of index is called [[hnsw|HNSW]].", pic: "The line goes on in small steps and ends at the closest point. Most points were never compared.", panel: scene("skip", 4) },
      ],
    },
    {
      id: "skip-ask", kind: "choice",
      ask: "A music app has 50 million songs, each with its list of numbers. What does an index change when you search for a similar song?",
      options: ["Each song gets a shorter list, so it is faster to compare", "The search compares your song with only a small part of the others", "The results for every song are saved before, so nothing is compared"], ok: 1,
      miss: { 0: "The lists stay as they are. The search just compares fewer of them.", 2: "Only the links are ready before. The search still compares your song with the ones on its way." },
      hint: "How many points turned teal on the map?",
      then: ["It follows the links from song to song. Nearly all of the 50 million are never compared."],
      panel: scene("skip", 4),
    },
    {
      id: "miss", kind: "show", title: "Fast, but it can miss some",
      keep: "An index can miss close pieces. Compare it with the exact search to see how many.",
      beats: [
        { say: `Comparing everything is called exact search. On ${count(large.pieces)} pieces it took ${exact} ms. With an index, it was about ${Math.round(usual.ms)} ms.`, pic: `Two bars. The one for the exact search is long, and the one for the index is very short.`, panel: scene("effort", 0) },
        { say: "But the search sees only the points on its way. A close piece without a link to them is missed.", pic: "The same map. One close point has a dashed ring, because the walk never met it.", panel: scene("skip", 5) },
        { say: `How often does this happen? Ask the same questions with both searches, and compare the results. Our index found ${usual.found.toFixed(1)} of the true top 10 on average.`, pic: "The true top ten in one row. Under it, nine ticks and one cross.", panel: scene("effort", 1) },
        { say: `One setting says how far the search looks before it stops. If it looks further, it finds more and takes longer: ${low.found.toFixed(1)} of 10, or ${high.found.toFixed(1)}. So measure, and then choose.`, pic: "A table with four settings. From top to bottom, more is found and the time goes up.", panel: scene("effort", 2) },
      ],
    },
    {
      id: "miss-ask", kind: "choice",
      ask: "Since yesterday, your search takes 2 ms and not 8. The pages are the same. A teammate is happy. What do you check?",
      options: ["How many of the true top 10 it still finds", "Nothing, because the same pages give the same results", "The score of the first result, because a high score means that nothing was missed"], ok: 0,
      miss: { 1: "With an index, the setting matters too. Perhaps the search stops earlier now, and misses more.", 2: "This score is about the piece that was found. It says nothing about the pieces that were missed." },
      hint: "Our table had two columns next to the setting.",
      then: ["Speed alone tells you half of the story. Ask some real questions with the exact search too, and count what the fast one misses."],
      panel: scene("effort", 2),
    },
    {
      id: "rights", kind: "show", title: "Only your own pages",
      keep: "The filter for rights is part of the search, and it comes from the login.",
      beats: [
        { say: "All shops share one index, and each shop is called a [[tenant]]. A Deskly customer asks a question, and the closest page belongs to another shop. They may not see it.", pic: "Three results. Two of them belong to other shops and are marked.", panel: scene("rights", 0) },
        { say: "Can you write “use only pages of Deskly” into the prompt? No. The secret page is in the prompt too, and the model can repeat it.", pic: "A prompt with the rule and a secret page. The answer gives the secret code away.", panel: scene("rights", 1) },
        { say: "So the app adds the shop to the search as a filter. It takes the shop from the login, never from what a user types.", pic: "The login says Deskly. The app sends the question and “only pages of Deskly” to the search.", panel: scene("rights", 2) },
        { say: `If you filter after the search, nearly all of the best 10 belong to other shops. A shop with 1% of the pieces keeps ${afterOf(10).back.toFixed(1)} on average.`, pic: "Ten results, all crossed out, because they belong to other shops.", panel: scene("rights", 3) },
        { say: `So the filter must be part of the search. Then it looks only at the pieces of this shop, and you get all ${filter.own.back}.`, pic: "A second row of ten results. All of them belong to this shop.", panel: scene("rights", 4) },
      ],
    },
    {
      id: "rights-ask", kind: "number", value: 1, tolerance: 0, unit: "of 50",
      ask: "A shop owns 2% of all pieces, and the pieces of all shops are well mixed. The search takes the best 50, and then the filter removes the other shops. About how many are left?",
      hint: "How much is 2% of 50?",
      then: ["About one, and sometimes none. The shop may have ten good pieces, but the model gets only one of them.", `Taking more first is a weak repair. We took the best ${count(afterOf(1000).take)} and then filtered. It still found only ${afterOf(1000).found.toFixed(1)} of the 10 right pieces, and it took ${Math.round(afterOf(1000).ms / afterOf(100).ms)} times longer than with 100.`],
      panel: scene("rights", 3),
    },
    {
      id: "copy", kind: "show", title: "The index is a copy",
      keep: "When a page changes or goes away, its pieces in the index must change too.",
      beats: [
        { say: "The index has a copy of every page: the pieces and their numbers. The search looks only at this copy, never at the page.", pic: "A page about fast shipping, and next to it the copy in the index. Both say the same.", panel: scene("fresh", 0) },
        { say: "Then Deskly changes a price. The page is new, but the copy is still old. So the assistant tells a customer the old price.", pic: "The page has the new price, the copy has the old one, and the answer is wrong.", panel: scene("fresh", 1) },
        { say: "So every change must reach the index. A changed page gets new pieces and new numbers. A deleted page loses all of its pieces.", pic: "The copy gets the new price and new numbers. A deleted page loses its pieces.", panel: scene("fresh", 2) },
        { say: "An update can get lost on the way. So compare the two lists every night: which pages exist, and which pages are in the index?", pic: "A table with three pages. One is only in the index, and one is missing there.", panel: scene("fresh", 3) },
      ],
    },
    {
      id: "copy-ask", kind: "choice",
      ask: "A shop leaves and wants all of its pages deleted. A teammate deletes the files and says: “Done.” What is missing?",
      options: ["The pieces of these pages in the index", "A line in the prompt that forbids answers about this shop", "Nothing, because a search can’t find a deleted file"], ok: 0,
      miss: { 1: "The text would still be there, and a prompt can’t protect it.", 2: "The search does not look at the files. It looks at its copy." },
      hint: "Where does the search look?",
      then: ["The index still has the text and its numbers, so the search can still find it. Delete the pieces too, and then search for them as a check. If the index has a copy of the rights, that copy must change in the same way."],
      panel: scene("fresh", 0),
    },
    {
      id: "whole", kind: "show", title: "The whole picture",
      keep: "The login sets the filter, the index makes it fast, and a reranker comes last, if it helps.",
      beats: [
        { say: `Last comes the order. A [[reranker]] can sort the short list again. It took ${(reranker("minilm").ms / 1000).toFixed(1)} seconds or more, and neither of our two helped both groups. So measure first.`, pic: "A table. One reranker changes nothing, and the other one helps plain questions and hurts codes.", panel: scene("price", 4) },
        {
          say: "Now follow a question from Deskly through the large system. Both searches use the same filter.", pic: "A dot moves from the question through vector search, the join, the prompt and the model to the answer.",
          pipe: { show: [...base], ride: ["question", "meaning", "join", "prompt", "model", "answer"] },
          panel: { p: "walk", stops: [
            { at: "question", text: "“How much is fast shipping?” The login says Deskly." },
            { at: "meaning", text: "The search looks only at Deskly’s pieces. Keyword search does the same." },
            { at: "join", text: "Two lists become one. A reranker can sort it again, if it helps." },
            { at: "prompt", text: "The best three pieces go in. None belongs to another shop." },
            { at: "model", text: "It reads the piece with today’s price." },
            { at: "answer", text: "“Fast shipping costs 12.90 euros.”" },
          ] },
        },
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
