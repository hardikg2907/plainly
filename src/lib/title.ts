import { useEffect } from "react";

const SITE = "Learn how AI apps work, and get ready for the interview.";

export function useTitle(title: string, description = SITE) {
  useEffect(() => {
    document.title = title === "Plainly" ? title : `${title} · Plainly`;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);
  }, [title, description]);
}
