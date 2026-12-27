// The usual wait for something to appear is one second, which is too short when a busy machine runs many tests at once.
if (typeof document !== "undefined") {
  const { configure } = await import("@testing-library/react");
  configure({ asyncUtilTimeout: 5000 });
  // A load that ends after the last test must not plan the next one: the page is gone by then.
  const { afterAll } = await import("vitest");
  const { holdIdle } = await import("../src/lib/idle");
  afterAll(() => holdIdle(true));
}
export {};
