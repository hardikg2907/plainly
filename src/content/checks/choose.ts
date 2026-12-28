import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "choose-1", ask: "A clinic may not send patient notes outside its own network. The best model on a public list runs only at a provider. What do you do?", ok: 0, options: [
      o("Leave it out, and test models that run inside", "Where the data may go is a condition. A model that fails it is out, whatever its score."),
      o("Test it first, and ask about the rule if it wins", "A test with real notes already sends them out. Check the condition before the test."),
      o("Use it for short notes, as they hold fewer facts", "A short note can name a patient too. The rule is about patient notes, not their length."),
    ] },
    { id: "choose-2", ask: "Two models stand close on a public benchmark. A teammate looks for a second benchmark to decide between them. What do you suggest?", ok: 2, options: [
      o("A third benchmark too, to see which model wins twice", "Two sets of other people’s questions are still not your job."),
      o("The newer model, as its training text is fresher", "A newer date does not say how it does on your inputs."),
      o("Run both on labelled inputs from your app", "Only your own cases show how each does on your job, with your prompt."),
    ] },
    { id: "choose-3", ask: "The model is chosen and in production. A teammate wants to delete the test set, to keep the repo small. What do you say?", ok: 1, options: [
      o("Fine, as the code names an exact version", "An exact version gets retired one day. Then you need a way to choose again."),
      o("Keep it, to test the next version or prompt", "A new version, prompt or setting has to pass the same cases."),
      o("Fine, as a leaderboard can choose the next one", "A leaderboard asks other questions. It can only give names to try."),
    ] },
    { id: "choose-4", ask: "Your one limit was 90% right in all. A model passes with 92%, and it misses 6 of the 10 urgent tickets. What was wrong?", ok: 2, options: [
      o("The limit in all should have been 95%", "A higher total can still miss the urgent ones, which are few."),
      o("The test needed far more of the easy tickets", "More easy cases raise the total, and hide the urgent group even more."),
      o("The urgent group needed a limit of its own", "A total hides a small group that matters. Set a limit for that group before you look."),
    ] },
    { id: "choose-5", ask: "A model costs 2 euros for 1,000 calls and makes 40 mistakes. Another costs 20 euros and makes 15. A mistake costs 1 euro. Which is cheaper in all?", ok: 0, options: [
      o("The second, as 35 euros is less than 42", "20 + 15 × 1 is 35, and 2 + 40 × 1 is 42. The mistakes outweigh the calls."),
      o("The first, as its calls cost 18 euros less", "It saves 18 euros on calls, and makes 25 more mistakes, which cost 25 euros."),
      o("The first, as its calls cost only a tenth", "A tenth is about the calls alone. In all it is 42 euros, and the other is 35."),
    ] },
    { id: "choose-6", ask: "Your dashboard shows a mean latency of 0.8 seconds, but customers complain that some answers take very long. What do you look at?", ok: 1, options: [
      o("The mean over a longer time, as it is more stable", "A mean hides the slow calls, however long you measure."),
      o("The p95 latency, and the slow calls behind it", "p95 shows how slow the slow ones are, and reading those calls shows why."),
      o("The fastest calls, to see what the model can do", "Customers complain about the slow ones, and the fast ones do not show them."),
    ] },
    { id: "choose-7", ask: "You tried 30 pairs of model and prompt on one test set, and the best got 96 of 100. Your manager asks how it will do on real messages. What do you say?", ok: 0, options: [
      o("Likely less, so I score it on new cases", "The best of many tries has some luck on these cases. New cases show what stays."),
      o("About 96, as the set is made of real messages", "The winner was picked on these messages, so its score on them is too high."),
      o("Better than 96, as we will improve the prompt later", "A later change is not measured yet. Report what you know now."),
    ] },
    { id: "choose-8", ask: "Your cascade asks a small model twice and sends 70% of messages on. A small call costs a fifth of a large one. Does it save on calls?", ok: 2, options: [
      o("Yes, as the small model answers 30% of them", "You pay two small calls for every message, and the large one for 70% of them."),
      o("Yes, as two small calls are cheaper than one large", "They are, but 70% of the messages pay for the large one as well."),
      o("No, it costs more than the large one alone", "The two small calls cost 0.4 of a large one. With 0.7 for the large calls, that is 1.1."),
    ] },
    { id: "choose-9", ask: "A teammate tuned the prompt for a week on model A, then ran B on it once. B got 3 fewer of 100 right, so they drop B. What do you say?", ok: 1, options: [
      o("Right, since both got the very same prompt", "The prompt fits A, after a week of changes made on A."),
      o("Give B its own tries at a prompt first", "A model is tested with its prompt. B got no tries, so the comparison favours A."),
      o("Drop both, as a gap of 3 shows a broken test", "A small gap does not make a test broken. It means that the two are close."),
    ] },
];
