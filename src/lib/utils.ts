import { type ClassValue, clsx } from "clsx";
import { merge } from "./merge";

export const cn = (...inputs: ClassValue[]) => merge(clsx(inputs));
