import { describe, expect, it } from "vitest";
import { lesson as rag } from "@/content/lessons/rag";
import pages from "../../../public/data/rag_pages.json";
import { data } from "../../lib/search";
import { ANSWER, AS_MODEL, ASKED, BY_RULE, CODES, COUNTED, E781, PARCEL, QUESTION, ROOM, RULE, RULES, WINDOW } from "./rag-deep.data";

const said = (id: string) => { const s = rag.steps.find((x) => x.id === id)!; return s.kind === "show" ? s.beats.map((b) => b.say).join("\n") : ""; };
const num = (n: number) => n.toLocaleString("en-US");

describe("the pictures of the second half", () => {
  it("draw the numbers that the text says", () => {
    expect(said("budget")).toContain(`window of ${num(WINDOW)} tokens`);
    expect(said("budget")).toContain(`system prompt takes ${RULES} tokens, and the question takes ${QUESTION}`);
    expect(said("budget")).toContain(`keep ${ANSWER} tokens`);
    expect(said("fill")).toContain(`${num(WINDOW)} − ${RULES} − ${QUESTION} − ${ANSWER} = ${ROOM}`);
    expect(said("fill")).toContain(`have ${num(BY_RULE)} tokens. Our model counts ${num(COUNTED)}`);
    expect(said("nopage")).toContain(`${ASKED} customer questions. ${CODES} of them`);
    expect(said("blank")).toContain(`${AS_MODEL} times a model number`);
  });
  it("quote the real page and the real answers", () => {
    for (const [title, body] of Object.entries(pages)) expect(data.pages.find((p) => p.title === title)?.body).toBe(body);
    expect(E781.line).toContain("the bank did not answer");
    expect(E781.answer).toContain("model number");
    expect(`${PARCEL.right}, ${PARCEL.wrong}`).toMatch(/up to 30 kg, though .* more than 10 kg .* by freight\.$/);
    expect(RULE).toEqual([expect.stringContaining("30 kg"), expect.stringContaining("freight"), expect.stringContaining("10 kg"), expect.stringContaining("home delivery")]);
  });
});
