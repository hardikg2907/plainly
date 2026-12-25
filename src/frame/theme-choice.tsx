import { type LucideIcon, MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { setTheme, type Theme, useThemeChoice } from "@/lib/theme";

const THEMES: { value: Theme | null; name: string; icon: LucideIcon }[] = [
  { value: null, name: "As the computer", icon: MonitorIcon },
  { value: "light", name: "Light", icon: SunIcon },
  { value: "dark", name: "Dark", icon: MoonIcon },
];

export function ThemeChoice() {
  const choice = useThemeChoice();
  return (
    <fieldset>
      <legend className="type-section mb-3">Theme</legend>
      <div className="grid gap-2 sm:grid-cols-[1.5fr_1fr_1fr]">
        {THEMES.map(({ value, name, icon: Icon }) => (
          <label key={name} className="type-label flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border border-control-border px-3 font-medium transition-colors hover:bg-accent has-checked:border-ring has-checked:bg-primary-soft has-checked:text-primary-ink has-checked:inset-ring has-checked:inset-ring-ring has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ring">
            <input type="radio" name="theme" className="size-4 shrink-0 accent-primary outline-none" checked={choice === value} onChange={() => setTheme(value)} />
            <Icon aria-hidden="true" className="size-[1.125rem] shrink-0" />{name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
