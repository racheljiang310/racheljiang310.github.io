// Names of the 3D scenes that a section, job or project can show. Components: src/scenes/.
export const sceneNames = ['booster', 'satellites', 'stepper', 'alignment', 'chip', 'memory'] as const;
export type SceneName = (typeof sceneNames)[number];
