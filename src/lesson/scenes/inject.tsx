/** A stand-in until the pictures are drawn. The words of each picture are in the lesson. */
function Waiting({ at }: { at: number }) {
  return <p>Picture {at + 1}</p>;
}

export const InjectProblem = Waiting;
export const InjectRow = Waiting;
export const InjectRule = Waiting;
export const InjectPower = Waiting;
export const InjectLimit = Waiting;
export const InjectSender = Waiting;
export const InjectOwn = Waiting;
export const InjectFact = Waiting;
export const InjectWhole = Waiting;
