import type { Round } from "../types";

export const round: Round = [
  {
    ask: "You get a PDF with 40 pages and many price tables. How do you cut it?",
    fact: {
      say: "Most PDFs have no real table inside, only text at places on a page.\nWhen you read the text out and cut it, the numbers can lose their header row.",
      pic: "Two rows that were cut out of a table: a desk lamp and a desk chair, each with three numbers. Nothing says what the numbers mean.",
      panel: { p: "code", text: "Desk lamp      48    36   12\nDesk chair    189   149    1", note: "The header row was “Product, price, price for shops, pieces in a box”. It is in the chunk before." },
    },
    options: [
      { text: "After every 500 tokens, like any other long text", why: "A cut can fall inside a table. The lower rows then have numbers, and nobody knows what they mean." },
      { text: "Leave the tables out, because search works on sentences", why: "Then the prices are gone, and people will ask for them. The rows only need their column names." },
      { text: "Read the text out, check it, and keep the header with every table part", why: "The check shows what was lost, and with the header each number keeps its meaning." },
    ],
    ok: 2,
    strong: "First I read the text out with a tool that knows tables, and I check some pages by eye. Then I cut at the headings and keep a table in one chunk. If it is too long, I cut between rows and repeat the header row in each chunk. Scanned pages need OCR first.",
  },
  {
    ask: "You use overlap. A teammate wants each chunk to repeat half of the one before, “to be safe”. What do you say?",
    options: [
      { text: "Good. The more overlap, the more answers the search finds", why: "Overlap keeps a short sentence whole at a cut. More of it helped the search with one model in a study, and not with another. It always stores more text twice, so test it." },
      { text: "A little is enough. With half, nearly all text is saved twice", why: "You pay for twice the vectors, and two of your three results can say the same." },
      { text: "Take it out. A good cut never needs any overlap", why: "At clear headings, you may not need it. But a long text without headings has no safe place to cut." },
    ],
    ok: 1,
    strong: "Overlap keeps a sentence at a cut whole, if the sentence is shorter than the overlap. I use it where a text has no clear headings, and I start with 10 to 25 percent. With half, I have about twice as many chunks, and the best results repeat each other. I compare the sizes on real questions.",
  },
  {
    ask: "Small chunks give you a more exact search. But now the model often gets one sentence without the text around it. What do you send?",
    fact: {
      say: "The chunk that you search does not have to be the text that you send.\nEach small chunk can know which section it comes from.",
      pic: "A table. The small chunk is used to search, and it has the name of its section.",
      panel: { p: "table", title: "One small chunk, as it is saved", head: ["Field", "Value"], rows: [["Text for the search", "“Opened headphones and earbuds have a shorter window of 14 days, because we cannot resell them.”"], ["Comes from", "Refund policy › Opened items"]] },
    },
    options: [
      { text: "The whole section that the small chunk comes from", why: "The small chunk finds the place, and the section gives the model enough to understand it." },
      { text: "Only the chunk, because the search has chosen it as the best one", why: "It is the best place, but not enough text. The model can’t know what the sentence belongs to." },
      { text: "The full document, so that nothing can be missing", why: "A long document brings back many topics, and you pay for all of them with every question." },
    ],
    ok: 0,
    strong: "I search with small chunks and send larger ones, which is called parent document retrieval. Each small chunk keeps the id of its section as metadata, so I find the sentence and send the section. If two chunks come from the same section, I send it once. Then I check that the answers get better, because the prompt gets longer.",
  },
];
