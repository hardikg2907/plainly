// The usual wait for something to appear is one second, which is too short when a busy machine runs many tests at once.
if (typeof document !== "undefined") {
  const { configure } = await import("@testing-library/react");
  configure({ asyncUtilTimeout: 5000 });
}
export {};
