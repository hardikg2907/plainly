import type { Panel, SceneId } from "../types";

export const scene = (id: SceneId, at: number, enter?: boolean): Panel => ({ p: "scene", id, at, ...(enter ? { enter } : {}) });
