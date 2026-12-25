import { MoonIcon, SunIcon } from "lucide-react";
import { IconButton } from "@/components/icon-button";
import { STATIC } from "@/lib/static";
import { flipTheme, useTheme } from "@/lib/theme";

export function ThemeButton({ className }: { className?: string }) {
  const theme = useTheme(), dark = theme === "dark";
  return (
    <IconButton className={className} label={dark ? "Use light mode" : "Use dark mode"} onClick={() => flipTheme(theme)}>
      {STATIC ? <><MoonIcon className="on-light" /><SunIcon className="on-dark" /></> : dark ? <SunIcon /> : <MoonIcon />}
    </IconButton>
  );
}

/** Colours the browser's own bar on a phone. These two are the page background in index.css. */
export function ThemeColor() {
  const theme = useTheme();
  return STATIC ? null : <meta name="theme-color" content={theme === "dark" ? "#0e1117" : "#ffffff"} />;
}
