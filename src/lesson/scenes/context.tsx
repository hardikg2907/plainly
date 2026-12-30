/** A stand-in until the pictures are drawn. The words of each picture are in the lesson. */
function Waiting({ at }: { at: number }) {
  return <p>Picture {at + 1}</p>;
}

export const ContextProblem = Waiting;
export const ContextClear = Waiting;
export const ContextCalls = Waiting;
export const ContextAgain = Waiting;
