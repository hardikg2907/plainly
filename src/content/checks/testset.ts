import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "testset-1", ask: "A team adds a feature that writes emails to suppliers. There are no tests yet. What do they do first?", ok: 0, options: [
      o("Read many of its emails next to what the model was given", "They don’t know yet how it fails, and only reading what it wrote shows that."),
      o("Write tests for ten failures that they can imagine", "These cover only what they expect. The failures that they don’t expect stay hidden."),
      o("Ask a second model to score each email from 1 to 10", "A score has no name for a failure, so it does not say what to repair."),
    ] },
    { id: "testset-2", ask: "While reading, you wrote “bad tone” at 14 replies. What do you do with this name?", ok: 1, options: [
      o("Keep it, as users notice the tone of a reply quickly", "It says how a reply feels. Two readers can mean two things by it, and no test can look for it."),
      o("Read the 14 again, and name what each reply did", "A name says what happened, such as “blames the customer”. Then a rule can look for it."),
      o("Give it a harm value of 1, as tone is a small matter", "You don’t know what these replies did. One of them may have told a customer something rude or false."),
    ] },
    { id: "testset-3", ask: "Your app sums up support calls, and your notes gave 12 modes. You can write cases for four. Which four do you take?", ok: 2, options: [
      o("The four for which a rule is easiest to write", "An easy rule can test a failure that nobody minds. Choose by what it costs."),
      o("The four that stood first in your list of notes", "The order of the notes is the order of your reading. It says nothing about the harm or the count."),
      o("The four with the highest count × harm", "Frequent and costly failures come first. The harm values are written down, so your team can change them."),
    ] },
    { id: "testset-4", ask: "Your app passes 95 of 100 test cases. 4 of the 5 failures are among the 10 cases with an old order number. A teammate says it is ready. What do you say?", ok: 2, options: [
      o("Yes, as 95 of 100 is a high share for any app", "The total is made mostly of other kinds, which fail seldom. The customers with old orders meet the failure often."),
      o("No, because every single case has to pass first", "No rule says so, and a model can fail a case now and then. The point is where the failures sit."),
      o("Not yet, as this one kind fails 4 times in 10", "The total hides the kind that fails most. Read its failures, and repair it."),
    ] },
    { id: "testset-5", ask: "Two people mark the same 40 replies and differ on 9. What do you do first?", ok: 0, options: [
      o("Read the 9 together, and add the missing sentences to the rules", "Each difference shows a place where the rule does not say enough. A sentence there settles the next case."),
      o("Ask the person who marks faster to mark all the others alone", "The rule stays unclear, and only one person’s reading of it is left."),
      o("Mark all 40 again until the two numbers come closer together", "Marking again with the same rule gives the same doubts."),
    ] },
    { id: "testset-6", ask: "You switch to a newer model, and all your test cases pass. What is still left to do?", ok: 1, options: [
      o("Nothing, as the cases are built from real failures", "They are built from the failures of the old model. A new one can fail in other ways."),
      o("Read fresh replies, and look for modes with no case", "A new model can fail in ways that no case looks for yet. Only reading finds those."),
      o("Run the same cases again, until you trust them", "The same cases pass or fail for the same reasons. They can’t show a new kind of failure."),
    ] },
    { id: "testset-7", ask: "Two people agree on 90 of 100 replies, and each passes 92 of 100. A manager says the rules are clear. What do you answer?", ok: 1, options: [
      o("Yes, as 90% agreement is far above half", "Half is not what luck gives here. When both pass nearly all, luck alone gives a lot."),
      o("Not yet: with so many passes, luck alone gives about 85%", "0.92 × 0.92 + 0.08 × 0.08 is about 0.85. So their 90% is little above luck, and kappa is about 0.3."),
      o("No, as two people must agree on every reply", "No rule asks for that. The point is how far their agreement is above luck."),
    ] },
    { id: "testset-8", ask: "Your app is not live yet. A teammate wants to wait for real users before anybody reads replies. What do you propose?", ok: 2, options: [
      o("Read the replies to the three examples from the demo", "Three messages that you chose well show little. A failure in 1 of 10 is usually not among them."),
      o("Ask a model for 500 customer messages from one prompt", "One plain request tends to give the same kind again and again, so few new modes come."),
      o("Write inputs that mix users and topics, and read the replies", "Synthetic inputs show how the app can fail. Real users later show how often."),
    ] },
    { id: "testset-9", ask: "In a chat of six turns, each reply was polite and true. The customer wanted a refund, and left without it and without a reason. How do you mark the chat?", ok: 0, options: [
      o("Fail, as the customer did not reach their goal", "A chat is judged by whether the customer got what they came for, not only by each reply."),
      o("Pass, as no single reply had a wrong fact in it", "Every reply can be true and the chat still fail the customer."),
      o("Six marks, one for each reply, and no mark for the chat", "Six passes would hide that the customer never got an answer."),
    ] },
];
