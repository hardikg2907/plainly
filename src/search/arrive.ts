/** Puts the marked part of the page in view, or the top of the page when nothing is marked. */
export function arrive() {
  const target = document.querySelector<HTMLElement>("[data-arrive]");
  if (target) target.scrollIntoView({ block: "center" });
  else window.scrollTo(0, 0);
  (target ?? document.querySelector<HTMLElement>("h1"))?.focus({ preventScroll: true });
}
