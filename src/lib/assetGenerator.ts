import type { AssetSlot, SkinConfig } from '../types/skin';
import { HITSOUND_GROUPS, generateHitsoundSet } from './hitsounds';
import { BACKDROP_ASSETS } from './presets';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  return [canvas, ctx];
}

export function createBlankPng(): string {
  const [c] = makeCanvas(2, 2);
  return c.toDataURL('image/png');
}

function renderHitcircle(config: SkinConfig): string {
  const size = 256;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 112;
  const [c, ctx] = makeCanvas(size, size);

  // Neutral white/grayscale base so osu! tints it with combo colors accurately
  const fillAlpha = config.fillOpacity;
  const strokeW = Math.max(6, Math.min(28, config.ringThickness));

  if (config.hitcircleStyle === 'minimal-flat') {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${fillAlpha})`;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, radius - strokeW / 2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.96)';
    ctx.lineWidth = strokeW;
    ctx.stroke();
  } else if (config.hitcircleStyle === 'double-ring') {
    const grad = ctx.createRadialGradient(cx, cy - 28, 12, cx, cy, radius);
    grad.addColorStop(0, `rgba(255,255,255,${Math.min(1, fillAlpha + 0.14)})`);
    grad.addColorStop(1, `rgba(210,210,215,${Math.max(0.12, fillAlpha - 0.14)})`);
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 4, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, radius - strokeW * 0.45, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = strokeW * 0.65;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, radius - strokeW * 1.65, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.52)';
    ctx.lineWidth = Math.max(3, strokeW * 0.25);
    ctx.stroke();
  } else if (config.hitcircleStyle === 'crisp-tech') {
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 6, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${fillAlpha * 0.85})`;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, radius - strokeW / 2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = strokeW * 0.72;
    ctx.stroke();

    // 4 directional ticks
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (radius - strokeW - 16), cy + Math.sin(a) * (radius - strokeW - 16));
      ctx.lineTo(cx + Math.cos(a) * (radius - strokeW - 2), cy + Math.sin(a) * (radius - strokeW - 2));
      ctx.stroke();
    }
  } else if (config.hitcircleStyle === 'soft-glow') {
    const outer = ctx.createRadialGradient(cx, cy, radius * 0.45, cx, cy, radius + 12);
    outer.addColorStop(0, `rgba(255,255,255,${fillAlpha})`);
    outer.addColorStop(0.75, 'rgba(255,255,255,0.85)');
    outer.addColorStop(0.92, 'rgba(255,255,255,0.22)');
    outer.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 12, 0, Math.PI * 2);
    ctx.fillStyle = outer;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, radius - strokeW * 0.55, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = strokeW * 0.58;
    ctx.stroke();
  } else if (config.hitcircleStyle === 'ceramic-disk') {
    const diskGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
    diskGrad.addColorStop(0, `rgba(255,255,255,${Math.min(0.95, fillAlpha + 0.25)})`);
    diskGrad.addColorStop(0.55, `rgba(235,238,245,${fillAlpha})`);
    diskGrad.addColorStop(1, `rgba(175,182,196,${Math.max(0.2, fillAlpha - 0.1)})`);
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 2, 0, Math.PI * 2);
    ctx.fillStyle = diskGrad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, radius - strokeW * 0.45, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = strokeW * 0.72;
    ctx.stroke();
  } else {
    // neon-wire
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 6, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.32, fillAlpha * 0.45)})`;
    ctx.fill();

    ctx.shadowColor = 'rgba(255,255,255,0.75)';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - strokeW * 0.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(5, strokeW * 0.45);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  return c.toDataURL('image/png');
}

function renderHitcircleOverlay(config: SkinConfig): string {
  const size = 256;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 112;
  const strokeW = Math.max(6, Math.min(24, config.ringThickness * 0.7));
  const [c, ctx] = makeCanvas(size, size);

  ctx.globalAlpha = config.overlayOpacity;
  ctx.strokeStyle = config.overlayColor;

  if (config.hitcircleStyle === 'ceramic-disk') {
    // crisp outer bevel ring
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 3, 0, Math.PI * 2);
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, radius - 14, 0, Math.PI * 2);
    ctx.globalAlpha = config.overlayOpacity * 0.45;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else if (config.hitcircleStyle === 'crisp-tech') {
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 4, 0, Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.setLineDash([18, 12]);
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (config.hitcircleStyle === 'double-ring') {
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 3, 0, Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 16, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.globalAlpha = config.overlayOpacity * 0.65;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, radius - strokeW * 0.35, 0, Math.PI * 2);
    ctx.lineWidth = strokeW * 0.65;
    ctx.stroke();
  }

  // Subtle top highlight arc
  if (config.hitcircleStyle === 'soft-glow' || config.hitcircleStyle === 'ceramic-disk') {
    ctx.globalAlpha = 0.25 * config.overlayOpacity;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 18, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  return c.toDataURL('image/png');
}

function renderApproachCircle(config: SkinConfig): string {
  const size = 256;
  const cx = size / 2;
  const cy = size / 2;
  const [c, ctx] = makeCanvas(size, size);

  ctx.beginPath();
  ctx.arc(cx, cy, 114, 0, Math.PI * 2);
  ctx.strokeStyle = config.useComboApproachColor ? '#FFFFFF' : config.approachColor;
  ctx.lineWidth = Math.max(5, Math.min(10, Math.round(config.ringThickness * 0.45)));
  ctx.stroke();

  return c.toDataURL('image/png');
}

function renderCursor(config: SkinConfig): string {
  const size = 128;
  const cx = size / 2;
  const cy = size / 2;
  const [c, ctx] = makeCanvas(size, size);

  if (config.cursorStyle === 'dot-ring') {
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.strokeStyle = config.cursorBorderColor;
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fillStyle = config.cursorColor;
    ctx.fill();
  } else if (config.cursorStyle === 'crosshair') {
    ctx.strokeStyle = config.cursorBorderColor;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const gap = 12;
    const len = 34;
    ctx.beginPath();
    ctx.moveTo(cx - len, cy); ctx.lineTo(cx - gap, cy);
    ctx.moveTo(cx + gap, cy); ctx.lineTo(cx + len, cy);
    ctx.moveTo(cx, cy - len); ctx.lineTo(cx, cy - gap);
    ctx.moveTo(cx, cy + gap); ctx.lineTo(cx, cy + len);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = config.cursorColor;
    ctx.fill();
  } else if (config.cursorStyle === 'triangle') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(30, 22);
    ctx.lineTo(-30, 22);
    ctx.closePath();
    ctx.fillStyle = config.cursorColor;
    ctx.globalAlpha = 0.25;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = config.cursorBorderColor;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 4, 7, 0, Math.PI * 2);
    ctx.fillStyle = config.cursorColor;
    ctx.fill();
    ctx.restore();
  } else if (config.cursorStyle === 'hollow-circle') {
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.strokeStyle = config.cursorBorderColor;
    ctx.lineWidth = 7;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.strokeStyle = config.cursorColor;
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (config.cursorStyle === 'diamond') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = config.cursorColor;
    ctx.globalAlpha = 0.24;
    ctx.fillRect(-24, -24, 48, 48);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = config.cursorBorderColor;
    ctx.lineWidth = 6;
    ctx.strokeRect(-24, -24, 48, 48);
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fillStyle = config.cursorColor;
    ctx.fill();
  } else {
    // dot-only
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fillStyle = config.cursorColor;
    ctx.fill();
    ctx.strokeStyle = config.cursorBorderColor;
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  return c.toDataURL('image/png');
}

function renderCursorTrail(config: SkinConfig): string {
  const size = 96;
  const cx = size / 2;
  const cy = size / 2;
  const [c, ctx] = makeCanvas(size, size);

  if (!config.cursorTrailEnabled) return c.toDataURL('image/png');

  const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 38);
  grad.addColorStop(0, config.cursorTrailColor);
  grad.addColorStop(0.5, `${config.cursorTrailColor}80`);
  grad.addColorStop(1, `${config.cursorTrailColor}00`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 38, 0, Math.PI * 2);
  ctx.fill();

  return c.toDataURL('image/png');
}

function renderSliderBall(config: SkinConfig): string {
  const size = 256;
  const cx = size / 2;
  const cy = size / 2;
  const [c, ctx] = makeCanvas(size, size);

  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20,24,34,0.35)';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, 100, 0, Math.PI * 2);
  ctx.strokeStyle = config.sliderBallColor;
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.fillStyle = config.sliderBallColor;
  ctx.fill();

  return c.toDataURL('image/png');
}

function renderSliderFollowCircle(config: SkinConfig): string {
  const size = 384;
  const cx = size / 2;
  const cy = size / 2;
  const [c, ctx] = makeCanvas(size, size);

  const grad = ctx.createRadialGradient(cx, cy, 110, cx, cy, 178);
  grad.addColorStop(0, `${config.followCircleColor}0A`);
  grad.addColorStop(0.82, `${config.followCircleColor}2A`);
  grad.addColorStop(1, `${config.followCircleColor}00`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 178, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, 168, 0, Math.PI * 2);
  ctx.strokeStyle = config.followCircleColor;
  ctx.lineWidth = 8;
  ctx.stroke();

  return c.toDataURL('image/png');
}

function renderReverseArrow(config: SkinConfig): string {
  const size = 256;
  const cx = size / 2;
  const cy = size / 2;
  const [c, ctx] = makeCanvas(size, size);

  ctx.strokeStyle = config.overlayColor;
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(cx - 28, cy - 42);
  ctx.lineTo(cx + 26, cy);
  ctx.lineTo(cx - 28, cy + 42);
  ctx.stroke();

  return c.toDataURL('image/png');
}

function renderFollowPoint(config: SkinConfig): string {
  const [c, ctx] = makeCanvas(64, 64);
  if (!config.followPointsEnabled) return c.toDataURL('image/png');

  ctx.beginPath();
  ctx.arc(32, 32, 10, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fill();
  return c.toDataURL('image/png');
}

function renderNumber(digit: number, config: SkinConfig): string {
  const [c, ctx] = makeCanvas(160, 192);
  const fontSize = Math.round(118 * config.numberScale);
  ctx.font = `${config.numberWeight} ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (config.numberStroke) {
    ctx.strokeStyle = 'rgba(0,0,0,0.68)';
    ctx.lineWidth = 10;
    ctx.lineJoin = 'round';
    ctx.strokeText(String(digit), 80, 99);
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(String(digit), 80, 99);
  return c.toDataURL('image/png');
}

function renderJudgment(kind: '300' | '100' | '50' | 'miss', config: SkinConfig): string {
  const [c, ctx] = makeCanvas(256, 128);
  if (kind === '300' && config.judgmentStyle === 'blank-300') {
    return c.toDataURL('image/png');
  }

  const label = kind === 'miss' ? '×' : kind;
  const color =
    kind === '300'
      ? '#38BDF8'
      : kind === '100'
        ? '#4ADE80'
        : kind === '50'
          ? '#FBBF24'
          : '#F43F5E';

  if (config.judgmentStyle === 'minimal' && kind !== 'miss') {
    ctx.beginPath();
    ctx.arc(128, 64, 16, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(128, 64, 24, 0, Math.PI * 2);
    ctx.strokeStyle = `${color}80`;
    ctx.lineWidth = 4;
    ctx.stroke();
    return c.toDataURL('image/png');
  }

  ctx.font = `${config.judgmentStyle === 'bold' ? '800' : '700'} ${kind === 'miss' ? 92 : 76}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(10,12,18,0.85)';
  ctx.lineWidth = 10;
  ctx.lineJoin = 'round';
  ctx.strokeText(label, 128, 66);
  ctx.fillStyle = color;
  ctx.fillText(label, 128, 66);
  return c.toDataURL('image/png');
}

function renderRankingBadge(grade: 'SS' | 'S' | 'A' | 'B', config: SkinConfig): string {
  const [c, ctx] = makeCanvas(192, 192);
  const color =
    grade === 'SS'
      ? '#FDE047'
      : grade === 'S'
        ? '#FACC15'
        : grade === 'A'
          ? '#4ADE80'
          : '#60A5FA';

  ctx.beginPath();
  ctx.arc(96, 96, 72, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(14,16,22,0.72)';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = color;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(96, 96, 58, 0, Math.PI * 2);
  ctx.strokeStyle = `${config.comboColors[0] || color}66`;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = '800 68px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(grade, 96, 100);
  return c.toDataURL('image/png');
}

export function generateAllSkinAssets(config: SkinConfig): Record<string, AssetSlot> {
  const slots: Record<string, AssetSlot> = {};

  const put = (slot: AssetSlot) => {
    slots[slot.key] = slot;
  };

  put({
    key: 'hitcircle',
    filename: 'hitcircle@2x.png',
    sdFilename: 'hitcircle.png',
    label: 'Hitcircle Base',
    category: 'gameplay',
    width: 256,
    height: 256,
    dataUrl: renderHitcircle(config),
    source: 'generated',
    mimeType: 'image/png',
  });

  put({
    key: 'hitcircleoverlay',
    filename: 'hitcircleoverlay@2x.png',
    sdFilename: 'hitcircleoverlay.png',
    label: 'Hitcircle Overlay',
    category: 'gameplay',
    width: 256,
    height: 256,
    dataUrl: renderHitcircleOverlay(config),
    source: 'generated',
    mimeType: 'image/png',
  });

  put({
    key: 'approachcircle',
    filename: 'approachcircle@2x.png',
    sdFilename: 'approachcircle.png',
    label: 'Approach Circle',
    category: 'gameplay',
    width: 256,
    height: 256,
    dataUrl: renderApproachCircle(config),
    source: 'generated',
    mimeType: 'image/png',
  });

  put({
    key: 'sliderb0',
    filename: 'sliderb0@2x.png',
    sdFilename: 'sliderb0.png',
    label: 'Slider Ball',
    category: 'gameplay',
    width: 256,
    height: 256,
    dataUrl: renderSliderBall(config),
    source: 'generated',
    mimeType: 'image/png',
  });

  put({
    key: 'sliderfollowcircle',
    filename: 'sliderfollowcircle@2x.png',
    sdFilename: 'sliderfollowcircle.png',
    label: 'Slider Follow Circle',
    category: 'gameplay',
    width: 384,
    height: 384,
    dataUrl: renderSliderFollowCircle(config),
    source: 'generated',
    mimeType: 'image/png',
  });

  put({
    key: 'reversearrow',
    filename: 'reversearrow@2x.png',
    sdFilename: 'reversearrow.png',
    label: 'Reverse Arrow',
    category: 'gameplay',
    width: 256,
    height: 256,
    dataUrl: renderReverseArrow(config),
    source: 'generated',
    mimeType: 'image/png',
  });

  put({
    key: 'followpoint',
    filename: 'followpoint@2x.png',
    sdFilename: 'followpoint.png',
    label: 'Follow Point',
    category: 'gameplay',
    width: 64,
    height: 64,
    dataUrl: renderFollowPoint(config),
    source: config.followPointsEnabled ? 'generated' : 'blank',
    mimeType: 'image/png',
  });

  put({
    key: 'cursor',
    filename: 'cursor@2x.png',
    sdFilename: 'cursor.png',
    label: 'Cursor',
    category: 'cursor',
    width: 128,
    height: 128,
    dataUrl: renderCursor(config),
    source: 'generated',
    mimeType: 'image/png',
  });

  put({
    key: 'cursortrail',
    filename: 'cursortrail@2x.png',
    sdFilename: 'cursortrail.png',
    label: 'Cursor Trail',
    category: 'cursor',
    width: 96,
    height: 96,
    dataUrl: renderCursorTrail(config),
    source: config.cursorTrailEnabled ? 'generated' : 'blank',
    mimeType: 'image/png',
  });

  for (let d = 0; d <= 9; d++) {
    put({
      key: `default-${d}`,
      filename: `default-${d}@2x.png`,
      sdFilename: `default-${d}.png`,
      label: `Combo Digit ${d}`,
      category: 'numbers',
      width: 160,
      height: 192,
      dataUrl: renderNumber(d, config),
      source: 'generated',
      mimeType: 'image/png',
    });
  }

  (['300', '100', '50', 'miss'] as const).forEach((k) => {
    const fileKey = k === 'miss' ? 'hit0' : `hit${k}`;
    put({
      key: fileKey,
      filename: `${fileKey}@2x.png`,
      sdFilename: `${fileKey}.png`,
      label: k === 'miss' ? 'Miss (hit0)' : `Hit ${k}`,
      category: 'judgments',
      width: 256,
      height: 128,
      dataUrl: renderJudgment(k, config),
      source: k === '300' && config.judgmentStyle === 'blank-300' ? 'blank' : 'generated',
      mimeType: 'image/png',
    });
  });

  (['SS', 'S', 'A', 'B'] as const).forEach((grade) => {
    const key = `ranking-${grade.toLowerCase()}`;
    const filename = `ranking-${grade}@2x.png`;
    put({
      key,
      filename,
      sdFilename: `ranking-${grade}.png`,
      label: `Rank ${grade}`,
      category: 'ranking',
      width: 192,
      height: 192,
      dataUrl: renderRankingBadge(grade, config),
      source: 'generated',
      mimeType: 'image/png',
    });
  });

  const hitsounds = generateHitsoundSet(config.hitsoundPreset);
  for (const group of HITSOUND_GROUPS) {
    for (const item of group.items) {
      put({
        key: item.key,
        filename: `${item.key}.wav`,
        sdFilename: `${item.key}.wav`,
        label: `${group.label} · ${item.label}`,
        category: 'audio',
        width: 0,
        height: 0,
        dataUrl: hitsounds[item.key] || '',
        source: 'generated',
        mimeType: 'audio/wav',
      });
    }
  }

  const bgUrl =
    config.backdropKey === 'custom'
      ? config.customBackdropUrl || ''
      : config.backdropKey === 'solid-dark'
        ? ''
        : BACKDROP_ASSETS[config.backdropKey]?.url || '';

  if (bgUrl) {
    put({
      key: 'menu-background',
      filename: 'menu-background.jpg',
      sdFilename: 'menu-background.jpg',
      label: 'Menu Background',
      category: 'background',
      width: 1280,
      height: 720,
      dataUrl: bgUrl,
      source: config.backdropKey === 'custom' ? 'uploaded' : 'generated',
      mimeType: 'image/jpeg',
    });
  }

  return slots;
}

export async function downscaleImageDataUrl(dataUrl: string, scale = 0.5): Promise<Blob | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const [c, ctx] = makeCanvas(w, h);
      ctx.drawImage(img, 0, 0, w, h);
      c.toBlob((blob) => resolve(blob), 'image/png');
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}
