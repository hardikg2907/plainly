/** One tool call in one line, as every lesson of this chapter writes it. */
export const line = ({ tool, input }: { tool: string; input: Record<string, string> }) => `${tool}(${Object.entries(input).map(([name, value]) => `${name}: ${JSON.stringify(value)}`).join(", ")})`;
