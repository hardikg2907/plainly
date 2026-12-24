import { useEffect } from "react";

const SITE = "Learn AI engineering one question at a time, and get ready for interviews.";

export function useTitle(title: string, description = SITE) {
  useEffect(() => {
    document.title = title === "Plainly" ? title : `${title} · Plainly`;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);
  }, [title, description]);
}
