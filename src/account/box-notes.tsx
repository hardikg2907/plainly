import { type ComponentType, lazy, Suspense } from "react";
import { LOGIN } from "@/lib/login";
import { useKept } from "./state";
import type { Props as NotesProps } from "./notes";

const Notes = LOGIN ? lazy<ComponentType<NotesProps>>(() => import("./notes").catch(() => ({ default: () => null }))) : () => null;

interface Props {
  /** The name of the box: "draft." and the key of an answer, or "work." and an id. */
  name: string;
  /** The code that the box begins from, when its text belongs to that code. */
  start?: string;
  /** Shows a kept text as it looks in the box. */
  show?: (text: string) => string;
}

/** The texts for this box that another device replaced. Its code loads only when there is one. */
function Under(props: Props) {
  const kept = useKept(props.name);
  return kept?.length ? <Suspense fallback={null}><Notes {...props} kept={kept} /></Suspense> : null;
}
export const BoxNotes = (props: Props) => (LOGIN ? <Under {...props} /> : null);
