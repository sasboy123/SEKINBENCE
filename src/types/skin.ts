export type HitcircleStyle =
  | 'minimal-flat'
  | 'double-ring'
  | 'crisp-tech'
  | 'soft-glow'
  | 'ceramic-disk'
  | 'neon-wire';

export type CursorStyle =
  | 'dot-ring'
  | 'seoul-glow'
  | 'crosshair'
  | 'triangle'
  | 'hollow-circle'
  | 'diamond'
  | 'dot-only';

export type JudgmentStyle = 'minimal' | 'bold' | 'blank-300';

export type HitsoundPreset =
  | 'soft-pop'
  | 'crisp-click'
  | 'warm-wood'
  | 'mechanical'
  | 'synth-tick'
  | 'clean-silent'
  | 'seoul-soft'
  | 'bubble-pop'
  | 'feather-click'
  | 'custom';

export interface CustomHitsoundParams {
  baseFreq: number;       // 80..1200 Hz
  pitchDrop: number;      // 0..1800 Hz
  pitchSpeed: number;     // 20..240 exponential decay rate
  decayMs: number;        // 30..240 ms
  attackMs: number;       // 0.5..12 ms
  warmth: number;         // 0..1 harmonic body mix
  noiseMix: number;       // 0..1 click transient noise
  noiseBright: number;    // 0.1..0.98 high-pass factor
  volume: number;         // 0.2..1.0 output gain
  softPitch: number;      // 0.65..1.0 pitch multiplier for soft set
  drumPunch: number;      // 0..1 drum set low-end punch
}

export type BackdropKey =
  | 'minimal-slate'
  | 'kyoto-rain'
  | 'sakura-dusk'
  | 'alpine-dawn'
  | 'solid-dark'
  | 'custom';

export interface SkinConfig {
  name: string;
  author: string;
  version: string;
  hitcircleStyle: HitcircleStyle;
  cursorStyle: CursorStyle;
  judgmentStyle: JudgmentStyle;
  hitsoundPreset: HitsoundPreset;
  comboColors: string[];
  overlayColor: string;
  approachColor: string;
  useComboApproachColor: boolean;
  cursorColor: string;
  cursorBorderColor: string;
  cursorTrailColor: string;
  sliderTrackColor: string;
  sliderBorderColor: string;
  sliderBallColor: string;
  followCircleColor: string;
  ringThickness: number;
  fillOpacity: number;
  overlayOpacity: number;
  cursorSize: number;
  cursorExpand: boolean;
  cursorRotate: boolean;
  cursorTrailEnabled: boolean;
  cursorTrailLength: number;
  numberScale: number;
  numberWeight: '500' | '700' | '800';
  numberStroke: boolean;
  hitCircleOverlap: number;
  followPointsEnabled: boolean;
  showSliderEndCircle: boolean;
  hideKiaiEffects: boolean;
  hideComboBurst: boolean;
  hideGekiKatu: boolean;
  hide300: boolean;
  muteExtraHitsounds: boolean;
  customHitsound?: CustomHitsoundParams;
  customHitsoundOverrides?: Record<string, CustomHitsoundParams>;
  customHitsoundMuted?: Record<string, boolean>;
  cleanHud: boolean;
  backdropKey: BackdropKey;
  customBackdropUrl?: string;
}

export type AssetSource = 'generated' | 'imported' | 'uploaded' | 'blank';

export interface AssetSlot {
  key: string;
  filename: string;
  sdFilename: string;
  label: string;
  category: 'gameplay' | 'cursor' | 'numbers' | 'judgments' | 'effects' | 'ranking' | 'audio' | 'background';
  width: number;
  height: number;
  dataUrl: string;
  source: AssetSource;
  sourceLabel?: string;
  mimeType: string;
}

export interface ImportedSkinAsset {
  filename: string;
  key: string;
  mimeType: string;
  size: number;
  isHd: boolean;
  dataUrl: string;
}

export interface ImportedSkinPack {
  id: string;
  name: string;
  author?: string;
  sourceLabel: string;
  skinIni: string;
  assets: ImportedSkinAsset[];
  parsedConfig?: Partial<SkinConfig>;
}

export interface PreviewSettings {
  mode: 'auto' | 'play' | 'sheet';
  ar: number;
  cs: number;
  bpm: number;
  dim: number;
  hidden: boolean;
  soundEnabled: boolean;
  stageBg: 'backdrop' | 'dark' | 'checker';
}

export type AppTab = 'studio' | 'mixer' | 'hitsounds' | 'assets' | 'import' | 'ini';

export type MixerCategoryId =
  | 'hitcircles'
  | 'numbers'
  | 'cursor'
  | 'sliders'
  | 'judgments'
  | 'ranking'
  | 'hitsounds'
  | 'colors'
  | 'background';

export interface RemotePageResult {
  type: 'page';
  title: string;
  sourceUrl: string;
  downloadLinks: string[];
  previewImages: string[];
}

export interface RemoteArchiveResult {
  type: 'archive';
  name: string;
  skinIni: string;
  totalEntries: number;
  assets: ImportedSkinAsset[];
}
