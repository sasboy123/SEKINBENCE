import type {
  AssetSlot,
  ImportedSkinPack,
  MixerCategoryId,
  SkinConfig,
} from '../types/skin';
import { generateAllSkinAssets } from './assetGenerator';
import { ALL_HITSOUND_KEYS } from './hitsounds';
import { SKIN_PRESETS } from './presets';

export interface MixerCategoryDef {
  id: MixerCategoryId;
  label: string;
  description: string;
  assetKeys: string[];
  hasIniSettings?: boolean;
}

export const MIXER_CATEGORIES: MixerCategoryDef[] = [
  {
    id: 'hitcircles',
    label: 'Hitcircles',
    description: 'Circle base, overlay ring, approach circle & follow points',
    assetKeys: ['hitcircle', 'hitcircleoverlay', 'sliderstartcircle', 'sliderstartcircleoverlay', 'approachcircle', 'followpoint'],
  },
  {
    id: 'colors',
    label: 'Combo Colors',
    description: 'skin.ini Combo1–Combo8 tint cycle for circles & glow',
    assetKeys: [],
    hasIniSettings: true,
  },
  {
    id: 'numbers',
    label: 'Combo Numbers',
    description: 'default-0 through default-9 sprites & HitCircleOverlap',
    assetKeys: Array.from({ length: 10 }, (_, i) => `default-${i}`),
    hasIniSettings: true,
  },
  {
    id: 'cursor',
    label: 'Cursor',
    description: 'Cursor sprite, middle dot, trail & expand/rotate behavior',
    assetKeys: ['cursor', 'cursormiddle', 'cursortrail'],
    hasIniSettings: true,
  },
  {
    id: 'sliders',
    label: 'Sliders',
    description: 'Slider ball, follow circle, reverse arrow, end circle & tick dot',
    assetKeys: ['sliderb0', 'sliderfollowcircle', 'reversearrow', 'sliderendcircle', 'sliderendcircleoverlay', 'sliderscorepoint'],
    hasIniSettings: true,
  },
  {
    id: 'judgments',
    label: 'Hit Judgments',
    description: 'hit300/g/k, hit100/k, hit50 & miss (hit0) popups',
    assetKeys: ['hit300', 'hit300g', 'hit300k', 'hit100', 'hit100k', 'hit50', 'hit0'],
  },
  {
    id: 'hitsounds',
    label: 'Hitsounds',
    description: 'Normal, Soft, Drum, Spinner & Nightcore WAV samples (27 files)',
    assetKeys: ALL_HITSOUND_KEYS,
  },
  {
    id: 'ranking',
    label: 'Ranking Grades',
    description: 'End-screen SS, S, A & B rank badges',
    assetKeys: ['ranking-ss', 'ranking-s', 'ranking-a', 'ranking-b'],
  },
  {
    id: 'background',
    label: 'Background',
    description: 'Menu & stage playfield artwork (menu-background.jpg)',
    assetKeys: ['menu-background'],
  },
];

export interface RemixSource {
  id: string;
  label: string;
  kind: 'preset' | 'imported';
  configPatch?: Partial<SkinConfig>;
  assets: Record<string, AssetSlot>;
  presetCategory?: string;
}

const presetAssetCache = new Map<string, Record<string, AssetSlot>>();

export function getPresetSourceAssets(presetId: string): Record<string, AssetSlot> {
  const cached = presetAssetCache.get(presetId);
  if (cached) return cached;
  const preset = SKIN_PRESETS.find((p) => p.id === presetId);
  if (!preset) return {};
  const generated = generateAllSkinAssets(preset.config);
  presetAssetCache.set(presetId, generated);
  return generated;
}

export function buildAllRemixSources(importedPacks: ImportedSkinPack[]): RemixSource[] {
  const presetSources: RemixSource[] = SKIN_PRESETS.map((preset) => ({
    id: `preset:${preset.id}`,
    label: preset.label,
    kind: 'preset',
    presetCategory: preset.category,
    configPatch: preset.config,
    assets: getPresetSourceAssets(preset.id),
  }));

  const importedSources: RemixSource[] = importedPacks.map((pack) => {
    const assetMap: Record<string, AssetSlot> = {};
    for (const a of pack.assets) {
      const isAudio = a.mimeType.startsWith('audio/');
      assetMap[a.key] = {
        key: a.key,
        filename: a.filename,
        sdFilename: a.filename.replace(/@2x(?=\.[^.]+$)/, ''),
        label: a.key,
        category: isAudio ? 'audio' : a.key === 'menu-background' ? 'background' : 'gameplay',
        width: 0,
        height: 0,
        dataUrl: a.dataUrl,
        source: 'imported',
        sourceLabel: pack.name,
        mimeType: a.mimeType,
      };
    }
    return {
      id: `pack:${pack.id}`,
      label: pack.name,
      kind: 'imported',
      configPatch: pack.parsedConfig,
      assets: assetMap,
    };
  });

  return [...importedSources, ...presetSources];
}

export function countAvailableForKeys(
  source: RemixSource,
  keys: string[]
): { available: number; total: number } {
  let available = 0;
  for (const key of keys) {
    if (source.assets[key]?.dataUrl) available++;
  }
  return { available, total: keys.length };
}

export function countAvailableForCategory(
  source: RemixSource,
  category: MixerCategoryDef
): { available: number; total: number } {
  if (category.id === 'colors') {
    const hasColors = (source.configPatch?.comboColors?.length ?? 0) > 0;
    return { available: hasColors ? 1 : 0, total: 1 };
  }
  return countAvailableForKeys(source, category.assetKeys);
}

export function extractCategoryConfigPatch(
  categoryId: MixerCategoryId,
  source: RemixSource
): Partial<SkinConfig> {
  const cfg = source.configPatch;
  if (!cfg) return {};

  if (categoryId === 'colors') {
    return cfg.comboColors?.length ? { comboColors: [...cfg.comboColors] } : {};
  }
  if (categoryId === 'numbers') {
    const patch: Partial<SkinConfig> = {};
    if (cfg.hitCircleOverlap !== undefined) patch.hitCircleOverlap = cfg.hitCircleOverlap;
    if (source.kind === 'preset') {
      if (cfg.numberScale !== undefined) patch.numberScale = cfg.numberScale;
      if (cfg.numberWeight !== undefined) patch.numberWeight = cfg.numberWeight;
      if (cfg.numberStroke !== undefined) patch.numberStroke = cfg.numberStroke;
    }
    return patch;
  }
  if (categoryId === 'cursor') {
    const patch: Partial<SkinConfig> = {};
    if (cfg.cursorExpand !== undefined) patch.cursorExpand = cfg.cursorExpand;
    if (cfg.cursorRotate !== undefined) patch.cursorRotate = cfg.cursorRotate;
    if (source.kind === 'preset') {
      if (cfg.cursorSize !== undefined) patch.cursorSize = cfg.cursorSize;
      if (cfg.cursorTrailEnabled !== undefined) patch.cursorTrailEnabled = cfg.cursorTrailEnabled;
      if (cfg.cursorTrailLength !== undefined) patch.cursorTrailLength = cfg.cursorTrailLength;
      if (cfg.cursorStyle !== undefined) patch.cursorStyle = cfg.cursorStyle;
      if (cfg.cursorColor !== undefined) patch.cursorColor = cfg.cursorColor;
      if (cfg.cursorBorderColor !== undefined) patch.cursorBorderColor = cfg.cursorBorderColor;
      if (cfg.cursorTrailColor !== undefined) patch.cursorTrailColor = cfg.cursorTrailColor;
    }
    return patch;
  }
  if (categoryId === 'sliders') {
    const patch: Partial<SkinConfig> = {};
    if (cfg.sliderTrackColor !== undefined) patch.sliderTrackColor = cfg.sliderTrackColor;
    if (cfg.sliderBorderColor !== undefined) patch.sliderBorderColor = cfg.sliderBorderColor;
    if (cfg.sliderBallColor !== undefined) patch.sliderBallColor = cfg.sliderBallColor;
    if (source.kind === 'preset' && cfg.followCircleColor !== undefined) {
      patch.followCircleColor = cfg.followCircleColor;
    }
    return patch;
  }
  if (categoryId === 'background' && source.kind === 'preset' && cfg.backdropKey) {
    return { backdropKey: cfg.backdropKey };
  }
  if (categoryId === 'hitcircles' && source.kind === 'preset') {
    const patch: Partial<SkinConfig> = {};
    if (cfg.hitcircleStyle !== undefined) patch.hitcircleStyle = cfg.hitcircleStyle;
    if (cfg.overlayColor !== undefined) patch.overlayColor = cfg.overlayColor;
    if (cfg.approachColor !== undefined) patch.approachColor = cfg.approachColor;
    if (cfg.useComboApproachColor !== undefined) {
      patch.useComboApproachColor = cfg.useComboApproachColor;
    }
    if (cfg.followPointsEnabled !== undefined) patch.followPointsEnabled = cfg.followPointsEnabled;
    if (cfg.ringThickness !== undefined) patch.ringThickness = cfg.ringThickness;
    if (cfg.fillOpacity !== undefined) patch.fillOpacity = cfg.fillOpacity;
    return patch;
  }
  if (categoryId === 'judgments' && source.kind === 'preset' && cfg.judgmentStyle) {
    return {
      judgmentStyle: cfg.judgmentStyle,
      ...(cfg.hide300 !== undefined ? { hide300: cfg.hide300 } : {}),
    };
  }
  if (categoryId === 'hitsounds' && source.kind === 'preset' && cfg.hitsoundPreset) {
    return {
      hitsoundPreset: cfg.hitsoundPreset,
      ...(cfg.muteExtraHitsounds !== undefined
        ? { muteExtraHitsounds: cfg.muteExtraHitsounds }
        : {}),
    };
  }
  return {};
}
