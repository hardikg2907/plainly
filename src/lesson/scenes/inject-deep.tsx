/** A stand-in until the pictures are drawn. The words of each picture are in the lesson. */
function Waiting({ at }: { at: number }) {
  return <p>Picture {at + 1}</p>;
}

export const InjectFilter = Waiting;
export const InjectLearns = Waiting;
export const InjectWays = Waiting;
export const InjectReader = Waiting;
export const InjectTwo = Waiting;
