// Very long links fail in some browsers, so the filled-in prompt stays short.
const fit = (s: string) => s.slice(0, 3000);
export const chatLinks = (prompt: string) => ({
  ChatGPT: `https://chatgpt.com/?q=${encodeURIComponent(fit(prompt))}`,
  Claude: `https://claude.ai/new?q=${encodeURIComponent(fit(prompt))}`,
});
/** The instructions come first and the reader's words last, because a long link is cut at the end. */
export const interviewPrompt = (question: string, answer: string, parts: string[] = []) => {
  const mine = answer.trim();
  return [
    "Act as a friendly but strict interviewer for an AI engineer role. I have 1 to 4 years of experience.",
    mine
      ? `Tell me in simple words what was good in my answer, what was missing and what was wrong.${parts.length ? " Mark it against the parts of a strong answer below." : ""} Then ask me one follow-up question and wait for my answer.`
      : `Ask me the question, wait for my answer, then tell me in simple words what was good, missing or wrong.${parts.length ? " Mark it against the parts of a strong answer below, and don’t show them before I answer." : ""} After that, ask one follow-up question.`,
    `The question is: "${question}"`,
    parts.length ? `Parts of a strong answer:\n${parts.map((p) => `- ${p}`).join("\n")}` : "",
    mine ? `My answer: "${mine}"` : "",
  ].filter(Boolean).join("\n\n");
};
