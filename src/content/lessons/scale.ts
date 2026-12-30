import walked from "../../data/scale-walk.json";
import model from "../../data/model.json";
import { afterOf, effortOf, scale as measured } from "../../lib/measured";
import { data } from "../../lib/search";
import { build, LONG_LIST, SHORT_LIST } from "../../lesson/scenes/walk-map";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const count = (n: number) => n.toLocaleString("en-US");
/** The plan of another team, for the question about memory. */
const PLANNED = 5_000_000, WIDE = 1536, HALF_BYTES = 2;
const { small, large, filter } = measured;
const usual = effortOf(100), low = large.index[0]!, high = large.index.at(-1)!;
const walk = build(), both = new Set([...walk.top.seen, ...walk.one.seen]).size;
const NUMBERS = ["zero", "one", "two", "three", "four", "five", "six"];
const exact = Math.round(large.exactMs), fast = Math.round(usual.ms);
const PLAN = 10_000_000, times = PLAN / large.pieces, seconds = ((large.exactMs * times) / 1000).toFixed(1);
const pieces = data.sets.section.chunks.length;
const full: NodeId[] = ["question", "pages", "cut", "meaning", "keyword", "join", "prompt", "model", "answer"];
const ride: NodeId[] = ["question", "meaning", "keyword", "join", "prompt", "model", "answer"];
/** The question has come to this box. */
const stop = (at: NodeId): Pipe => ({ show: full, focus: at, past: ride.slice(0, ride.indexOf(at)) });

const size = model.vector.size;
/** A number takes 4 bytes, and so does a link. The lowest layer keeps up to twice as many links as the setting says. */
const BYTES = 4, SETTING = 16;
const numbers = size * BYTES, links = SETTING * 2 * BYTES, gb = (bytes: number, digits = 1) => (bytes / 1e9).toFixed(digits);
const { file } = walked, sum = file.pieces * (file.numbers * BYTES + file.links * 2 * BYTES);
const per100 = (share: number) => Math.round(share * 100);
const walkOf = (m: number) => walked.walk.find((r) => r.links === m)!;
const roomOf = (room: number, rule: boolean) => walked.room.find((r) => r.room === room && r.rule === rule)!;
const four = walkOf(4), listed = roomOf(10, false), ruled = roomOf(10, true);
const { lists } = walked;

const CREATE = "CREATE INDEX ON chunks\nUSING hnsw\n  (embedding vector_cosine_ops)\nWITH (m = 16,\n      ef_construction = 64);";
const QUERY = "SELECT * FROM chunks\nWHERE tenant = 'deskly'\nORDER BY embedding <=> $1\nLIMIT 3;";
const NEAREST = "SELECT * FROM chunks\nORDER BY embedding <=> $1\nLIMIT 3;";
const ROAD = "{'A': ['B'], 'B': ['A', 'C'], 'C': ['B', 'D'], 'D': ['C']}";
const UP = "{'A': 0.1, 'B': 0.2, 'C': 0.3, 'D': 0.4}", TRAP = "{'A': 0.1, 'B': 0.5, 'C': 0.3, 'D': 0.9}";
const DOWN = "{'A': 0.4, 'B': 0.3, 'C': 0.2, 'D': 0.1}", STAR = "{'S': 0.1, 'x': 0.9, 'y': 0.5}";
/** Runs before the code of the reader: the links and the scores of our real chunks. */
const GIVEN = `def links_with(m):
    links = {node: set() for node in range(len(scale_walk["near"]))}
    for node, near in enumerate(scale_walk["near"]):
        for other in near[:max(m, 0)]:
            links[node].add(other)
            links[other].add(node)
    return links

scores = [dict(enumerate(row)) for row in scale_walk["scores"]]

def share(m):
    links = links_with(m)
    total = 0
    for start in links:
        total = total + found_share(scores, links, start)
    return round(total / len(links), 2)
`;
const CLOSEST = "def closest(score, links, here):\n    best = here\n    for node in links[here]:\n        if score[node] > score[___]:\n            best = node\n    return best\n";
const GREEDY = "def greedy(score, links, start):\n    here = start\n    for step in range(len(score)):\n        better = closest(score, links, ___)\n        if better == here:\n            break\n        here = better\n    return here\n";
const SHARE = "def found_share(scores, links, start):\n    found = 0\n    for score in scores:\n        exact = max(score, key=score.get)\n        if greedy(score, links, start) == ___:\n            found = found + 1\n    return found / len(scores)\n";

export const lesson: Lesson = {
  id: "scale", chapter: "search", title: "Vector indexes and access control", line: "Search millions of pages, and show only the allowed ones", minutes: 34, question: "scale",
  see: "How an index finds chunks fast, what it misses and costs, and how each customer gets only their own pages.",
  builds: "The walk of an index in Python, on our real chunks.",
  steps: [
    {
      id: "skip", kind: "show", title: "Skip most of the chunks",
      keep: "A small collection needs no index. A large one links each chunk to close ones, so a search can walk and skip most of them.",
      beats: [
        { say: `Deskly’s ${data.pages.length} pages make only ${pieces} chunks. Now many other shops want the assistant too.\nSoon, **there will be 10 million chunks**.`, pic: "A box for each shop. One of them is Deskly.", panel: scene("skip", 0) },
        { say: `Until now, the search compared the query with every chunk. This is **[[exact-search|exact search]]**.\nFor one query, ${count(small.pieces)} chunks take ${Math.round(small.exactMs)}\u00a0ms, and ten times more take about ten times longer.`, pic: `Two bars: ${Math.round(small.exactMs)} ms, and ${exact} ms.`, panel: scene("skip", 1) },
        { say: "So a small collection needs nothing else. **Exact search misses no chunk**, and there is nothing extra to build.", pic: `The bar of ${count(small.pieces)} chunks is marked as fast enough.`, panel: scene("skip", 2) },
        { say: `And 10 million? That is ${times} times more than ${count(large.pieces)}, so we expect **about ${seconds} seconds**.\nThat is a long wait, because the model starts to write only after the search.`, pic: `A third bar, with ${seconds} seconds. The other two look tiny next to it.`, panel: scene("skip", 3) },
        { say: "So the search has to **skip most of the chunks**. But how can it know which ones?\nThink of our map. Similar chunks stand close together. So when one chunk is close to the query, its surroundings are worth a look.", pic: "A map with many points, and a cross for the query.", panel: scene("skip", 4) },
        { say: "For this, the search must know which chunks stand around another one. So each chunk gets links to a few of the chunks closest to it.\nA link is only a note: “This chunk is close to that one.”", pic: "One point has a ring. Lines join it with a few points next to it.", panel: scene("skip", 5) },
        { say: "The links are made long before the first query. Each new chunk looks for its closest chunks and gets linked to them.\nThe chunks with their links are called an **[[index]]**.", pic: "Now all points have links to their neighbours.", panel: scene("skip", 6) },
        { say: "Points with links between them make a **[[graph|graph]]**.\nIn this graph, each chunk is a node, and a link joins two nodes.", pic: "One link is marked. A node stands at each of its ends.", panel: scene("skip", 7) },
        { say: "Now a search can walk. It starts at one node and compares the query with its neighbours, the nodes that it is linked to.\nIt goes to the closest one and does the same there, until no neighbour is closer.", pic: "A line goes in many short steps from the start to a point near the query.", panel: scene("skip", 8) },
        { say: `The marked chunks are the ones that the search compared with the query: **only ${walk.slow.seen.size} of ${walk.dots.length}.**\nBut it needed ${walk.slow.path.length - 1} short steps. With 10 million chunks, the way would be much longer.`, pic: "The points next to the way are marked. All others are not.", panel: scene("skip", 9) },
        { say: "How were the links made without comparing every chunk with every other? A new chunk walks in the same way, through the chunks that are already there.\nThen it links to the closest ones that it meets.", pic: "A new point. A walk goes to it from the start, and links join it with the closest points.", panel: scene("skip", 24) },
      ],
    },
    {
      id: "skip-ask", kind: "choice",
      ask: "An assistant needs 4 seconds for an answer. Its search over 30,000 chunks takes 10 ms of that. A teammate wants to add an index, to make it faster. What do you say?",
      options: ["Yes, because a search with an index also finds better chunks", "No, because it can save at most 10 ms of the 4 seconds", "Yes, because exact search compares the query with all 30,000"], ok: 1,
      miss: { 0: "An index only skips chunks. It can’t find a better one than a search that compares all of them.", 2: "It does, and that takes only 10 ms. In return, it misses nothing." },
      hint: "Where do the 4 seconds go?",
      then: ["An index saves search time, and here there is little to save. Add one when exact search becomes too slow."],
    },
    {
      id: "layers", kind: "show", title: "Long steps first, then short ones",
      keep: "HNSW has layers: long links on top for the long way, and short links at the bottom for the end.",
      beats: [
        { say: "A long trip uses the motorway first, and small streets only at the end. An index can do the same.\nIt gets **a second map above the first one**. Each of these maps is called a layer.", pic: "Two maps above each other. The lower one has many points, and the upper one has only a few.", panel: scene("skip", 10) },
        { say: "All chunks stand on the lower layer.\nA few of them, picked by chance, stand on the upper layer too.", pic: "A dashed line joins each point of the upper layer with the same point below.", panel: scene("skip", 11) },
        { say: "On the upper layer, each chunk is also linked to its closest neighbours.\nBut these neighbours are far apart, so these links are long.", pic: "Long lines join the few points of the upper layer.", panel: scene("skip", 12) },
        { say: "The search starts on the upper layer, always at the same node. It walks as before: to the neighbour that is closest to the query, again and again.\nBut now, each step is long.", pic: "On the upper layer, a line goes from the start in long steps towards the query.", panel: scene("skip", 13) },
        { say: "When no neighbour is closer, the search **goes one layer down**. The same chunk stands there too, so it goes on from this node.\nHere the links are short, so it can come closer.", pic: "The line goes down to the same point on the lower layer, and then on in short steps.", panel: scene("skip", 14) },
        { say: `Now the way has ${walk.top.path.length - 1} long steps and ${walk.one.path.length - 1} short ones, and not ${walk.slow.path.length - 1}.\nThe marked chunks were compared with the query. Some stand on both layers: they are ${both} chunks, and before there were ${walk.slow.seen.size}.`, pic: "The points near the way are marked. Most points are small and pale.", panel: scene("skip", 15) },
        { say: "This kind of index is called **[[hnsw|HNSW]]**. A real one has far more chunks than our picture.\nAnd the more chunks it has, the more layers it gets.", pic: "The two layers, with the name HNSW.", panel: scene("skip", 16) },
        { say: "Our map shows the idea of the layers. With vectors of hundreds of numbers, one study found little gain from the upper ones.\nThe tools still use them.", pic: "The same two layers. The upper one is faint.", panel: scene("skip", 25) },
      ],
    },
    {
      id: "layers-ask", kind: "choice",
      ask: "Because of a bug, one new chunk is stored with its vector, but gets no link. It is the closest one to a question. What happens?",
      options: ["The walk finds it, because its vector is close to the query", "The walk can’t reach it, but exact search would find it", "The walk finds it, but only after more steps than usual"], ok: 1,
      miss: { 0: "The walk only compares the neighbours of its node. A chunk without a link is nobody’s neighbour.", 2: "More steps do not help. No step leads to a chunk without a link." },
      hint: "How does the walk get from one chunk to the next?",
      then: ["An index finds a chunk only through its links. Exact search needs no links, as it compares every chunk."],
    },
    {
      id: "list", kind: "show", title: "Keep a list, not only one chunk",
      keep: "On the lowest layer, the search keeps a list of candidates. A higher efSearch keeps a longer list: it finds more and takes longer.",
      beats: [
        { say: "Did the walk find the closest chunk? Here is the lower layer near the query.\nThe walk stopped at A, because no neighbour of A is closer. But B is closer, and **A has no link to B**.", pic: "The way ends at A. On the other side of the query stands B, with a ring. No line joins A and B.", panel: scene("skip", 17) },
        { say: `So one chunk is not enough to remember. On the lowest layer, the search **keeps a list of the best chunks** so far, the candidates.\nHere it has room for ${NUMBERS[SHORT_LIST]}. A tick means that the neighbours of a chunk are compared.`, pic: "Next to the map stands the list: A and D with a tick, and E, which is next.", panel: scene("skip", 18) },
        { say: "The search goes on from E, the closest one without a tick. One of its neighbours is B.\nB is closer than all the others, so it goes to the top, and E drops out.", pic: "Lines run from E to its neighbours. The list is now B, A and D.", panel: scene("skip", 19) },
        { say: "B is next. Its new neighbour is too far away for the list. Now all candidates have a tick, so the search stops.\nIt returns the closest ones from the list, and B is first.", pic: "All three candidates, B, A and D, have a tick. B has a ring.", panel: scene("skip", 20) },
        { say: "But **the search still missed a chunk**. C is closer to the query than D, and it is not on the list.\nThe search only sees chunks that a link leads to. No node on its way has a link to C.", pic: "C has a dashed ring. No marked line leads to it.", panel: scene("skip", 21) },
        { say: `What can help? More room in the list. HNSW calls this size **[[ef-search|efSearch]]**.\nA walk without a list is efSearch 1. With room for ${NUMBERS[LONG_LIST]}, the chunk G stays too, and leads to C.`, pic: "The list has six chunks now. Lines run over G to C, which has a ring.", panel: scene("skip", 22) },
        { say: `So a higher efSearch can find more. But **it has a price**, because the search looks at the neighbours of more candidates.\nIt compared ${walk.many.seen.size} chunks and not ${walk.few.seen.size}, and found all three of the closest, not two.`, pic: `Two bars: ${walk.few.seen.size} chunks with efSearch ${SHORT_LIST}, and ${walk.many.seen.size} with efSearch ${LONG_LIST}.`, panel: scene("skip", 23) },
      ],
    },
    {
      id: "list-ask", kind: "choice",
      ask: "A search asks for 10 chunks, with efSearch 10. A colleague raises efSearch to 100 and still asks for 10. What changes?",
      options: ["It returns 100 chunks, so the prompt gets much longer", "It returns 10 chunks, after it has compared more of them", "It returns the same 10 chunks, but it finds them faster"], ok: 1,
      miss: { 0: "efSearch is the room in the list during the search. The number of results is a separate choice.", 2: "A longer list looks at more neighbours, so it takes longer. And the 10 results can change." },
      hint: "What is the list for: the search, or the prompt?",
      then: ["efSearch is the length of the candidate list, not the number of results. The search returns the best 10 from that list, so set it at least as high as that number."],
    },
    {
      id: "miss", kind: "show", title: "Fast, but it can miss some",
      keep: "ANN search can miss close chunks. Its recall says how many of the true top ten it finds, so compare it with exact search.",
      beats: [
        { say: `Our map was small. So we also tried an index with ${count(large.pieces)} chunks of Wikipedia.\nExact search, also called brute force, took ${exact}\u00a0ms for one query. The index took about ${fast}\u00a0ms.`, pic: "A long bar for the exact search, and a very short one for the index.", panel: scene("effort", 0) },
        { say: "An index does **[[ann|approximate nearest neighbour]]** search, or ANN. It can miss close chunks, and no error says so.\nSo we run exact search too. It is slow, but it gives the true top ten.", pic: "A row with the true top ten.", panel: scene("effort", 1) },
        { say: `Then we compare the two lists. In this example, the index **found nine of the ten**.\nWith ${count(measured.questions)} real questions, it found ${usual.found.toFixed(1)} of the true ten on average.`, pic: "Under the top ten, nine ticks and one cross.", panel: scene("effort", 2) },
        { say: "This share is called the recall of the index. It is not [[recall|recall@3]].\nThat one counts how often the right page of a test question is in the first three.", pic: "Two boxes, one for each recall, with what it compares.", panel: scene("effort", 3) },
        { say: `Can the index find more? With a longer list, so a higher efSearch. Until now it was ${usual.effort}.\nMove the slider and watch both bars.`, pic: "Two bars, “Found” and “Time”, and a slider for efSearch.", panel: scene("effort", 4) },
        { say: `From ${low.effort} to ${usual.effort}, **the recall rises clearly**.\nThe index finds ${usual.found.toFixed(1)} of the true ten, and not ${low.found.toFixed(1)}.`, pic: `A table of three values of efSearch. The rows for ${low.effort} and ${usual.effort} are marked.`, panel: scene("effort", 5) },
        { say: `From ${usual.effort} to ${high.effort}, **it rises only a little**, but one query takes about ${Math.round(high.ms / usual.ms)} times as long.\nNo value is right for everybody, so test with real questions.`, pic: `The same table. The rows for ${usual.effort} and ${high.effort} are marked.`, panel: scene("effort", 6) },
      ],
    },
    {
      id: "miss-ask", kind: "choice",
      ask: "Since yesterday, your search takes 2 ms and not 8. The pages are the same. What do you check?",
      options: ["Its recall, compared with exact search", "Nothing, because the same pages give the same results", "The first score, because a high one means that nothing was missed"], ok: 0,
      miss: { 1: "With an index, the settings matter too. Perhaps efSearch is lower now, and the search misses more.", 2: "This score is about the chunk that was found. It says nothing about the chunks that were missed." },
      hint: "The slider changed two values, and the time was only one of them.",
      then: ["Run real queries with exact search too, and count what the index misses."],
    },
    {
      id: "rights", kind: "show", title: "Only your own pages",
      keep: "The filter for rights is part of the search, and the tenant comes from the login.",
      beats: [
        { say: "The search is fast now. But all shops share one index.\nA customer of Deskly asks for a discount, and two of the three closest pages **belong to other shops**.", pic: "A question, and three results from three shops.", panel: scene("rights", 0) },
        { say: "This customer may not see them, and one is even a secret.\nIn a shared system, each shop is called a **[[tenant]]**. A tenant may see only its own pages.", pic: "Deskly’s page is marked “may see it”, and the other two “may not”.", panel: scene("rights", 1) },
        { say: "Is it enough to write “Use only pages of Deskly” into the prompt? An instruction helps, but **is no guarantee**.\nThe secret page is in the prompt too, so the model can still repeat it.", pic: "The instruction and a secret page in the prompt. The answer gives the secret away.", panel: scene("rights", 2) },
        { say: "So this page must never get into the prompt. The search needs a **[[metadata-filter|metadata filter]]**: a condition such as “tenant is Deskly” on each chunk’s metadata.\nBut who names the tenant?", pic: "The filter crosses out two pages. Only “Gift cards” goes into the prompt.", panel: scene("rights", 3) },
        { say: "Not the user, who can type anything.\nSo the app takes the tenant **from the login**. The typed text only says what to look for.", pic: "Two separate ways: from the login to the filter, and from the typed text to “Look for”.", panel: scene("rights", 4) },
        { say: "When does the filter work? Take another search. A simple way takes the best ten of all shops, and then removes the wrong ones. This is post-filtering.\nThis time, none of the ten is Deskly’s, so **nothing is left**.", pic: "Ten results, each with the letter of its shop. None has a D, and all get a cross.", panel: scene("rights", 5) },
        { say: `Was this bad luck? No. Say that Deskly has 1% of all chunks. Then about 1 of 100 results is from Deskly.\nOf ten results, that is ${afterOf(10).back.toFixed(1)} on average. So mostly, nothing is left.`, pic: "A hundred results. Only one has a D, and it is not in the first ten.", panel: scene("rights", 6) },
        { say: `So **the filter must not come last**. One way filters before the search: take Deskly’s chunks, and compare all of them. This is pre-filtering.\nThey are few, so this gives all ${filter.own.back} and misses nothing.`, pic: "Ten results, each with a D and a tick.", panel: scene("rights", 7) },
        { say: "The other way filters during the walk: the walk skips the chunks of others.\nWith a very strict filter, it can miss many, as few links lead to allowed chunks. Then compare all matching ones instead.", pic: "Two cases. Few chunks pass the filter: all are compared. Many pass: the index is walked.", panel: scene("rights", 8) },
        { say: "Some vector databases, such as Qdrant, choose between these two by themselves.\nTell Qdrant first to index the tenant field, before the data goes in.", pic: "The same two cases, after one first step: an index on the tenant field.", panel: scene("rights", 9) },
      ],
    },
    {
      id: "rights-ask", kind: "number", value: 1, tolerance: 0, unit: "of 50",
      ask: "A tenant owns 2% of all chunks, and all chunks are well mixed. The search takes the best 50. Then post-filtering removes the other tenants. About how many are left?",
      hint: "How much is 2% of 50?",
      then: ["About one, or none. The search took 50, and the model gets almost nothing.", `Taking far more helps, but not fully. In our test with a tenant of 1%, the best ${count(afterOf(1000).take)} held ${afterOf(1000).found.toFixed(1)} of its 10 right chunks.`],
    },
    {
      id: "rest", kind: "rest", title: "You have the idea",
      say: "With millions of chunks, an index skips most of them, and a filter keeps each tenant to its own.\nNext come the real tools, fresh pages and the whole picture, then memory, and a walk to build.",
    },
    {
      id: "why", kind: "show", title: "The index in real tools",
      keep: "Tools such as pgvector build the index. Its settings trade recall against memory and time. A filter needs its own index too.",
      beats: [
        { say: "In real work, a library or a database builds the index. pgvector adds vector search to Postgres, and Qdrant is a vector database.\nBoth use HNSW.", pic: "A table with two tools: pgvector and Qdrant.", panel: { p: "table", title: "Two tools with HNSW", head: ["Tool", "What it is"], rows: [["pgvector", "An extension of Postgres"], ["Qdrant", "A vector database"]] } },
        { say: "pgvector starts with exact search, so a small table needs no index at all.\nWhen that gets slow, one command adds an HNSW index.", pic: "The command that adds the index, with its two settings.", panel: { p: "code", text: CREATE, mark: [0, 1, 2] } },
        { say: "The first setting is **[[m-setting|M]]**, the most links that a node keeps on a layer. The lowest layer keeps twice as many.\npgvector takes 16. More links give better recall, but need more memory.", pic: "In the command, m = 16 is marked.", panel: { p: "code", text: CREATE, mark: [3] } },
        { say: "The second is **[[ef-construction|efConstruction]]**, the length of the candidate list while the index is built. The default is 64.\nA higher value gives better recall, but building takes longer.", pic: "In the command, ef_construction = 64 is marked.", panel: { p: "code", text: CREATE, mark: [4] } },
        { say: "The third is efSearch, which works at each query. pgvector takes 40.\nA higher value gives better recall, but each query is slower.", pic: "A second command sets ef_search, and is marked.", panel: { p: "code", text: CREATE + "\n\nSET hnsw.ef_search = 40;", mark: [6] } },
        { say: "`$1` is the vector of the query. `<=>` is the cosine distance: 1 minus the cosine similarity.\nSo the closest chunk comes first. In the index, `vector_cosine_ops` names the same measure.", pic: "A query that sorts the chunks by their distance. That line is marked.", panel: { p: "code", text: NEAREST, mark: [1] } },
        { say: "A query filters with `WHERE`. But pgvector checks this **after the index has given its results**.\nSince 1.0, it scans on when too few are left, up to a limit of 20,000 rows by default.", pic: "A query with a condition on the tenant. That line is marked.", panel: { p: "code", text: QUERY, mark: [1] } },
        { say: "So add a normal index on the tenant too. For a small tenant, Postgres can then take only their chunks, and compare all of them.\nFor a large one, HNSW can work better.", pic: "A command that adds an index on the tenant, above the query.", panel: { p: "code", text: "CREATE INDEX ON chunks\n  (tenant);\n\n" + QUERY, mark: [0, 1] } },
      ],
    },
    {
      id: "copy", kind: "show", title: "The index is a copy",
      keep: "When a page changes or goes away, you re-index it. If not, the index is stale.",
      beats: [
        { say: "The search is fast and private. But where does its text come from?\nNot from the page itself. The index has a copy: the chunks and their vectors.", pic: "A page and its copy in the index. Both say 9.90 euros.", panel: scene("fresh", 0) },
        { say: "One day, Deskly raises the price for fast shipping, and somebody changes the page.\nBut the copy in the index **still has the old price**. Such an index is called stale.", pic: "The page says 12.90 euros, and the copy still says 9.90.", panel: scene("fresh", 1) },
        { say: "Then a customer asks for the price. The search finds the stale copy.\nSo the assistant names the old price, although the page is right.", pic: "The customer’s question, and the wrong answer: 9.90 euros.", panel: scene("fresh", 2) },
        { say: "So each change must reach the index too.\nTo **[[reindex|re-index]]** a page is to cut and embed it again. The new chunks replace the old ones.", pic: "The copy has the new price and a new vector.", panel: scene("fresh", 3) },
        { say: "And when somebody deletes a page? The index does not notice this by itself, so the search can still find the text.\nSo its chunks **must be deleted too**.", pic: "The page “Summer sale” is deleted, but its copy is still there.", panel: scene("fresh", 4) },
        { say: "An update can also get lost, and nobody sees it.\nSo a job **compares two lists**, for example every night: the pages that exist, and the pages in the index. It repairs each difference.", pic: "A table with three pages. One is only in the index, one is missing there, and it says what to do.", panel: scene("fresh", 5) },
      ],
    },
    {
      id: "copy-ask", kind: "choice",
      ask: "Deskly changes its page on returns. A sync job adds the new chunks. Now some answers give the old rule, and some the new one. What went wrong?",
      options: ["The job added the new chunks and kept the old ones", "The model mixes in old text that it learned in training", "The new chunks have no links yet, so they are not found"], ok: 0,
      miss: { 1: "The model did not learn from Deskly’s pages. Both rules come into the prompt from the index.", 2: "Then every answer would give the old rule. Some give the new one, so the new chunks are found." },
      hint: "What stands in the index after the job?",
      then: ["To re-index is to replace: the old chunks go, and the new ones come in. A copy of the rights in the index must change in the same way."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "The login sets the filter, a large shop uses the index, and a reranker comes last, if it helps.",
      beats: [
        { say: "Let us follow a question through the large system. It starts a chat, so it needs no rewrite.\nThe login says which shop it is.", pic: "The box “Question” is marked.", pipe: stop("question"), panel: { p: "stop", lines: ["“How much is fast shipping?”", "Login: Deskly"] } },
        { say: "Deskly’s chunks are few, so vector search compares all of them. A large shop would use the index.", pic: "The box “Vector search” is marked.", pipe: stop("meaning"), panel: { p: "stop", title: "Filter", lines: ["Only pages of Deskly"] } },
        { say: "Keyword search needs the same filter. Without it, a page of another shop could come in here.", pic: "The box “Keyword search” is marked.", pipe: stop("keyword"), panel: { p: "stop", title: "Filter", lines: ["Only pages of Deskly"] } },
        { say: "Fusion makes one list. A [[reranker]] could sort it again, but that takes time. Add one only if your test shows that it helps.", pic: "The box “Fusion” is marked.", pipe: stop("join"), panel: { p: "stop", title: "Rank 1 in the fused list", lines: ["Shipping costs › Fast shipping"] } },
        { say: "The top 3 chunks go into the prompt. All of them belong to Deskly, so no secret of another tenant can come out.", pic: "The box “Prompt” is marked.", pipe: stop("prompt"), panel: { p: "stop", lines: ["Three chunks of Deskly", "“How much is fast shipping?”"] } },
        { say: "The model reads the new price, because the change has reached the index too.", pic: "The box “Model” is marked.", pipe: stop("model"), panel: { p: "stop", lines: ["Reads “12.90 euros”"] } },
        { say: "The customer gets the right price, from a search that is fast, private and up to date. And the test set still catches regressions.", pic: "The box “Answer” is marked.", pipe: stop("answer"), panel: { p: "stop", lines: ["“Fast shipping costs 12.90 euros.”"] } },
      ],
    },
    {
      id: "memory", kind: "show", title: "How much memory does an index need?",
      keep: "Count the bytes before you build: each number of each chunk, and then the links.",
      beats: [
        { say: "A fast index usually stays in **[[ram|memory]]**, the part of a computer that is read very quickly.\nBut memory is limited, and it costs money. So work out the size before you build.", pic: "A small box for the memory, which is fast, and a large box for the disk, which is slow. The index stands in the memory.", panel: scene("bytes", 0) },
        { say: `Start with one chunk. Our model gives it ${size} numbers, and each number usually takes ${BYTES} **[[byte|bytes]]**.\nSo one chunk needs ${size}\u00a0×\u00a0${BYTES}\u00a0=\u00a0${count(numbers)} bytes.`, pic: `One chunk as a row of ${size} numbers. Under it: ${size} × ${BYTES} = ${count(numbers)} bytes.`, panel: scene("bytes", 1) },
        { say: `Now take a million chunks. That is ${count(numbers)} bytes a million times, about ${gb(numbers * 1e6)} billion bytes.\nA billion bytes is 1\u00a0GB. So the numbers alone need ${gb(numbers * 1e6)}\u00a0GB.`, pic: `A block of a million rows, and under it: ${count(numbers)} bytes times a million is ${gb(numbers * 1e6)} GB.`, panel: scene("bytes", 2) },
        { say: `The links need room too. With [[m-setting|M]] = ${SETTING}, the lowest layer keeps up to ${SETTING * 2} links for each node.\nA link takes ${BYTES} bytes, so that is **${links} bytes more for each chunk**.`, pic: `Next to the block of numbers, a thin part for the links: ${links} bytes for each chunk.`, panel: scene("bytes", 3) },
        { say: `Is that too much? A number can also take 2 bytes and not ${BYTES}, which halves the memory for the numbers. This is **[[quantization|quantization]]**.\nSome tools go down to 1 byte or 1 bit. Recall can fall, so test on real questions.`, pic: `The block of numbers is half as wide now: ${count(size * 2)} bytes for each chunk. The part for the links stays the same.`, panel: scene("bytes", 4) },
        { say: "A database needs more than this, for its rows and its other parts.\nSo build a small index, measure its size, and compare that with your count.", pic: "The numbers and the links, and a dashed part for what the database adds.", panel: scene("bytes", 5) },
      ],
    },
    {
      id: "memory-ask", kind: "number", value: (PLANNED * (WIDE * HALF_BYTES + links)) / 1e9, tolerance: 0.4, unit: "GB",
      ask: `A team has ${count(PLANNED)} chunks with ${count(WIDE)} numbers each. Each number takes ${HALF_BYTES} bytes, and M is ${SETTING}. About how many GB does the index need?`,
      hint: "First the bytes for one chunk: numbers and links. The lowest layer has 2 × M links.",
      then: [
        `${count(WIDE * HALF_BYTES)}\u00a0+\u00a0${links}\u00a0=\u00a0${count(WIDE * HALF_BYTES + links)} bytes for each chunk, so ${gb((WIDE * HALF_BYTES + links) * PLANNED, 0)}\u00a0GB. As a formula: numbers\u00a0×\u00a0bytes\u00a0+\u00a0M\u00a0×\u00a02\u00a0×\u00a0${BYTES}. On a real index of ${count(file.pieces)} chunks, with ${count(file.numbers)} numbers of ${BYTES} bytes each, it gives ${gb(sum, 3)}\u00a0GB, and the file has ${gb(file.bytes, 3)}.`,
      ],
    },
    {
      id: "road", kind: "show", title: "One walk, no list",
      keep: "The simplest walk holds one node, and moves only to a neighbour with a higher score.",
      beats: [
        { say: "You know that a walk can stop before it reaches the closest chunk. When exactly, and how often? Take the simplest walk, with one layer and no list.\nIt is called **[[greedy|greedy search]]**, as it always takes the step that looks best now.", pic: "A road of four points, A to D, each linked to the next. A marker stands on A.", panel: scene("road", 0) },
        { say: "Here is a road of four chunks, A to D. Each one is linked only to the chunks next to it.\nEach has a score for the query: A has 0.1, B has 0.5, C has 0.3 and D has 0.9.", pic: "A column for each chunk, as high as its score. B is a small hill, and D is much higher, behind the lower C.", panel: scene("road", 1) },
        { say: "The walk compares the query with all neighbours of its node. It moves to the best one, but only if that score is higher than its own.\nIf none is higher, it stops.", pic: "The marker on A looks at its one neighbour, B.", panel: scene("road", 2) },
      ],
    },
    {
      id: "road-ask", kind: "choice",
      ask: "Now five chunks, A to E, stand on one road. Their scores are 0.2, 0.4, 0.8, 0.7 and 0.9. The walk starts at A. Where does it stop?",
      options: ["At B", "At C", "At E"], ok: 1,
      miss: { 0: "C is a neighbour of B with a higher score, so the walk moves on.", 2: "E has the highest score, but the way leads over D, and D is lower than C." },
      hint: "At each node, the walk looks only at the neighbours, not at the whole road.",
      then: ["It moves from A to B and to C. D is lower than C, so it stops. It never compares E, the closest chunk."],
    },
    {
      id: "real", kind: "show", title: "The same walk on real chunks",
      keep: "We ran the simplest walk on the real chunks of our help pages.",
      beats: [
        { say: `That was a short road. Now we built one layer for the ${walked.pieces} real chunks of our help pages.\nEach chunk is linked to the ${four.links} chunks closest to it, and each link goes both ways.`, pic: `A flat map of ${walked.pieces} points, where points near each other are alike. Links join each one with its closest ones.`, panel: scene("walk", 0) },
        { say: `Then we ran the walk for our ${walked.questions} questions, and we used every chunk once as the start.\nAfter each walk, the exact search told us which chunk was really the closest.`, pic: "One point is marked as a start, and a ring marks the chunk that is closest to one question.", panel: scene("walk", 1) },
      ],
    },
    {
      id: "real-guess", kind: "choice", guess: true,
      ask: "How often did the walk end at the closest chunk?",
      panelAfter: scene("walk", 2),
      options: ["About 90 times in 100", "About 60 times in 100", "About 25 times in 100"], ok: 2, miss: {},
      hint: "The walk has no list and no second try.",
      then: [`In ${per100(four.found)} of 100 walks. It compared ${four.compared.toFixed(0)} of ${walked.pieces} chunks on average, and mostly stopped early.`],
    },
    {
      id: "stuck", kind: "show", title: "Longer lists and better links",
      keep: "A longer list finds more. Links that lead to different places find more too.",
      beats: [
        { say: `Why so bad? One reason: ${lists.pieces} of our chunks are lists of error codes, and they look very much alike.\nAll ${lists.inside} links that these lists choose for themselves go to other lists. So **the lists form a group**.`, pic: `The map again. The ${lists.pieces} lists are squares, and they stand close together, with many links between them.`, panel: scene("repair", 0) },
        { say: `A walk in this group does not easily get out. We looked at walks that started inside, with the closest chunk outside.\n${per100(lists.end / lists.walks)} of 100 **ended at one of these lists**.`, pic: "A walk starts on a square, goes from square to square, and stops there. The ring of the closest chunk is far away.", panel: scene("repair", 1) },
        { say: `What helps? First, the longer list that you know. With efSearch ${listed.room} and not 1, the walk found the closest chunk in ${per100(listed.found)} of 100 walks.\nThat is **better, but not good**.`, pic: `Two bars: ${per100(four.found)} with efSearch 1, and ${per100(listed.found)} with efSearch ${listed.room}.`, panel: scene("repair", 2) },
        { say: "Better links help too. A new chunk first links to its closest one.\nThe next closest gets a link only if it is closer to the new chunk than to each one already linked. So the links **point to different places**.", pic: "A new chunk and three others. The first is linked. The second is nearer to the first than to the new chunk, and gets no link. The third is farther than both, on the other side, and gets one.", panel: scene("repair", 3) },
        { say: `With this rule and efSearch ${ruled.room}, the walk found the closest chunk in ${per100(ruled.found)} of 100 walks, with even fewer links.\nThe rule comes from the paper about HNSW.`, pic: `A third bar: ${per100(ruled.found)}.`, panel: scene("repair", 4) },
        { say: `But take care. This is one layer and ${walked.pieces} chunks, not HNSW, and the walk still compared ${ruled.compared.toFixed(0)} of them.\nSo **a large index needs its own test**.`, pic: `${walked.pieces} small boxes, one for each chunk. ${ruled.compared.toFixed(0)} of them are marked.`, panel: scene("repair", 5) },
      ],
    },
    {
      id: "stuck-ask", kind: "choice",
      ask: "A new chunk already has a link to X. Y has a score of 0.85 to the new chunk and 0.95 to X. Does the rule link Y too?",
      options: ["Yes, because 0.85 is a high score", "No, because Y is closer to X than to the new chunk", "No, because X is closer to the new chunk than Y is"], ok: 1,
      miss: { 0: "The rule does not only look at this score. Y is even closer to X, which the new chunk has already.", 2: "Then a chunk could never get a second link. The rule compares the two scores of Y." },
      hint: "Compare the two scores of Y: to the new chunk, and to X.",
      then: ["0.95 is higher than 0.85, so Y gets no link. The way to Y can go over X."],
    },
    {
      id: "build", kind: "build", title: "Build the walk of an index",
      keep: "You built the greedy walk, and compared it with the exact search.",
      task: [
        "Now you write the walk of a one-layer index, and compare it with the exact search.",
        "`greedy(score, links, start)` starts at the node `start`, moves to the best linked node while that one is better, and gives back the node where it stops. `score` gives each node its score, and `links` gives each node its linked nodes. Each node is one chunk.",
        "`found_share(scores, links, start)` gets one `score` for each question, and gives back the share of questions for which the walk ends at the node with the highest score.",
      ],
      data: ["scale_walk"],
      given: GIVEN,
      parts: [
        {
          title: "The best neighbour",
          say: "This function looks at the node `here` and all nodes linked to it, and gives back the one with the highest score. `best` starts as `here`, and changes only for a higher score. Whose score must a new node beat?",
          code: CLOSEST, fill: ["best"],
          python: [
            { code: "def closest(score, links, here):", means: "This starts a function with the name `closest`. It gets the scores, the links and one node." },
            { code: "for node in links[here]:", means: "`links[here]` holds the nodes linked to `here`. The lines under it run once for each of them." },
            { code: "score[node]", means: "This looks up the score of one node." },
            { code: "return best", means: "This gives the result back." },
          ],
          tests: [
            { why: "The road: from A to B", call: "closest({'A': 0.1, 'B': 0.5}, {'A': ['B']}, 'A')", want: "'B'" },
            { why: "At B, no neighbour is higher", call: "closest({'A': 0.1, 'B': 0.5, 'C': 0.3}, {'B': ['A', 'C']}, 'B')", want: "'B'" },
            { why: "The best one, not the last higher one", call: `closest(${STAR}, {'S': ['x', 'y']}, 'S')`, want: "'x'" },
          ],
          hint: "The second node must be better than the best one so far, not only better than where you started.",
        },
        {
          title: "Walk until nothing is better",
          say: "One step of the walk is `closest`. When it gives back the same node, no neighbour is better, and the walk stops. There are never more steps than nodes. From which node does each step look around?",
          code: GREEDY, fill: ["here"],
          python: [
            { code: "for step in range(len(score)):", means: "This repeats the lines under it, at most once for each node in `score`." },
            { code: "better = closest(score, links, …)", means: "This uses your function from part 1, and saves the node that it gives back." },
            { code: "break", means: "This leaves the loop at once." },
          ],
          tests: [
            { why: "The road from the picture: it stops at B", call: `greedy(${TRAP}, ${ROAD}, 'A')`, want: "'B'" },
            { why: "With rising scores, it goes to the end of the road", call: `greedy(${UP}, ${ROAD}, 'A')`, want: "'D'" },
          ],
          hint: "On the road, the walk went from A to B. Then it looked at the neighbours of B, not of A again.",
        },
        {
          title: "Compare with the exact search",
          say: "The line with `max` is the exact search: it looks at every node and takes the one with the highest score. We count the questions that the walk gets right. When do we count one more?",
          code: SHARE, fill: ["exact"],
          python: [
            { code: "for score in scores:", means: "`scores` holds one table of scores for each question. The lines under it run once for each question." },
            { code: "max(score, key=score.get)", means: "This gives the node with the highest score of all." },
            { code: "return found / len(scores)", means: "`len` counts the questions, so this is the share of questions that were found." },
          ],
          tests: [
            { why: "Two roads: from A, the walk misses one of them", call: `found_share([${UP}, ${TRAP}], ${ROAD}, 'A')`, want: "0.5" },
            { why: "From D, the walk is right both times, also when A is the best", call: `found_share([${DOWN}, ${TRAP}], ${ROAD}, 'D')`, want: "1.0" },
          ],
          hint: "On the road with 0.9 at D, the exact search says D. The walk from A said B, so that one does not count.",
        },
      ],
      play: "print(share(4))",
      tries: {
        say: `\`share(m)\` runs all the walks, with m links for each node. Any whole number from 0 to ${walked.pieces - 1} works. Press one, or change the number yourself.`,
        lines: [2, 4, 8, walked.pieces - 1].map((m) => ({ name: `share(${m})`, code: `print(share(${m}))` })),
      },
      starter: "def greedy(score, links, start):\n    # go to the best linked node, and stop when none is better\n    pass\n\ndef found_share(scores, links, start):\n    # the share of questions for which greedy() ends at the best node of all\n    pass\n",
      tests: [
        { why: "Rising scores: the walk reaches the end of the road", call: `greedy(${UP}, ${ROAD}, 'A')`, want: "'D'" },
        { why: "The road from the picture: D is never seen", call: `greedy(${TRAP}, ${ROAD}, 'A')`, want: "'B'" },
        { why: "The best neighbour, not the last higher one", call: `greedy(${STAR}, {'S': ['x', 'y'], 'x': ['S'], 'y': ['S']}, 'S')`, want: "'x'" },
        { why: "A node without links must not break the search", call: "greedy({'A': 0.1, 'B': 0.2}, {'A': [], 'B': []}, 'A')", want: "'A'" },
        { why: "Two roads: from A, the walk misses one of them", call: `found_share([${UP}, ${TRAP}], ${ROAD}, 'A')`, want: "0.5" },
        { why: "From D, the walk is right both times, also when A is the best", call: `found_share([${DOWN}, ${TRAP}], ${ROAD}, 'D')`, want: "1.0" },
      ],
      hints: [
        "Keep the node where you are, and look at each node in `links[here]`.",
        "`max(links[here], key=score.get, default=here)` is the best neighbour. Stop when its score is not higher than the score of `here`.",
        "The exact search is `max(score, key=score.get)`. Count the questions where `greedy` gives this node, and divide by the number of questions.",
      ],
      solution: CLOSEST.replace("___", "best") + "\n" + GREEDY.replace("___", "here") + "\n" + SHARE.replace("___", "exact"),
      then: [
        `With ${four.links} links it prints ${four.found.toFixed(2)}: the walk found the closest chunk in about one walk in four, as in our test.`,
        `Now press share(${walked.pieces - 1}). It prints 1.0: each chunk is linked to all others, so one step reaches the closest.`,
        "That ends this chapter. You can now go from files to an answer that people can check, for many customers who each see only their own.",
      ],
    },
  ],
  links: [
    { title: "A Visual Guide to HNSW", from: "Chris Fu", url: "https://similarity-search-data-structures.pages.dev/blog/2024-05_visual-guide-to-hnsw", type: "Article", length: "15 min", why: "Walk through the map yourself. The demos show each step, and how the links are made.", level: "Easy", part: "“Hierarchical Navigable Small World”, with its demo", ask: "What does the search do when no neighbour on a layer is closer?" },
    { title: "RAG with permissions", from: "Supabase docs", url: "https://supabase.com/docs/guides/ai/rag-with-permissions", type: "Article", length: "8 min", why: "The filter for rights as a rule in the database, with the SQL.", level: "Medium", part: "“Example”", ask: "Which rule decides what a user may read?" },
    { title: "Hierarchical Navigable Small Worlds", from: "Pinecone", url: "https://www.pinecone.io/learn/series/faiss/hnsw/", type: "Article", length: "5 min", why: "Why a walk stops too early, and what more links cost.", level: "Medium", part: "“Navigable small world graphs”, and the memory part of “HNSW performance”", ask: "Why does a walk stop early more often where nodes have few links?" },
    { title: "Efficient and robust approximate nearest neighbor search", from: "Malkov and Yashunin", url: "https://arxiv.org/abs/1603.09320", type: "Paper", length: "10 min", why: "The rule for choosing links, and the memory of the whole index.", level: "Hard", part: "Figure 2, algorithm 4 and section 4.2.3", ask: "What can the rule reach that closest links alone miss?" },
  ],
  sources: [
    { title: "Efficient and robust approximate nearest neighbor search", from: "Malkov and Yashunin", url: "https://arxiv.org/abs/1603.09320", year: 2016, backs: "HNSW starts on a layer with few points and long links. It can choose links that lead in different directions, and its lowest layer keeps twice as many." },
    { title: "Down with the Hierarchy", from: "Munyampirwa and others", url: "https://arxiv.org/abs/2412.01940", year: 2024, backs: "With vectors of many numbers, a graph with one layer was about as fast and as exact as HNSW." },
    { title: "pgvector", from: "pgvector on GitHub", url: "https://github.com/pgvector/pgvector", year: 2026, backs: "Search is exact until you add an index. HNSW has m = 16, ef_construction = 64 and ef_search = 40 by default. From 1.0, a filtered HNSW search scans on, up to a limit. Numbers can take half the room, or 1 bit." },
    { title: "Filtered vector search", from: "Qdrant", url: "https://qdrant.tech/documentation/search-design/vector-search-filtering/", year: 2026, backs: "Few matching chunks are compared one by one. With many, the search walks the HNSW graph and skips the chunks that fail the filter." },
    { title: "Design a secure multitenant RAG solution", from: "Azure Architecture Center", url: "https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/secure-multitenant-rag", year: 2026, backs: "The app takes the tenant from the login, and only text that the user may see goes to the model." },
    { title: "Changed and deleted files", from: "Azure AI Search docs", url: "https://learn.microsoft.com/en-us/azure/search/search-how-to-index-azure-blob-changed-deleted", year: 2026, backs: "The index does not notice a deleted file by itself, so its text stays until you remove it." },
  ],
};
