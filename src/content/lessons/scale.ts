import walked from "../../data/scale-walk.json";
import model from "../../data/model.json";
import { afterOf, effortOf, scale as measured } from "../../lib/measured";
import { data } from "../../lib/search";
import { build, LONG_LIST, SHORT_LIST } from "../../lesson/scenes/walk-map";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const count = (n: number) => n.toLocaleString("en-US");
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

const ROAD = "{'A': ['B'], 'B': ['A', 'C'], 'C': ['B', 'D'], 'D': ['C']}";
const UP = "{'A': 0.1, 'B': 0.2, 'C': 0.3, 'D': 0.4}", TRAP = "{'A': 0.1, 'B': 0.5, 'C': 0.3, 'D': 0.9}";
const DOWN = "{'A': 0.4, 'B': 0.3, 'C': 0.2, 'D': 0.1}", STAR = "{'S': 0.1, 'x': 0.9, 'y': 0.5}";
/** Runs before the code of the reader: the links and the scores of our real pieces. */
const GIVEN = `def links_with(m):
    links = {piece: set() for piece in range(len(scale_walk["near"]))}
    for piece, near in enumerate(scale_walk["near"]):
        for other in near[:max(m, 0)]:
            links[piece].add(other)
            links[other].add(piece)
    return links

scores = [dict(enumerate(row)) for row in scale_walk["scores"]]

def share(m):
    links = links_with(m)
    total = 0
    for start in links:
        total = total + found_share(scores, links, start)
    return round(total / len(links), 2)
`;
const CLOSEST = "def closest(score, links, here):\n    best = here\n    for piece in links[here]:\n        if score[piece] > score[___]:\n            best = piece\n    return best\n";
const GREEDY = "def greedy(score, links, start):\n    here = start\n    for step in range(len(score)):\n        better = closest(score, links, ___)\n        if better == here:\n            break\n        here = better\n    return here\n";
const SHARE = "def found_share(scores, links, start):\n    found = 0\n    for score in scores:\n        exact = max(score, key=score.get)\n        if greedy(score, links, start) == ___:\n            found = found + 1\n    return found / len(scores)\n";

export const scale: Lesson = {
  id: "scale", chapter: "search", title: "Vector indexes and access control", line: "Search millions of pages, and show only the allowed ones", minutes: 30, question: "scale",
  see: "How an index finds pieces fast, what it misses and costs, and how each customer gets only their own pages.",
  builds: "The walk of an index in Python, on our real pieces.",
  steps: [
    {
      id: "skip", kind: "show", title: "Skip most of the pieces",
      keep: "An index links each piece to a few close ones, so the search can walk and skip most pieces.",
      beats: [
        { say: `The assistant works for Deskly, and its ${data.pages.length} pages make only ${pieces} pieces.\nNow many other shops want it too. Soon, there will be 10 million pieces.`, pic: "A box for each shop. One of them is Deskly.", panel: scene("skip", 0) },
        { say: `Until now, the search compared the question with every piece. How long does this take?\n${count(small.pieces)} pieces take ${Math.round(small.exactMs)}\u00a0ms, and ten times more take about ten times longer.`, pic: `Two bars: ${Math.round(small.exactMs)} ms, and ${exact} ms.`, panel: scene("skip", 1) },
        { say: `And 10 million? That is ${times} times more again, so we expect about ${seconds} seconds.\nThat is a long wait, because the model starts to write only after the search.`, pic: `A third bar, with ${seconds} seconds. The other two look tiny next to it.`, panel: scene("skip", 2) },
        { say: "So the search has to skip most of the pieces. But how can it know which ones?\nThink of our map. Similar pieces stand close together. So when one piece is close to the question, it is worth looking at the pieces around it.", pic: "A map with many points, and a cross for the question.", panel: scene("skip", 3) },
        { say: "For this, the search must know which pieces stand around another one. So each piece gets links to a few of the pieces closest to it.\nA link is only a note: “This piece is close to that one.”", pic: "One point has a ring. Lines join it with a few points next to it.", panel: scene("skip", 4) },
        { say: "We make the links long before the first question. Each new piece looks for its closest pieces and gets linked to them.\nAll the pieces together with their links are called an [[index]].", pic: "Now all points have links to their neighbours.", panel: scene("skip", 5) },
        { say: "Now a search can walk. It starts at one piece and compares the question with its neighbours, the pieces that it is linked to.\nIt goes to the closest one and does the same there, until no neighbour is closer.", pic: "A line goes in many short steps from the start to a point near the question.", panel: scene("skip", 6) },
        { say: `The search compared the question with only ${walk.slow.seen.size} of these ${walk.dots.length} pieces. That is good.\nBut it needed ${walk.slow.path.length - 1} short steps. With 10 million pieces, the way would be much longer.`, pic: "The same map with the long way.", panel: scene("skip", 6) },
      ],
    },
    {
      id: "skip-ask", kind: "choice",
      ask: "A music app has 50 million songs, each with its list of numbers. What does an index change when you search for a similar song?",
      options: ["Each song gets a shorter list, so it is faster to compare", "The search compares your song with only a small part of the others", "The results for every song are saved before, so nothing is compared"], ok: 1,
      miss: { 0: "The lists stay as they are. The search just compares fewer of them.", 2: "Only the links are ready before. The search still compares your song with the ones on its way." },
      hint: "Did the walk go past every point on the map?",
      then: ["It follows the links from song to song. Nearly all of the 50 million are never compared."],
    },
    {
      id: "layers", kind: "show", title: "Long steps first, then short ones",
      keep: "HNSW has layers: long links on top for the long way, and short links at the bottom for the end.",
      beats: [
        { say: "For a long trip, you take the motorway first, and small streets only at the end. An index can do the same.\nIt gets a second map above the first one. Each of these maps is called a layer.", pic: "Two maps above each other. The lower one has all points, and the upper one has only a few.", panel: scene("skip", 8) },
        { say: "All pieces stand on the lower layer. A few of them, picked by chance, stand on the upper layer too.\nThere, each piece is also linked to its closest neighbours. But they are far apart, so these links are long.", pic: "Long lines join the few points of the upper layer.", panel: scene("skip", 9) },
        { say: "The search starts on the upper layer, always at the same piece. It walks as before: to the neighbour that is closest to the question, again and again.\nBut now, each step is long.", pic: "On the upper layer, a line goes from the start in long steps towards the question.", panel: scene("skip", 10) },
        { say: "When no neighbour is closer, the search goes one layer down. The same piece stands there too, so it goes on from this piece.\nHere the links are short, so it can come closer.", pic: "The line goes down to the same point on the lower layer, and then on in short steps.", panel: scene("skip", 11) },
        { say: `Now the way has ${walk.top.path.length - 1} long steps and ${walk.one.path.length - 1} short ones, and not ${walk.slow.path.length - 1}.\nThe marked pieces are the ones that the search compared with the question. There are only ${both}, and before there were ${walk.slow.seen.size}.`, pic: "The points near the way are marked. Most points are small and pale.", panel: scene("skip", 12) },
        { say: "This kind of index is called [[hnsw|HNSW]]. Our picture of it is simple.\nA real one has many more pieces, and more links for each piece. And the more pieces it has, the more layers it gets.", pic: "The same two layers.", panel: scene("skip", 12) },
      ],
    },
    {
      id: "layers-ask", kind: "order",
      ask: "A question comes in. Put the walk through the index in order.",
      items: ["Start at a piece on the upper layer", "Take long steps, until no neighbour is closer", "Go down to the same piece on the lower layer", "Take short steps towards the question"],
      hint: "First the motorway, and then the small streets.",
      then: ["The long links bring the search near the question in a few steps. The short links are needed for the last part, because most pieces stand only on the lower layer."],
    },
    {
      id: "list", kind: "show", title: "Keep a list, not only one piece",
      keep: "On the lowest layer, the search keeps a list of candidates. A longer list finds more and takes longer.",
      beats: [
        { say: "Did the walk find the closest piece? Let us look at the lower layer from above, near the question.\nIt stopped at A, because no neighbour of A is closer. But B is closer, and A has no link to B.", pic: "The way ends at A. On the other side of the question stands B, with a ring. No line joins A and B.", panel: scene("skip", 13) },
        { say: `So it is not enough to remember one piece. On the lowest layer, the search keeps a list of the best pieces so far, the candidates.\nHere it has room for ${NUMBERS[SHORT_LIST]}. A tick means that all neighbours of this piece are compared.`, pic: "Next to the map stands the list: A and D with a tick, and E, which is next.", panel: scene("skip", 14) },
        { say: "The search goes on from E, the closest one without a tick. One of its neighbours is B.\nB is closer than all the others, so it goes to the top. The list has room for three, so E drops out.", pic: "Lines run from E to its neighbours. The list is now B, A and D.", panel: scene("skip", 15) },
        { say: "B is next. It has one new neighbour, but that one is too far away for the list.\nNow all candidates have a tick, so the search stops. The list helped: it found B, the closest piece.", pic: "All three candidates, B, A and D, have a tick. B has a ring.", panel: scene("skip", 16) },
        { say: "But the search still missed a piece. C is closer to the question than D, and it is not on the list.\nThe search only sees pieces that a link leads to. No piece on its way has a link to C.", pic: "C has a dashed ring. No marked line leads to it.", panel: scene("skip", 17) },
        { say: `What can help? More room in the list. With room for ${NUMBERS[LONG_LIST]}, the piece G can stay on it too.\nSo the search also looks at the neighbours of G. From there, the links lead to C.`, pic: "The list has six pieces now. Lines run over G to C, which has a ring.", panel: scene("skip", 18) },
        { say: `So a longer list finds more. But it also has a price, because the search must look at the neighbours of more candidates.\nHere, it compared ${walk.many.seen.size} pieces and not ${walk.few.seen.size}. This takes more time.`, pic: `Two bars: ${walk.few.seen.size} pieces for the list of ${SHORT_LIST}, and ${walk.many.seen.size} for the list of ${LONG_LIST}.`, panel: scene("skip", 19) },
      ],
    },
    {
      id: "list-ask", kind: "choice",
      ask: "A piece is very close to the question, but the index does not return it. What is the most likely reason?",
      options: ["It stands only on the lower layer", "The search met no piece that has a link to it", "Its score was a little too low"], ok: 1,
      miss: { 0: "Most pieces stand only there. The search always ends on the lower layer, so it can find them.", 2: "It never got a score, because the search did not compare it with the question." },
      hint: "Why did the short list miss C?",
      then: ["The search can only reach a piece over links. A longer list opens more ways, but it is no guarantee. Only a search that compares everything can be sure."],
    },
    {
      id: "miss", kind: "show", title: "Fast, but it can miss some",
      keep: "An index can miss close pieces. Compare it with the exact search to see how many.",
      beats: [
        { say: `Our map was small. So we also tried an index with ${count(large.pieces)} pieces of Wikipedia.\nComparing all of them is called exact search, and it took ${exact}\u00a0ms. The index took about ${fast}\u00a0ms.`, pic: "A long bar for the exact search, and a very short one for the index.", panel: scene("effort", 0) },
        { say: "But how many close pieces did the index miss? You get no error, and you still get ten results.\nSo we ask the same question with the exact search too. It is slow, but it finds the true top ten.", pic: "A row with the true top ten.", panel: scene("effort", 1) },
        { say: `Now we compare the two lists. In this example, the index found nine of the ten.\nWith ${count(measured.questions)} real questions, it found ${usual.found.toFixed(1)} of the true ten on average.`, pic: "Under the top ten, nine ticks and one cross.", panel: scene("effort", 2) },
        { say: `Can it find more? You already know how: with a longer list. The room in the list is a setting, and until now it was ${usual.effort}.\nMove the slider and watch both bars.`, pic: "Two bars, “Found” and “Time”, and a slider for the room in the list.", panel: scene("effort", 3) },
        { say: `From ${low.effort} to ${usual.effort}, the index finds clearly more. From ${usual.effort} to ${high.effort}, it finds only a little more, but it needs about ${Math.round(high.ms / usual.ms)} times as long.\nNo setting is right for everybody, so test with your own questions.`, pic: "The same bars and the slider.", panel: scene("effort", 3) },
      ],
    },
    {
      id: "miss-ask", kind: "choice",
      ask: "Since yesterday, your search takes 2 ms and not 8. The pages are the same. A teammate is happy. What do you check?",
      options: ["How many of the true top 10 it still finds", "Nothing, because the same pages give the same results", "The score of the first result, because a high score means that nothing was missed"], ok: 0,
      miss: { 1: "With an index, the setting matters too. Perhaps the list is shorter now, and the search misses more.", 2: "This score is about the piece that was found. It says nothing about the pieces that were missed." },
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
        { say: `So the filter must be a part of the search. An index can still miss pieces here, because most links lead to other shops.\nBut Deskly has few pieces. Compare the question with all of them: all ${filter.own.back} results are Deskly’s, and nothing is missed.`, pic: "Ten results, each with a D and a tick.", panel: scene("rights", 7) },
      ],
    },
    {
      id: "rights-ask", kind: "number", value: 1, tolerance: 0, unit: "of 50",
      ask: "A shop owns 2% of all pieces, and the pieces of all shops are well mixed. The search takes the best 50, and then the filter removes the other shops. About how many are left?",
      hint: "How much is 2% of 50?",
      then: ["About one, and sometimes none. The shop may have ten good pieces, but the model gets only one of them.", `To take more first is a weak repair. In our test, the best ${count(afterOf(1000).take)} still held only ${afterOf(1000).found.toFixed(1)} of the 10 right pieces, and took ${Math.round(afterOf(1000).ms / afterOf(100).ms)} times longer than the best 100.`],
    },
    {
      id: "rest", kind: "rest", title: "You have the idea",
      say: "You know what to do with millions of pages: an index skips most of them, and a filter keeps each shop to its own.\nNext come fresh pages and the whole picture, then the memory of an index, and a walk that you build.",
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
        { say: "Vector search walks through the layers of the index, so it compares only a few of the 10 million pieces. The filter lets only Deskly’s pieces through.", pic: "The box “Vector search” is marked.", pipe: stop("meaning"), panel: { p: "stop", title: "Filter", lines: ["Only pages of Deskly"] } },
        { say: "Keyword search needs the same filter. Without it, a page of another shop could come in here.", pic: "The box “Keyword search” is marked.", pipe: stop("keyword"), panel: { p: "stop", title: "Filter", lines: ["Only pages of Deskly"] } },
        { say: "The join makes one list. A [[reranker]] could sort it again, as with the error codes. That takes time, so add it only if your test shows that it helps.", pic: "The box “Join” is marked.", pipe: stop("join"), panel: { p: "stop", title: "First in the joined list", lines: ["Shipping costs › Fast shipping"] } },
        { say: "The best three pieces go into the prompt. All of them belong to Deskly, so no secret of another shop can come out.", pic: "The box “Prompt” is marked.", pipe: stop("prompt"), panel: { p: "stop", lines: ["Three pieces of Deskly", "“How much is fast shipping?”"] } },
        { say: "The model reads the new price, because the change has reached the index too.", pic: "The box “Model” is marked.", pipe: stop("model"), panel: { p: "stop", lines: ["Reads “12.90 euros”"] } },
        { say: "The customer gets the right price, from a search that is fast, private and up to date.", pic: "The box “Answer” is marked.", pipe: stop("answer"), panel: { p: "stop", lines: ["“Fast shipping costs 12.90 euros.”"] } },
      ],
    },
    {
      id: "memory", kind: "show", title: "How much memory does an index need?",
      keep: "Count the bytes before you build: each number of each piece, and then the links.",
      beats: [
        { say: "A fast index usually stays in [[ram|memory]], the part of a computer that is read very quickly.\nBut memory is limited, and it costs money. So before you build, you work out how much you need.", pic: "A small box for the memory, which is fast, and a large box for the disk, which is slow. The index stands in the memory.", panel: scene("bytes", 0) },
        { say: `Start with one piece. Our model gives it ${size} numbers, and each number usually takes ${BYTES} [[byte|bytes]].\nSo one piece needs ${size}\u00a0×\u00a0${BYTES}\u00a0=\u00a0${count(numbers)} bytes.`, pic: `One piece as a row of ${size} numbers. Under it: ${size} × ${BYTES} = ${count(numbers)} bytes.`, panel: scene("bytes", 1) },
        { say: `Now take a million pieces. That is ${count(numbers)} bytes a million times, about ${gb(numbers * 1e6)} billion bytes.\nA billion bytes is 1\u00a0GB. So the numbers alone need ${gb(numbers * 1e6)}\u00a0GB.`, pic: `A block of a million rows, and under it: ${count(numbers)} bytes times a million is ${gb(numbers * 1e6)} GB.`, panel: scene("bytes", 2) },
        { say: `The links need room too. A common setting is ${SETTING}, and the lowest layer then keeps up to ${SETTING * 2} links for each piece.\nA link takes ${BYTES} bytes, so that is ${links} bytes more for each piece.`, pic: `Next to the block of numbers, a thin part for the links: ${links} bytes for each piece.`, panel: scene("bytes", 3) },
        { say: `Is that too much? A number can also take 2 bytes and not ${BYTES}, which halves the memory for the numbers.\nThe search can then get a little less exact, so you test it on your own questions.`, pic: `The block of numbers is half as wide now: ${count(size * 2)} bytes for each piece. The part for the links stays the same.`, panel: scene("bytes", 4) },
      ],
    },
    {
      id: "memory-ask", kind: "number", value: ((numbers + links) * 1e7) / 1e9, tolerance: 0.4, unit: "GB",
      ask: `The shops will have 10 million pieces, with ${size} numbers each, ${BYTES} bytes for each number, and the same links. About how much memory do they need, in GB?`,
      hint: "First the bytes for one piece: numbers and links. Then 10 million times that.",
      then: [
        `${count(numbers)}\u00a0+\u00a0${links}\u00a0=\u00a0${count(numbers + links)} bytes for each piece, and 10 million times that is ${gb((numbers + links) * 1e7, 0)}\u00a0GB. As a formula: numbers\u00a0×\u00a0${BYTES}\u00a0+\u00a0M\u00a0×\u00a02\u00a0×\u00a0${BYTES}, where M is the setting of ${SETTING}. The text of the pieces is not in this sum.`,
        `We checked this with the index of ${count(file.pieces)} pieces of Wikipedia. Another model made its vectors, with ${count(file.numbers)} numbers each. The formula says ${gb(sum, 3)}\u00a0GB, and the file has ${gb(file.bytes, 3)}\u00a0GB.`,
      ],
    },
    {
      id: "road", kind: "show", title: "One walk, no list",
      keep: "The simplest walk holds one piece, and moves only to a neighbour with a higher score.",
      beats: [
        { say: "You have seen a walk stop before it reached the closest piece. Now we add the scores.\nTake the simplest walk, with one layer and no list. It is called [[greedy|greedy search]], as it always takes the step that looks best now.", pic: "A road of four points, A to D, each linked to the next. A marker stands on A.", panel: scene("road", 0) },
        { say: "Here is a made-up road of four pieces, A to D. Each one is linked only to the pieces next to it.\nEach has a score for the question: A has 0.1, B has 0.5, C has 0.3 and D has 0.9.", pic: "A column for each piece, as high as its score. B is a small hill, and D is much higher, behind the lower C.", panel: scene("road", 1) },
        { say: "The walk compares the question with all neighbours of its piece. It moves to the best one, but only if that score is higher than its own.\nIf none is higher, it stops.", pic: "The marker on A looks at its one neighbour, B.", panel: scene("road", 2) },
      ],
    },
    {
      id: "road-ask", kind: "choice",
      ask: "A has a score of 0.1, B has 0.5, C has 0.3 and D has 0.9. The walk starts at A. Where does it stop?",
      options: ["It stops at B", "It goes on and stops at C", "It goes on and stops at D"], ok: 0,
      miss: { 1: "C has a lower score than B, so the walk does not move from B to C.", 2: "D has the highest score, but the way to it leads over C, and C is lower than B." },
      hint: "At each piece, the walk looks only at the neighbours, not at the whole road.",
      then: ["It moves from A to B. Both neighbours of B are lower, so it stops there. It never compared D, the closest piece."],
    },
    {
      id: "real", kind: "show", title: "The same walk on real pieces",
      keep: "We ran the simplest walk on the real pieces of our help pages.",
      beats: [
        { say: `Our road was made up. So we built one layer for the ${walked.pieces} real pieces of our help pages.\nEach piece is linked to the ${four.links} pieces closest to it, and each link goes both ways.`, pic: `A flat map of ${walked.pieces} points, where points near each other are alike. Links join each one with its closest ones.`, panel: scene("walk", 0) },
        { say: `Then we ran the walk for our ${walked.questions} questions, and we used every piece once as the start.\nAfter each walk, the exact search told us which piece was really the closest.`, pic: "One point is marked as a start, and a ring marks the piece that is closest to one question.", panel: scene("walk", 1) },
      ],
    },
    {
      id: "real-guess", kind: "choice", guess: true,
      ask: "How often did the walk end at the closest piece?",
      panelAfter: scene("walk", 2),
      options: ["About 90 times in 100", "About 60 times in 100", "About 25 times in 100"], ok: 2, miss: {},
      hint: "The walk has no list and no second try.",
      then: [`In ${per100(four.found)} of 100 walks. It compared only ${four.compared.toFixed(0)} of the ${walked.pieces} pieces on average, so it skipped a lot, and it mostly stopped too early.`],
    },
    {
      id: "stuck", kind: "show", title: "Longer lists and better links",
      keep: "A longer list finds more. Links that lead to different places find more too.",
      beats: [
        { say: `Why so bad? ${lists.pieces} of our pieces are lists of error codes, and they look very much alike.\nAll ${lists.inside} links that these lists choose for themselves go to another of these lists. So they form a group.`, pic: `The map again. The ${lists.pieces} lists are squares, and they stand close together, with many links between them.`, panel: scene("repair", 0) },
        { say: `A walk in this group does not easily get out. We looked at the walks that started there, with the closest piece outside.\n${per100(lists.end / lists.walks)} of 100 ended at another of these lists.`, pic: "A walk starts on a square, goes from square to square, and stops there. The ring of the closest piece is far away.", panel: scene("repair", 1) },
        { say: `What helps? First, the list that you know. With room for ${listed.room} pieces and not one, the walk found the closest piece in ${per100(listed.found)} of 100 cases.\nThat is better, but not good.`, pic: `Two bars: ${per100(four.found)} with room for one piece, and ${per100(listed.found)} with room for ${listed.room}.`, panel: scene("repair", 2) },
        { say: "We can also choose better links. A piece first links to its closest one.\nThe next one gets a link only if it is closer to this piece than to each linked neighbour. So the links point to different places.", pic: "A new piece and three others. The first is linked. The second is nearer to the first than to the new piece, and gets no link. The third is on the other side, and gets one.", panel: scene("repair", 3) },
        { say: `With this rule and room for ${ruled.room}, the walk found the closest piece in ${per100(ruled.found)} of 100 cases, with even fewer links.\nThe rule comes from the paper about HNSW.`, pic: `A third bar: ${per100(ruled.found)}.`, panel: scene("repair", 4) },
        { say: `But take care with these numbers. This is one layer and ${walked.pieces} pieces, not HNSW, and the walk still compared ${ruled.compared.toFixed(0)} of the ${walked.pieces}.\nA large index needs its own test.`, pic: "The same three bars.", panel: scene("repair", 5) },
      ],
    },
    {
      id: "stuck-ask", kind: "choice",
      ask: "A new piece gets its links, and it already has one to X. Y has a score of 0.85 to the new piece and 0.95 to X. Does the rule link Y too? The numbers are made up.",
      options: ["Yes, because 0.85 is a high score", "No, because Y is closer to X than to the new piece", "No, because X is closer to the new piece than Y is"], ok: 1,
      miss: { 0: "The rule does not only look at this score. Y is even closer to X, which the new piece has already.", 2: "Then a piece could never get a second link. The rule compares the two scores of Y." },
      hint: "Compare the two scores of Y: to the new piece, and to X.",
      then: ["0.95 is higher than 0.85, so Y gets no link. The way to Y can go over X, and the new piece keeps room for a link to another place."],
    },
    {
      id: "build", kind: "build", title: "Build the walk of an index",
      keep: "You built the greedy walk, and compared it with the exact search.",
      task: [
        "Now you write the walk of a one-layer index, and compare it with the exact search.",
        "`greedy(score, links, start)` starts at the piece `start`, moves to the best linked piece while that one is better, and gives back the piece where it stops. `score` gives each piece its score, and `links` gives each piece its linked pieces.",
        "`found_share(scores, links, start)` gets one `score` for each question, and gives back the share of questions for which the walk ends at the piece with the highest score.",
      ],
      data: ["scale_walk"],
      given: GIVEN,
      parts: [
        {
          title: "The best neighbour",
          say: "This function looks at the piece `here` and all pieces linked to it, and gives back the one with the highest score. `best` starts as `here`, and changes only for a higher score. Whose score must a new piece beat?",
          code: CLOSEST, fill: ["best"],
          python: [
            { code: "def closest(score, links, here):", means: "This starts a function with the name `closest`. It gets the scores, the links and one piece." },
            { code: "for piece in links[here]:", means: "`links[here]` holds the pieces linked to `here`. The lines under it run once for each of them." },
            { code: "score[piece]", means: "This looks up the score of one piece." },
            { code: "return best", means: "This gives the result back." },
          ],
          tests: [
            { why: "The road: from A to B", call: "closest({'A': 0.1, 'B': 0.5}, {'A': ['B']}, 'A')", want: "'B'" },
            { why: "At B, no neighbour is higher", call: "closest({'A': 0.1, 'B': 0.5, 'C': 0.3}, {'B': ['A', 'C']}, 'B')", want: "'B'" },
            { why: "The best one, not the last higher one", call: `closest(${STAR}, {'S': ['x', 'y']}, 'S')`, want: "'x'" },
          ],
          hint: "The second piece must be better than the best one so far, not only better than where you started.",
        },
        {
          title: "Walk until nothing is better",
          say: "One step of the walk is `closest`. When it gives back the same piece, no neighbour is better, and the walk stops. There are never more steps than pieces. From which piece does each step look around?",
          code: GREEDY, fill: ["here"],
          python: [
            { code: "for step in range(len(score)):", means: "This repeats the lines under it, at most once for each piece in `score`." },
            { code: "better = closest(score, links, …)", means: "This uses your function from part 1, and saves the piece that it gives back." },
            { code: "break", means: "This leaves the loop at once." },
          ],
          tests: [
            { why: "The road from your question: it stops at B", call: `greedy(${TRAP}, ${ROAD}, 'A')`, want: "'B'" },
            { why: "With rising scores, it goes to the end of the road", call: `greedy(${UP}, ${ROAD}, 'A')`, want: "'D'" },
          ],
          hint: "On the road, you went from A to B. Then you looked at the neighbours of B, not of A again.",
        },
        {
          title: "Compare with the exact search",
          say: "The line with `max` is the exact search: it looks at every piece and takes the one with the highest score. We count the questions that the walk gets right. When do we count one more?",
          code: SHARE, fill: ["exact"],
          python: [
            { code: "for score in scores:", means: "`scores` holds one table of scores for each question. The lines under it run once for each question." },
            { code: "max(score, key=score.get)", means: "This gives the piece with the highest score of all." },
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
        say: `\`share(m)\` runs all the walks, with m links for each piece. Any whole number from 0 to ${walked.pieces - 1} works. Press one, or change the number yourself.`,
        lines: [2, 4, 8, walked.pieces - 1].map((m) => ({ name: `share(${m})`, code: `print(share(${m}))` })),
      },
      starter: "def greedy(score, links, start):\n    # go to the best linked piece, and stop when none is better\n    pass\n\ndef found_share(scores, links, start):\n    # the share of questions for which greedy() ends at the best piece of all\n    pass\n",
      tests: [
        { why: "Rising scores: the walk reaches the end of the road", call: `greedy(${UP}, ${ROAD}, 'A')`, want: "'D'" },
        { why: "The road from your question: D is never seen", call: `greedy(${TRAP}, ${ROAD}, 'A')`, want: "'B'" },
        { why: "The best neighbour, not the last higher one", call: `greedy(${STAR}, {'S': ['x', 'y'], 'x': ['S'], 'y': ['S']}, 'S')`, want: "'x'" },
        { why: "A piece without links must not break the search", call: "greedy({'A': 0.1, 'B': 0.2}, {'A': [], 'B': []}, 'A')", want: "'A'" },
        { why: "Two roads: from A, the walk misses one of them", call: `found_share([${UP}, ${TRAP}], ${ROAD}, 'A')`, want: "0.5" },
        { why: "From D, the walk is right both times, also when A is the best", call: `found_share([${DOWN}, ${TRAP}], ${ROAD}, 'D')`, want: "1.0" },
      ],
      hints: [
        "Keep the piece where you are, and look at each piece in `links[here]`.",
        "`max(links[here], key=score.get, default=here)` is the best neighbour. Stop when its score is not higher than the score of `here`.",
        "The exact search is `max(score, key=score.get)`. Count the questions where `greedy` gives this piece, and divide by the number of questions.",
      ],
      solution: CLOSEST.replace("___", "best") + "\n" + GREEDY.replace("___", "here") + "\n" + SHARE.replace("___", "exact"),
      then: [
        `With ${four.links} links it prints ${four.found.toFixed(2)}: the walk found the closest piece in about one walk in four, as in our test.`,
        `Now press share(${walked.pieces - 1}). With so many links, it prints 1.0. Why can the walk never miss then? A larger number gives 1.0 too, and a number below 0 counts as 0.`,
      ],
    },
  ],
  links: [
    { title: "A Visual Guide to HNSW", from: "Chris Fu", url: "https://similarity-search-data-structures.pages.dev/blog/2024-05_visual-guide-to-hnsw", type: "Article", length: "15 min", why: "Walk through the map yourself. The demos show each step, and how the links are made.", level: "Easy", part: "“Hierarchical Navigable Small World”, with its demo", ask: "What does the search do when no neighbour on a layer is closer?" },
    { title: "RAG with permissions", from: "Supabase docs", url: "https://supabase.com/docs/guides/ai/rag-with-permissions", type: "Article", length: "8 min", why: "The filter for rights as a rule in the database, with the SQL.", level: "Medium", part: "“Example”", ask: "Which rule decides what a user may read?" },
    { title: "Hierarchical Navigable Small Worlds", from: "Pinecone", url: "https://www.pinecone.io/learn/series/faiss/hnsw/", type: "Article", length: "5 min", why: "Why a walk stops too early, and what more links cost.", level: "Medium", part: "“Navigable small world graphs”, and the memory part of “HNSW performance”", ask: "Why does a walk stop early more often where pieces have few links?" },
    { title: "Efficient and robust approximate nearest neighbor search", from: "Malkov and Yashunin", url: "https://arxiv.org/abs/1603.09320", type: "Paper", length: "10 min", why: "The rule for choosing links, and the memory of the whole index.", level: "Hard", part: "Figure 2, algorithm 4 and section 4.2.3", ask: "What can the rule reach that closest links alone miss?" },
  ],
  sources: [
    { title: "Efficient and robust approximate nearest neighbor search", from: "Malkov and Yashunin", url: "https://arxiv.org/abs/1603.09320", year: 2016, backs: "HNSW starts on a layer with few points and long links. It can choose links that lead in different directions, and its lowest layer keeps twice as many." },
    { title: "pgvector", from: "pgvector on GitHub", url: "https://github.com/pgvector/pgvector", year: 2026, backs: "An index gives up some right results for speed. Compare it with exact search. A common setting for the links is 16, and numbers can be stored in half the room." },
    { title: "Guidelines to choose an index", from: "FAISS", url: "https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index", year: 2026, backs: "The index stays in memory. Each number takes 4 bytes, and the links add to it." },
    { title: "Vector query filters", from: "Azure AI Search docs", url: "https://learn.microsoft.com/en-us/azure/search/vector-search-filters", year: 2026, backs: "A filter after the search can return too few results when it lets only few pieces through." },
    { title: "Vector and embedding weaknesses", from: "OWASP", url: "https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/", year: 2025, backs: "In a shared index, the text of one group can come up for another. The search must know the rights." },
    { title: "Design a secure multitenant RAG solution", from: "Azure Architecture Center", url: "https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/secure-multitenant-rag", year: 2026, backs: "The app takes the tenant from the login, and only text that the user may see goes to the model." },
    { title: "Changed and deleted files", from: "Azure AI Search docs", url: "https://learn.microsoft.com/en-us/azure/search/search-how-to-index-azure-blob-changed-deleted", year: 2026, backs: "The index does not notice a deleted file by itself, so its text stays until you remove it." },
  ],
};
