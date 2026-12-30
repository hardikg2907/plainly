import type { Round } from "../types";

export const round: Round = [
  {
    ask: "People click “yes” to everything. What now?", ok: 2,
    options: [
      { text: "I train them, and remind them to read each one", why: "This helps for a while. With hundreds of requests a day, people stop reading again." },
      { text: "I take the approvals out, as they do not work", why: "Then nobody stops the large and the strange ones. They still need a person." },
      { text: "I ask less often, and test if they still read", why: "Limits take the small ones away. A wrong request now and then shows how many are stopped." },
    ],
    strong: "I ask less. Limits let the small ones run, rules stop the forbidden ones, and what is left is worth reading. The request shows facts from the system, and why it came. Now and then, I put in a wrong one and count who stops it.",
  },
  {
    ask: "The agent stops in the middle of a payment. How do you go on?", ok: 0,
    options: [
      { text: "I look up the payment, and use the same key again", why: "The saved state says where it was. The key makes sure that a second try does not pay twice." },
      { text: "I start the run again from the first message", why: "The model can choose another way this time, and your code does not know what is done already." },
      { text: "I tell the user that it failed, and they ask again", why: "Nobody knows if it failed. If the money has left, the next request pays a second time." },
    ],
    strong: "I save the state of an action before it runs and after it. When I find “started”, I don’t know if the money left, so I look it up at the payment service. If it was not paid, I send it again with the same key.",
  },
  {
    ask: "Your support agent pays refunds. Whose rights does it have?", ok: 1,
    options: [
      { text: "Those of the employee who approves its refunds", why: "An employee may do far more than the agent needs. Each mistake could then use all of it." },
      { text: "Its own, with few actions, and one user’s data", why: "It can do only what its job needs, and it sees only the data of the user who is logged in." },
      { text: "Those of the user, as it acts for the user", why: "This fits an agent that only does what its user may do, such as sort emails. A customer may not book a refund." },
    ],
    strong: "It has an account of its own, with only the actions of its job. The data is limited to the user who is logged in, and this comes from the login, never from the model. When a person approves, the record names the user, the agent and this person.",
  },
];
