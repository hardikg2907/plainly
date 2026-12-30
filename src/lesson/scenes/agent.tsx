/** A stand-in until the pictures are drawn. The words of each picture are in the lesson. */
function Waiting({ at }: { at: number }) {
  return <p>Picture {at + 1}</p>;
}

export const AgentProblem = Waiting;
export const AgentLoop = Waiting;
export const AgentRuns = Waiting;
export const AgentStuck = Waiting;
export const AgentResult = Waiting;
export const AgentText = Waiting;
export const AgentRepeat = Waiting;
export const AgentEnds = Waiting;
export const AgentWhole = Waiting;
