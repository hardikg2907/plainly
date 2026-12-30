import { StrictMode, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { watchAccount } from "./account/state";
import { App } from "./app";
import { ErrorBoundary } from "./components/error-boundary";
import { watchLoads } from "./lib/reload";
import { openOld, path } from "./lib/router";
import { takeOver } from "./lib/take-over";
import { open } from "./routes";
import { watchSounds } from "./sound/play";
import "./index.css";

watchLoads();
openOld();
watchSounds();
watchAccount();

const root = document.getElementById("root")!;
/** Last in the tree, so its layout effect runs when the whole page is there and before the browser paints it. */
function Arrived() {
  useLayoutEffect(() => takeOver(root), []);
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
