// Names of the 3D scenes that a section, job, project or paper can show. Components: src/scenes/.
export const sceneNames = ['booster', 'satellites', 'stepper', 'alignment', 'chip', 'memory', 'spikes'] as const;
export type SceneName = (typeof sceneNames)[number];
