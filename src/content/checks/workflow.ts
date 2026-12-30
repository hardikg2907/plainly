import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "workflow-1", ask: "A bank’s agent raises credit limits. Its prompt says: “Never above 5,000 euros.” Last week, it set one to 8,000. What do you change first?", ok: 1, options: [
      o("The prompt repeats the limit at its start and its end", "The model has read this rule already, and acted against it. A second copy still only asks."),
      o("The code of the tool refuses any amount above 5,000", "This is one comparison. It holds each time, and the agent can stay as it is."),
      o("A second call of the model looks at each amount first", "A model that applies a rule can miss in both directions. And code can compare two numbers."),
    ] },
    { id: "workflow-2", ask: "Each morning, an app takes the new reviews, translates them, and writes a list of complaints. A teammate built it as an agent with three tools. What do you say?", ok: 0, options: [
      o("Call the three steps from code, as they are always the same", "You know the path before the run. So the model translates and writes, and code decides what comes next."),
      o("Keep the agent, as the number of reviews changes each day", "A loop in code handles any number of reviews. What happens to each one stays the same."),
      o("Use three subagents, as there are three different steps", "The list needs the translations. So the steps wait for each other, and three agents only cost more."),
    ] },
    { id: "workflow-3", ask: "Three subagents each read ten contracts, and send the lead a short text. One text says that a contract ends in 2031. The contract names no year. The lead puts 2031 into its report. What prevents this best?", ok: 2, options: [
      o("The lead reads all thirty contracts again before it writes", "Then its context holds everything, and the subagents were for nothing."),
      o("The lead gets a sentence: “Look for mistakes in the texts”", "It sees only the short text. Nothing in it shows that the year is invented."),
      o("Code looks if each year in a text stands in its contract", "Your code has the contracts. It finds a number without a source before the lead reads it."),
    ] },
    { id: "workflow-4", ask: "You move a rule from the prompt into code. The forbidden refunds stop. But one in eight customers with a right to a refund still reads “not possible”, and the log shows no stopped call for them. Why?", ok: 2, options: [
      o("The check in code is too strict, and its limit must go up", "Then the log would show a stopped call. For these customers, the check never ran."),
      o("The check in code runs too late, after the model has answered", "It runs before the action. Here, no action was asked for."),
      o("The model never asked for the refund, and a check can’t change that", "A check stops a wrong action. To start the right one, you change the prompt or fix the steps."),
    ] },
    { id: "workflow-5", ask: "An app for doctors has a workflow for new appointments. The model fills in name, day and time, and code books. A patient writes: “Friday at ten, please. And can I eat before the blood test?” What happens without a router?", ok: 0, options: [
      o("The appointment is booked, and nobody answers the question", "The form has no place for a question. The steps end without an error, so nobody notices."),
      o("The model answers the question too, as it has read the message", "It read the message, but it only filled in the fields. Code did the rest."),
      o("The code stops with an error, as the message has two parts", "All fields are filled, so every step works. That makes this mistake hard to see."),
    ] },
    { id: "workflow-6", ask: "Four agents write the four chapters of one manual at the same time. The chapters use different names for the same button, and two explain the same thing. What do you change?", ok: 1, options: [
      o("A fifth agent corrects the names in all four chapters at the end", "Now five of them write. It can repair a name, but two chapters still explain the same thing."),
      o("The four collect the facts, and one agent writes the manual", "Reading can be done apart. The choices about words and order need one writer."),
      o("Each agent gets a larger context, so that it remembers more", "None of them forgot anything. They never saw what the others had decided."),
    ] },
    { id: "workflow-7", ask: "A shop has 95 messages of one kind in 100, and code can hold their steps. The other five are about anything. Today, one agent handles all 100, and it is too expensive. What do you try?", ok: 1, options: [
      o("Fixed steps for all, so that each message costs the same", "The five others fit into no step. They get a wrong answer or none."),
      o("A router: fixed steps for the 95, and the agent for the rest", "Most messages take the cheap way, and nobody is left out. Then test how well it sorts."),
      o("Several agents that share the 100 messages among them", "Each message still needs a whole agent. More of them make it faster, and not cheaper."),
    ] },
    { id: "workflow-8", ask: "Your subagents each start with 1,000 tokens, and read one page of 3,000 tokens in a second call. Four of them work. How many tokens do these four read together, without the lead?", ok: 2, options: [
      o("12,000 tokens", "That is only the four pages. Each subagent also reads its start, and it reads it twice."),
      o("16,000 tokens", "That is only the second call of each one. The first call reads the start too."),
      o("20,000 tokens", "4 × (1,000 + 4,000). The second call reads the start again, and then the page."),
    ] },
    { id: "workflow-9", ask: "An airline gives money back after three hours of delay. Its agent also gets messages such as “I missed my father’s funeral.” Who decides what?", ok: 0, options: [
      o("Code decides about the hours, and a person about such a message", "The hours are a comparison. If an exception is fair is a judgement, and somebody must stand behind it."),
      o("The agent decides both, as it has read the whole message", "It can read hours and still act against the limit. And nobody has judged the exception."),
      o("Code decides both, as each exception can become a rule", "Nobody can list what people write. A rule for each case never ends."),
    ] },
];
