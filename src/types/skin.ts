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
  | 'feather-click';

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

export type AppTab = 'studio' | 'mixer' | 'assets' | 'import' | 'ini';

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
