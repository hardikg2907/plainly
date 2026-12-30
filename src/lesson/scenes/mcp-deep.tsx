/** A stand-in until the pictures are drawn. The words of each picture are in the lesson. */
function Waiting({ at }: { at: number }) {
  return <p>Picture {at + 1}</p>;
}

export const McpWhy = Waiting;
export const McpWire = Waiting;
export const McpWhere = Waiting;
export const McpBreaks = Waiting;
export const McpAttacks = Waiting;
