import type { Entry } from "./match";
import { hasAccount } from "@/account/state";
import { openPanel } from "@/frame/panels";
import { toggleMenu } from "@/frame/menu";
import { LOGIN } from "@/lib/login";
import { isWide } from "@/lib/media";
import { inLesson, path } from "@/lib/router";
import { setTheme } from "@/lib/theme";
import { exportProgress } from "@/progress/backup";
import { isOn } from "@/sound/choice";
import { turnSounds } from "@/sound/play";

interface Action { title: string; detail: string; also: string; run: () => void; works?: () => boolean }

/** `also` holds the words that people type for the same thing. */
const ACTIONS: Record<string, Action> = {
  dark: { title: "Use the dark theme", detail: "Light text on a dark page", also: "dark mode night theme colour color", run: () => setTheme("dark") },
  light: { title: "Use the light theme", detail: "Dark text on a light page", also: "light mode day bright theme colour color", run: () => setTheme("light") },
  computer: { title: "Use the theme of the computer", detail: "It changes together with your computer", also: "system auto automatic theme mode", run: () => setTheme(null) },
  "sounds-on": { title: "Turn sounds on", detail: "A soft tap when you answer, go on and finish", also: "sound audio noise volume unmute enable play", run: () => turnSounds(true), works: () => !isOn() },
  "sounds-off": { title: "Turn sounds off", detail: "The site is silent", also: "sound audio noise volume mute silent quiet disable stop", run: () => turnSounds(false), works: isOn },
  settings: { title: "Open the settings", detail: "Theme, sounds, study days, saved progress and keys", also: "settings preferences options config study days plan schedule reminder", run: () => openPanel("settings") },
  keys: { title: "Show all keys", detail: "The keys that work on this page", also: "keyboard shortcuts hotkeys keys help", run: () => openPanel("keys") },
  menu: { title: "Open or close the side menu", detail: "A small menu leaves more room for the page", also: "sidebar side bar collapse expand hide show menu", run: toggleMenu, works: () => isWide() && !inLesson(path()) },
  export: { title: "Export your progress", detail: "Saves a file with your answers, notes, code and study days", also: "export backup save download copy progress data", run: exportProgress },
  import: { title: "Import saved progress", detail: "Opens the settings, where you choose the file", also: "import restore load upload move backup progress data", run: () => openPanel("settings", "saved") },
  reset: { title: "Start over", detail: "Asks first, and then deletes your progress", also: "reset delete clear erase remove restart progress data", run: () => openPanel("settings", "start-over") },
  ...(LOGIN ? {
    "sign-in": { title: "Sign in", detail: "Use your progress on your other devices", also: "login log in account google sync devices", run: () => openPanel("settings", "saved"), works: () => !hasAccount() },
    "sign-out": { title: "Sign out", detail: "Asks first, and your progress stays in your account", also: "logout log out account google", run: () => openPanel("settings", "sign-out"), works: hasAccount },
  } : {}),
};

export const ACTION_ENTRIES: Entry[] = Object.entries(ACTIONS).map(([id, { title, detail, also }]) => ({ id: `action-${id}`, group: "Actions", title, detail, also, to: "", act: id }));
export const works = (e: Entry) => !e.act || (ACTIONS[e.act]!.works?.() ?? true);
export const run = (act: string) => ACTIONS[act]!.run();
