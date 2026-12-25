const MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);
/** A shortcut as the reader's keyboard shows it. */
export const keysOf = (letter: string) => (MAC ? `⌘${letter}` : `Ctrl ${letter}`);
