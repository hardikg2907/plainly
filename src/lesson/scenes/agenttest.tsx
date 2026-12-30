/** A stand-in until the pictures are drawn. The words of each picture are in the lesson. */
function Waiting({ at }: { at: number }) {
  return <p>Picture {at + 1}</p>;
}

export const AgenttestFive = Waiting;
export const AgenttestTasks = Waiting;
export const AgenttestUsed = Waiting;
export const AgenttestRight = Waiting;
export const AgenttestTruth = Waiting;
export const AgenttestList = Waiting;
