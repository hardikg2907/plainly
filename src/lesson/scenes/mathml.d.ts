import type { DetailedHTMLProps, HTMLAttributes } from "react";

/** React draws MathML, but its types do not know these elements. */
type Maths = DetailedHTMLProps<HTMLAttributes<HTMLElement> & { display?: "block" | "inline"; mathvariant?: "normal"; stretchy?: "true" | "false" }, HTMLElement>;
declare module "react" {
  namespace JSX {
    interface IntrinsicElements { math: Maths; mrow: Maths; mi: Maths; mn: Maths; mo: Maths; mtext: Maths; mfrac: Maths; msqrt: Maths; msup: Maths; msub: Maths; munder: Maths; munderover: Maths }
  }
}
