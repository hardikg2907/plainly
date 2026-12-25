import { StrictMode, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app";
import { ErrorBoundary } from "./components/error-boundary";
import { watchLoads } from "./lib/reload";
import { openOld, path } from "./lib/router";
import { open } from "./routes";
import "./index.css";

watchLoads();
openOld();

const root = document.getElementById("root")!;
/** Takes the marks of the written page away in the same frame in which the app replaces it. */
function Arrived() {
  useLayoutEffect(() => {
    delete root.dataset.written;
    delete document.documentElement.dataset.saved;
  }, []);
  return null;
}
const start = () => createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
      <Arrived />
    </ErrorBoundary>
  </StrictMode>,
);
// The written page stays until the whole page can replace it at once. After a failed load, the app shows the error itself.
open(path()).then(start, start);
