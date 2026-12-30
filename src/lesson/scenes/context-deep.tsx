/** A stand-in until the pictures are drawn. The words of each picture are in the lesson. */
function Waiting({ at }: { at: number }) {
  return <p>Picture {at + 1}</p>;
}

export const ContextSummary = Waiting;
export const ContextWish = Waiting;
export const ContextAddress = Waiting;
export const ContextWords = Waiting;
export const ContextDone = Waiting;
export const ContextWhole = Waiting;
export const ContextWhy = Waiting;
export const ContextHand = Waiting;
export const ContextCache = Waiting;
export const ContextFields = Waiting;
export const ContextDemand = Waiting;
export const ContextOwn = Waiting;
