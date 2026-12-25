import { SettingsIcon } from "lucide-react";
import { IconButton } from "@/components/icon-button";
import { openPanel, preloadPanel } from "./panels";

const preload = () => preloadPanel("settings");

export const SettingsButton = () => <IconButton label="Settings" data-tip-side="top" aria-haspopup="dialog" onClick={() => openPanel("settings")} onMouseEnter={preload} onFocus={preload} onTouchStart={preload}><SettingsIcon /></IconButton>;
