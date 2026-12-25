import { MoonIcon, SunIcon } from "lucide-react";
import { IconButton } from "@/components/icon-button";
import { setTheme, useTheme } from "@/lib/theme";

export function ThemeButton({ className }: { className?: string }) {
  const dark = useTheme() === "dark";
  return (
    <IconButton className={className} label={dark ? "Use light mode" : "Use dark mode"} onClick={() => setTheme(dark ? "light" : "dark")}>
      {dark ? <SunIcon /> : <MoonIcon />}
    </IconButton>
  );
}

/** Colours the browser's own bar on a phone. These two are the page background in index.css. */
export function ThemeColor() {
  return <meta name="theme-color" content={useTheme() === "dark" ? "#0e1117" : "#ffffff"} />;
}
