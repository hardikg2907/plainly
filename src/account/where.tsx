import type { ReactNode } from "react";
import { openPanel, preloadPanel } from "@/frame/panels";
import { useAccount } from "./state";

const Line = ({ children }: { children: ReactNode }) => <p className="type-small text-muted-foreground">{children}</p>;
const preload = () => preloadPanel("settings");

/** Where the reader's progress is now. It says "account" only when the progress gets there by itself. */
export default function Where() {
  const account = useAccount();
  if (account?.kind === "saved" || account?.kind === "saving") return <Line>Saved in your account.</Line>;
  if (account && account.kind !== "ended") return <Line>Saved in this browser.</Line>;
  return (
    <Line>
      Saved in this browser. <button type="button" onClick={() => openPanel("settings", "saved")} onMouseEnter={preload} onFocus={preload} className="rounded-sm underline underline-offset-4 hover:text-foreground">Use it on your other devices</button>
    </Line>
  );
}
