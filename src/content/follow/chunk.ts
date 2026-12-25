import type { Round } from "../types";

export const round: Round = [
  {
    ask: "You get a PDF with 40 pages and many price tables. How do you cut it?",
    fact: {
      say: "Most PDFs have no real table inside, only text at places on a page.\nWhen you read the text out and cut it, the numbers can lose their header row.",
      pic: "Two rows that were cut out of a made-up table: a desk lamp and a desk chair, each with three numbers. Nothing says what the numbers mean.",
      panel: { p: "code", text: "Desk lamp      48    36   12\nDesk chair    189   149    1", note: "A made-up piece of a table. The header row was “Product, price, price for shops, pieces in a box”. It is in the piece before." },
    },
    options: [
      { text: "After every 500 tokens, like any other long text", why: "A cut can fall inside a table. The lower rows then have numbers, and nobody knows what they mean." },
      { text: "Leave the tables out, because search works on sentences", why: "Then the prices are gone, and people will ask for them. The rows only need their names." },
      { text: "Read the text out, check it, and keep the header with every table part", why: "The check shows what was lost, and with the header each number keeps its meaning." },
    ],
    ok: 2,
    strong: "First I read the text out with a tool that knows tables, and I check some pages by eye. Then I cut at the headings and keep a table in one piece. If it is too long, I cut between rows and repeat the header row on each part. Scanned pages need text recognition first.",
  },
  {
    ask: "You use overlap. A teammate wants each piece to repeat half of the one before, “to be safe”. What do you say?",
    options: [
      { text: "Good. The more overlap, the more answers the search finds", why: "Overlap saves a sentence at a cut. More of it mostly gives you the same text twice in the results." },
      { text: "A little is enough. With half, nearly all text is saved twice", why: "You pay for twice the vectors, and two of your three results can say the same." },
      { text: "Take it out. A good cut never needs any overlap", why: "At clear headings, you may not need it. But a long text without headings has no safe place to cut." },
    ],
    ok: 1,
    strong: "Overlap saves a sentence that falls on a cut. I use it where a text has no clear headings, and I start with 10 to 25 percent. With half, I have about twice as many pieces, and the best results repeat each other. I compare the sizes on real questions.",
  },
  {
    ask: "Small pieces give you a more exact search. But now the model often gets one sentence without the text around it. What do you send?",
    fact: {
      say: "The piece that you search does not have to be the text that you send.\nEach small piece can know which section it comes from.",
      pic: "A table. The small piece is used to search, and it has the name of its section.",
      panel: { p: "table", title: "One small piece, as it is saved", head: ["Field", "Value"], rows: [["Text for the search", "“For earbuds, it is 14 days when they are open.”"], ["Comes from", "Refund policy › Opened items"]] },
    },
    options: [
      { text: "The whole section that the small piece comes from", why: "The small piece finds the place, and the section gives the model enough to understand it." },
      { text: "Only the piece, because the search has chosen it as the best one", why: "It is the best place, but not enough text. The model can’t know what the sentence belongs to." },
      { text: "The full document, so that nothing can be missing", why: "A long document brings back many topics, and you pay for all of them with every question." },
    ],
    ok: 0,
    strong: "I search with small pieces and send larger ones. Each small piece keeps the id of its section, so I find the sentence and send the section. If two pieces come from the same section, I send it once. Then I check that the answers get better, because the prompt gets longer.",
  },
];
