/** A stand-in until the pictures are drawn. The words of each picture are in the lesson. */
function Waiting({ at }: { at: number }) {
  return <p>Picture {at + 1}</p>;
}

export const ToolsWhy = Waiting;
export const ToolsHand = Waiting;
export const ToolsMany = Waiting;
export const ToolsForm = Waiting;
export const ToolsStrict = Waiting;
export const ToolsParallel = Waiting;
