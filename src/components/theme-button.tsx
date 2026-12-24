import { MoonIcon, SunIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setTheme, useTheme } from "@/lib/theme";

export function ThemeButton({ className }: { className?: string }) {
  const dark = useTheme() === "dark";
  const label = dark ? "Use light mode" : "Use dark mode";
  return (
    <Button variant="ghost" size="icon" className={className} aria-label={label} title={label} onClick={() => setTheme(dark ? "light" : "dark")}>
      {dark ? <SunIcon /> : <MoonIcon />}
    </Button>
  );
}

/** Colours the browser's own bar on a phone. These two are the page background in index.css. */
export function ThemeColor() {
  return <meta name="theme-color" content={useTheme() === "dark" ? "#1a1916" : "#f8f7f3"} />;
}
