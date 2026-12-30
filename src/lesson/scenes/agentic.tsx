/** A stand-in until the pictures are drawn. The words of each picture are in the lesson. */
function Waiting({ at }: { at: number }) {
  return <p>Picture {at + 1}</p>;
}

export const AgenticProblem = Waiting;
export const AgenticSearch = Waiting;
export const AgenticSort = Waiting;
export const AgenticEarly = Waiting;
export const AgenticCheck = Waiting;
export const AgenticBack = Waiting;
export const AgenticWhole = Waiting;
