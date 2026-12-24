import type { Panel, SceneId } from "../types";

export const scene = (id: SceneId, at: number): Panel => ({ p: "scene", id, at });
