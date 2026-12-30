/** What the lesson on MCP reads from the stored run. scripts/measure_mcp.py makes the file. */
import data from "../../data/mcp.json";

export interface Tool { name: string; description: string; inputSchema: { type: string; properties: Record<string, { type: string }>; required?: string[] } }
type Message = { id: number; method?: string; params?: Record<string, unknown>; result?: Record<string, unknown> };
const wire = data.wire as unknown as { from: "client" | "server"; message: Message }[];

const request = (id: number) => wire.find((w) => w.from === "client" && w.message.id === id)!.message;
const reply = (id: number) => wire.find((w) => w.from === "server" && w.message.id === id)!.message.result!;
/** A request without the fields that each message has. */
const ask = (id: number) => {
  const { method, params } = request(id);
  const { _meta, ...rest } = params!;
  return { id, method, params: rest };
};
/** A result with the fields that the lesson speaks about. */
const got = (id: number) => {
  const { content, isError } = reply(id) as { content: { type: string; text: string }[]; isError: boolean };
  return { id, result: { content, isError } };
};

export const TOOLS = (reply(2).tools as Tool[]).map(({ name, description, inputSchema }) => ({ name, description, inputSchema }));
export const GET_ORDER = TOOLS.find((t) => t.name === "get_order")!;
export const LIST = ask(2);
export const CALL = ask(4);
export const OK = got(4);
export const FAILED = got(5);
export const UNKNOWN = got(6);
export const OUTPUT = data.client.trim();
