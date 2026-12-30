import { BookAIcon, BookOpenIcon, ChartLineIcon, DownloadIcon, HammerIcon, KeyboardIcon, LogInIcon, LogOutIcon, type LucideIcon, MapIcon, MessageCircleQuestionMarkIcon, MessageSquareIcon, MessagesSquareIcon, MonitorIcon, MoonIcon, PanelLeftIcon, RotateCcwIcon, SettingsIcon, SunIcon, TargetIcon, Trash2Icon, UploadIcon, Volume2Icon, VolumeXIcon } from "lucide-react";
import type { Entry } from "./match";

const KINDS: Record<string, [name: string, icon: LucideIcon]> = {
  lesson: ["Lesson", BookOpenIcon], word: ["Word", BookAIcon], question: ["Interview question", MessageCircleQuestionMarkIcon],
  round: ["Follow-up round", MessageSquareIcon], drill: ["Drill", TargetIcon], project: ["Project", HammerIcon], page: ["Page", MapIcon], action: ["Action", SettingsIcon], check: ["Question that is back", RotateCcwIcon],
};
/** A page has the icon that it has in the menu, and an action shows what it does. */
const OWN: Record<string, LucideIcon> = {
  "page-practice": TargetIcon, "page-interview": MessagesSquareIcon, "page-words": BookAIcon, "page-progress": ChartLineIcon,
  "action-dark": MoonIcon, "action-light": SunIcon, "action-computer": MonitorIcon, "action-sounds-on": Volume2Icon, "action-sounds-off": VolumeXIcon, "action-keys": KeyboardIcon, "action-menu": PanelLeftIcon, "action-export": DownloadIcon, "action-import": UploadIcon, "action-reset": Trash2Icon, "action-sign-in": LogInIcon, "action-sign-out": LogOutIcon,
};

export function KindIcon({ entry }: { entry: Entry }) {
  const [name, icon] = KINDS[entry.id.split("-")[0]!]!, Icon = OWN[entry.id] ?? icon;
  return <><Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted-foreground" /><span className="sr-only">{name}: </span></>;
}
