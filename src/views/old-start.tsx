import { useEffect } from "react";

/** The page with the starting questions is gone. Old links and bookmarks lead to the course. */
export default function OldStart() {
  // Replace, so that Back does not return here and jump forward again.
  useEffect(() => location.replace("#/"), []);
  return null;
}
