export const MAX_LINK = 500;

/** A complete https address as a browser writes it, or null. The site and the server read a saved link with it. */
export const readLink = (x: unknown) => (typeof x === "string" && x.length <= MAX_LINK && /^https:\/\/[\w-]+(\.[\w-]+)+(:\d+)?([/?#][!-~]*)?$/.test(x) ? x : null);
