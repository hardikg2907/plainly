import { Writable } from "node:stream";
import { renderToPipeableStream } from "react-dom/server";
import { App } from "./app";
import { open } from "./routes";

/** The HTML of one page, as a new reader sees it. Only the build uses this file. */
export async function write(path: string) {
  await open(path);
  return new Promise<string>((done, fail) => {
    let html = "";
    const out = new Writable({ write(part, _, next) { html += part; next(); } });
    out.on("finish", () => done(html));
    // One piece without a size limit, because React puts later pieces in place with an inline script, and the site allows none.
    const { pipe } = renderToPipeableStream(<App first={path} />, { progressiveChunkSize: Infinity, onAllReady: () => { pipe(out); }, onError: fail });
  });
}
