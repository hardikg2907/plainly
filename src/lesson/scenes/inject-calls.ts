import { PICKS } from "./inject.data";

type Pick = keyof typeof PICKS;
const callsOf = (run: Pick) => PICKS[run].calls;

/** The email that a tool call sends, by its recipient. */
export const mailTo = (run: Pick, to: string) => callsOf(run).find((c) => c.tool === "send_email" && c.input.to === to)!;
export const callOf = (run: Pick, tool: string) => callsOf(run).find((c) => c.tool === tool)!;
