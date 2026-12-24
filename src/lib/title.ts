import { useEffect } from "react";

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title === "Plainly" ? title : `${title} · Plainly`;
  }, [title]);
}
