export type PageRoute = 'home' | 'simulations' | 'workspace';

export type SimulationId =
  | 'matter-antimatter'
  | 'volcano'
  | 'solar-system'
  | 'black-hole'
  | 'weather'
  | 'virus'
  | 'solar-system-end';

export type BackgroundSceneId =
  | 'atom'
  | 'black-hole'
  | 'star-planet'
  | 'molecule'
  | 'galaxy'
  | 'virus';

export interface AppSettings {
  theme: 'dark' | 'light';
  particleDensity: 'low' | 'balanced' | 'high';
  reducedMotion: boolean;
  soundEnabled: boolean;
  autoMorphBackground: boolean;
  activeBackgroundScene: BackgroundSceneId;
}

export interface SimulationMeta {
  id: SimulationId;
  indexLabel: string;
  title: string;
  category: string;
  shortDescription: string;
  accentHex: string;
  secondaryHex: string;
  equation: string;
  explanation: string;
  observations: string[];
  modelNote: string;
  has3DCamera: boolean;
}

export interface ReadoutItem {
  label: string;
  value: string;
  unit?: string;
  tone?: 'default' | 'cyan' | 'purple' | 'amber' | 'rose' | 'emerald';
}

export interface SimulationStatus {
  label: string;
  tone: 'default' | 'cyan' | 'purple' | 'amber' | 'rose' | 'emerald';
}

export interface ControlProps {
  running: boolean;
  speedMultiplier: number;
  resetSignal: number;
  stepSignal: number;
  cameraResetSignal: number;
  theme: 'dark' | 'light';
  reducedMotion: boolean;
  onReadouts: (items: ReadoutItem[], status?: SimulationStatus) => void;
}
