/** A stand-in until the pictures are drawn. The words of each picture are in the lesson. */
function Waiting({ at }: { at: number }) {
  return <p>Picture {at + 1}</p>;
}

export const AgenticWhy = Waiting;
export const AgenticHand = Waiting;
export const AgenticPrompt = Waiting;
export const AgenticLate = Waiting;
export const AgenticBlind = Waiting;
