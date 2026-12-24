// Very long links fail in some browsers, so the filled-in prompt stays short.
const fit = (s: string) => s.slice(0, 3000);
export const chatLinks = (prompt: string) => ({
  ChatGPT: `https://chatgpt.com/?q=${encodeURIComponent(fit(prompt))}`,
  Claude: `https://claude.ai/new?q=${encodeURIComponent(fit(prompt))}`,
});
export const interviewPrompt = (question: string, answer: string) =>
  `Act as a friendly but strict interviewer for an AI engineer role. I have 1 to 4 years of experience. The question is: "${question}"\n\n` +
  (answer.trim() ? `My answer: "${answer.trim()}"\n\nTell me in simple words what was good, what was missing and what was wrong. Then ask me one follow-up question and wait for my answer.` : `Ask me this question, wait for my answer, then tell me in simple words what was good, missing or wrong. After that, ask one follow-up question.`);
