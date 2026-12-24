import { useSyncExternalStore } from "react";
export const path = () => location.hash.replace(/^#/, "") || "/";
export const go = (to: string) => { location.hash = to; };
export const usePath = () => useSyncExternalStore((f) => { addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, path);
