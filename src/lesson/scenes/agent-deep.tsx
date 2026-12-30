/** A stand-in until the pictures are drawn. The words of each picture are in the lesson. */
function Waiting({ at }: { at: number }) {
  return <p>Picture {at + 1}</p>;
}

export const AgentWhy = Waiting;
export const AgentHand = Waiting;
export const AgentBudget = Waiting;
export const AgentThink = Waiting;
export const AgentInside = Waiting;
