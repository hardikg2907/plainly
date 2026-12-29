/** A stand-in until the pictures are drawn. The words of each picture are in the lesson. */
function Waiting({ at }: { at: number }) {
  return <p>Picture {at + 1}</p>;
}

export const JudgeAsk = Waiting;
export const JudgeKnown = Waiting;
export const JudgeRates = Waiting;
export const JudgeTwo = Waiting;
export const JudgeWhole = Waiting;
