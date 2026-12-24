import { useSyncExternalStore } from "react";

const query = (q: string) => (typeof matchMedia === "function" ? matchMedia(q) : null);
export function useMedia(q: string) {
  return useSyncExternalStore(
    (f) => {
      const m = query(q);
      m?.addEventListener("change", f);
      return () => m?.removeEventListener("change", f);
    },
    () => query(q)?.matches ?? false,
  );
}
