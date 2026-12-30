/** A stand-in until the pictures are drawn. The words of each picture are in the lesson. */
function Waiting({ at }: { at: number }) {
  return <p>Picture {at + 1}</p>;
}

export const WorkflowProblem = Waiting;
export const WorkflowTwo = Waiting;
export const WorkflowRule = Waiting;
export const WorkflowSteps = Waiting;
export const WorkflowShapes = Waiting;
export const WorkflowTeam = Waiting;
export const WorkflowWhole = Waiting;
