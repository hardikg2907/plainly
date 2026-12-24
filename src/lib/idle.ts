interface Connection { saveData?: boolean }

/** Runs once when the page has loaded and the browser has nothing to do. Never on a connection that saves data. */
export function whenIdle(work: () => void) {
  if ((navigator as Navigator & { connection?: Connection }).connection?.saveData) return;
  let id = 0;
  const idle = typeof requestIdleCallback === "function";
  const wait = () => { id = idle ? requestIdleCallback(work) : window.setTimeout(work, 300); };
  if (document.readyState === "complete") wait();
  else addEventListener("load", wait, { once: true });
  return () => {
    removeEventListener("load", wait);
    if (idle) cancelIdleCallback(id);
    else clearTimeout(id);
  };
}
