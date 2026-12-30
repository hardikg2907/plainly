import type { Round } from "../types";

export const round: Round = [
  {
    ask: "The summary lost the customer’s order number. How do you stop that?", ok: 2,
    options: [
      { text: "I tell the model to keep all numbers", why: "It helps in many chats, but not in all. And the wish behind the number can still get lost." },
      { text: "I give the summary a field for the order number", why: "It can hold the number well. But the model can leave a field empty, and the wish does not fit into it." },
      { text: "My code copies the customer’s messages next to it", why: "No model writes this part, so the number and the wish stay as they were." },
    ],
    strong: "I don’t let the summary carry it. My code keeps the full list of messages, and copies the customer’s own words next to each summary. Each new context starts from this list, and not from the last summary.",
  },
  {
    ask: "A model with a much longer window came out. Do you still need all this?", ok: 0,
    options: [
      { text: "Less often, but each step still reads and pays for it all", why: "A larger window moves the limit. The bill and the harm of a long context stay." },
      { text: "No, as everything fits now and nothing gets lost", why: "It fits, but you pay for all of it in each step. And a model can overlook a fact in a long context." },
      { text: "Yes, as a summary is always better than the whole chat", why: "A summary can lose a wish. When the whole chat fits, it is often the better choice." },
    ],
    strong: "Less often. When everything fits and I can pay for it, I send everything, as no summary can then lose a wish. But each step still reads all of it. So I test the answers and the cost with my own long chats.",
  },
  {
    ask: "After a cleanup of the context, the agent refunds twice. What went wrong?", ok: 1,
    options: [
      { text: "The model forgot it, so I use a larger one", why: "No model keeps anything between two calls. A larger one can’t see a refund that is not in its context either." },
      { text: "The cleanup took out the call, and no code checked", why: "The model could not see that the refund was done. And the tool paid without a look into the database." },
      { text: "The cleanup came too late, so the context was too long", why: "The length did not do this. An earlier cleanup would have taken out the same call." },
    ],
    strong: "Two things went wrong. The cleanup took out the call of the refund, so the model could not see that it was done. And the tool paid without looking. I keep the calls of all actions, and the tool looks into the database before it pays.",
  },
];
