import type { Question } from "../types";

export const question: Question = {
  id: "fail", topic: "Errors, retries and fallbacks", text: "The model API times out in the middle of a request. What does your app do?",
  followUp: { from: 2, more: [] },
  parts: [
    { name: "What I know", text: "A timeout says only that my side stopped waiting. The server may still be working, I may pay for the call, and I don’t know if anything was done." },
    { name: "When and how I try again", text: "A timeout can pass, so I try again, a few times and in one layer only. The waits double, have a random part, and are never shorter than the server asks. A wrong request or used-up money I don’t try again." },
    { name: "No action twice", text: "For an action, such as a refund, my code makes an idempotency key before the first try. Every try sends it, so the other side acts once." },
    { name: "When to stop", text: "One deadline holds all tries. Then comes a tested fallback or a way to a person, with an honest message." },
  ],
  more: [
    { q: "Your provider answers 429. How do you know whether to wait?", a: "I read the error code, and not only the status. Too many requests or tokens: I wait. Money or quota used up: I stop and tell my team." },
    { q: "The stream broke after half an answer. What does the customer see?", a: "The half answer, marked as not complete, or a new answer in its place. I check that the last event came, and I never build on half a JSON." },
  ],
};
