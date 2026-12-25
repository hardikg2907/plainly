interface Kept<T> extends Promise<T> { status?: "pending" | "fulfilled" | "rejected"; value?: T; reason?: unknown }

/** One promise for each id, with the marks that React reads, so a loaded part shows at once and never suspends. */
export function keep<T>(load: (id: string) => Promise<T>) {
  const kept = new Map<string, Promise<T>>();
  return (id: string): Promise<T> => {
    const old = kept.get(id);
    if (old) return old;
    const next: Kept<T> = load(id);
    next.status = "pending";
    next.then(
      (value) => { next.status = "fulfilled"; next.value = value; },
      (reason) => {
        next.status = "rejected"; next.reason = reason;
        // React tries a failed page twice. Without this time, each try would load again and fail again.
        setTimeout(() => kept.delete(id), 1000);
      },
    );
    kept.set(id, next);
    return next;
  };
}
