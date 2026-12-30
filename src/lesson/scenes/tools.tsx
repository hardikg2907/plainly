/** A stand-in until the pictures are drawn. The words of each picture are in the lesson. */
function Waiting({ at }: { at: number }) {
  return <p>Picture {at + 1}</p>;
}

export const ToolsProblem = Waiting;
export const ToolsRound = Waiting;
export const ToolsDefinition = Waiting;
export const ToolsMissing = Waiting;
export const ToolsOwner = Waiting;
export const ToolsResult = Waiting;
export const ToolsList = Waiting;
export const ToolsMoves = Waiting;
export const ToolsWhole = Waiting;
