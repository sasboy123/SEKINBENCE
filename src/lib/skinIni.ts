import type { SkinConfig } from '../types/skin';

export function hexToRgbTuple(hex: string): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return `${r},${g},${b}`;
}

export function rgbTupleToHex(tuple: string): string | null {
  const parts = tuple
    .split(',')
    .map((p) => parseInt(p.trim(), 10))
    .filter((n) => !Number.isNaN(n));
  if (parts.length < 3) return null;
  const [r, g, b] = parts.map((n) => Math.max(0, Math.min(255, n)));
  return (
    '#' +
    [r, g, b]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function generateSkinIni(config: SkinConfig): string {
  const comboLines = config.comboColors
    .slice(0, 8)
    .map((hex, i) => `Combo${i + 1}: ${hexToRgbTuple(hex)}`)
    .join('\n');

  return `[General]
Name: ${config.name || 'Untitled Skin'}
Author: ${config.author || 'SkinBench Studio'}
Version: ${config.version || '2.7'}
AnimationFramerate: 60
AllowSliderBallTint: 1
CursorCentre: 1
CursorExpand: ${config.cursorExpand ? 1 : 0}
CursorRotate: ${config.cursorRotate ? 1 : 0}
CursorTrailRotate: 0
HitCircleOverlayAboveNumber: 1
SliderBallFlip: 0
SliderStyle: 2

[Colours]
${comboLines}
InputOverlayText: 241,243,247
MenuGlow: ${hexToRgbTuple(config.comboColors[0] || '#E11D64')}
SliderBall: ${hexToRgbTuple(config.sliderBallColor)}
SliderBorder: ${hexToRgbTuple(config.sliderBorderColor)}
SliderTrackOverride: ${hexToRgbTuple(config.sliderTrackColor)}
SongSelectActiveText: 255,255,255
SongSelectInactiveText: 200,206,218
SpinnerBackground: 20,24,34

[Fonts]
HitCirclePrefix: default
HitCircleOverlap: ${config.hitCircleOverlap}
ScorePrefix: score
ScoreOverlap: 0
ComboPrefix: score
ComboOverlap: 0
`;
}

export function parseSkinIni(text: string): Partial<SkinConfig> {
  const lines = text.split(/\r?\n/);
  let section = '';
  const combos: Array<{ index: number; hex: string }> = [];
  const partial: Partial<SkinConfig> = {};

  for (const rawLine of lines) {
    const line = rawLine.replace(/\/\/.*$/, '').trim();
    if (!line) continue;

    if (line.startsWith('[') && line.endsWith(']')) {
      section = line.slice(1, -1).trim().toLowerCase();
      continue;
    }

    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) continue;
    const key = line.slice(0, colonIndex).trim();
    const val = line.slice(colonIndex + 1).trim();
    const lowerKey = key.toLowerCase();

    if (section === 'general') {
      if (lowerKey === 'name' && val) partial.name = val;
      else if (lowerKey === 'author' && val) partial.author = val;
      else if (lowerKey === 'version' && val) partial.version = val;
      else if (lowerKey === 'cursorexpand') partial.cursorExpand = val === '1';
      else if (lowerKey === 'cursorrotate') partial.cursorRotate = val === '1';
    } else if (section === 'colours' || section === 'colors') {
      const comboMatch = lowerKey.match(/^combo([1-8])$/);
      if (comboMatch) {
        const hex = rgbTupleToHex(val);
        if (hex) combos.push({ index: Number(comboMatch[1]), hex });
      } else if (lowerKey === 'sliderborder') {
        const hex = rgbTupleToHex(val);
        if (hex) partial.sliderBorderColor = hex;
      } else if (lowerKey === 'slidertrackoverride') {
        const hex = rgbTupleToHex(val);
        if (hex) partial.sliderTrackColor = hex;
      } else if (lowerKey === 'sliderball') {
        const hex = rgbTupleToHex(val);
        if (hex) partial.sliderBallColor = hex;
      }
    } else if (section === 'fonts') {
      if (lowerKey === 'hitcircleoverlap') {
        const n = parseInt(val, 10);
        if (!Number.isNaN(n)) partial.hitCircleOverlap = Math.max(-40, Math.min(80, n));
      }
    }
  }

  if (combos.length > 0) {
    combos.sort((a, b) => a.index - b.index);
    partial.comboColors = combos.map((c) => c.hex);
  }

  return partial;
}
