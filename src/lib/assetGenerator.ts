import type { AssetSlot, SkinConfig } from '../types/skin';
import { HITSOUND_GROUPS, MUTED_EXTRA_HITSOUND_KEYS, generateHitsoundSet } from './hitsounds';
import { BACKDROP_ASSETS } from './presets';

const canvasPool = new Map<string, [HTMLCanvasElement, CanvasRenderingContext2D]>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const key = `${w}x${h}`;
  let entry = canvasPool.get(key);
  if (!entry) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    entry = [canvas, ctx];
    canvasPool.set(key, entry);
  }
  const [canvas, ctx] = entry;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
  ctx.setLineDash([]);
  ctx.clearRect(0, 0, w, h);
  return [canvas, ctx];
}

const slotDataUrlCache = new Map<string, string>();
function cachedDataUrl(cacheKey: string, render: () => string): string {
  const hit = slotDataUrlCache.get(cacheKey);
  if (hit !== undefined) return hit;
  const val = render();
  if (slotDataUrlCache.size > 240) {
    const first = slotDataUrlCache.keys().next().value;
    if (first) slotDataUrlCache.delete(first);
  }
  slotDataUrlCache.set(cacheKey, val);
  return val;
}

function safeHex(input: string | undefined, fallback = '#FFFFFF'): string {
  if (!input || typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  const hexMatch = trimmed.match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/);
  if (!hexMatch) return fallback;
  const raw = hexMatch[1];
  if (raw.length === 3) {
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`;
  }
  return `#${raw.slice(0, 6)}`;
}

function toRgba(input: string | undefined, alpha: number, fallback = '#FFFFFF'): string {
  const hex = safeHex(input, fallback).slice(1);
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r},${g},${b},${a})`;
}

let cachedBlankPng: string | null = null;
export function createBlankPng(): string {
  if (cachedBlankPng) return cachedBlankPng;
  const [c] = makeCanvas(1, 1);
  cachedBlankPng = c.toDataURL('image/png');
  return cachedBlankPng;
}

function renderSliderEndCircle(config: SkinConfig): string {
  if (!config.showSliderEndCircle) return createBlankPng();
  const [c, ctx] = makeCanvas(256, 256);
  const cx = 128;
  const cy = 128;
  const r = 108;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255,255,255,${Math.min(0.45, config.fillOpacity * 0.7)})`;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r - Math.max(4, config.ringThickness * 0.35), 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = Math.max(5, Math.round(config.ringThickness * 0.55));
  ctx.stroke();
  return c.toDataURL('image/png');
}

function renderSliderEndOverlay(config: SkinConfig): string {
  if (!config.showSliderEndCircle) return createBlankPng();
  const [c, ctx] = makeCanvas(256, 256);
  ctx.globalAlpha = Math.min(0.85, config.overlayOpacity);
  ctx.strokeStyle = config.overlayColor;
  ctx.lineWidth = Math.max(4, Math.round(config.ringThickness * 0.38));
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();
  return c.toDataURL('image/png');
}

function renderSliderTickDot(config: SkinConfig): string {
  const [c, ctx] = makeCanvas(64, 64);
  ctx.beginPath();
  ctx.arc(32, 32, 9, 0, Math.PI * 2);
  ctx.fillStyle = config.overlayColor;
  ctx.globalAlpha = 0.85;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.stroke();
  return c.toDataURL('image/png');
}

function renderSubtleStar(color: string): string {
  const [c, ctx] = makeCanvas(64, 64);
  const baseColor = safeHex(color, '#FFFFFF');
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 22);
  g.addColorStop(0, baseColor);
  g.addColorStop(0.45, toRgba(baseColor, 0.33));
  g.addColorStop(1, toRgba(baseColor, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(32, 32, 22, 0, Math.PI * 2);
  ctx.fill();
  return c.toDataURL('image/png');
}

function renderScorebarBg(): string {
  const [c, ctx] = makeCanvas(1280, 28);
  ctx.fillStyle = 'rgba(12,14,20,0.68)';
  ctx.beginPath();
  ctx.roundRect(12, 8, 560, 12, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();
  return c.toDataURL('image/png');
}

function renderScorebarColour(config: SkinConfig): string {
  const [c, ctx] = makeCanvas(552, 8);
  const grad = ctx.createLinearGradient(0, 0, 552, 0);
  grad.addColorStop(0, safeHex(config.comboColors[0], '#E11D64'));
  grad.addColorStop(1, safeHex(config.comboColors[1], '#F8FAFC'));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(0, 0, 552, 8, 4);
  ctx.fill();
  return c.toDataURL('image/png');
}

function renderInputOverlayBg(): string {
  const [c, ctx] = makeCanvas(96, 200);
  ctx.fillStyle = 'rgba(14,16,22,0.52)';
  ctx.beginPath();
  ctx.roundRect(6, 6, 84, 188, 14);
  ctx.fill();
  return c.toDataURL('image/png');
}

function renderInputOverlayKey(config: SkinConfig): string {
  const [c, ctx] = makeCanvas(92, 92);
  ctx.fillStyle = 'rgba(20,24,34,0.82)';
  ctx.beginPath();
  ctx.roundRect(10, 10, 72, 72, 12);
  ctx.fill();
  ctx.strokeStyle = config.overlayColor;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 3;
  ctx.stroke();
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
  } else if (config.cursorStyle === 'seoul-glow') {
    const core = safeHex(config.cursorColor, '#FFFFFF');
    const ring = safeHex(config.cursorBorderColor, '#38BDF8');

    // Soft ambient outer bloom (Seoul / Shigetora glow halo)
    const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, 56);
    aura.addColorStop(0, toRgba(ring, 0.34));
    aura.addColorStop(0.55, toRgba(ring, 0.16));
    aura.addColorStop(1, toRgba(ring, 0));
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.fill();

    // Soft ring glow under-stroke
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 31, 0, Math.PI * 2);
    ctx.strokeStyle = toRgba(ring, 0.55);
    ctx.lineWidth = 8;
    ctx.shadowColor = ring;
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.restore();

    // Crisp thin outer rim
    ctx.beginPath();
    ctx.arc(cx, cy, 31, 0, Math.PI * 2);
    ctx.strokeStyle = toRgba('#FFFFFF', 0.92);
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Inner pinpoint glow
    const innerGlow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 16);
    innerGlow.addColorStop(0, core);
    innerGlow.addColorStop(0.45, toRgba(ring, 0.45));
    innerGlow.addColorStop(1, toRgba(ring, 0));
    ctx.fillStyle = innerGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fill();

    // Crisp small center dot for pinpoint aim
    ctx.beginPath();
    ctx.arc(cx, cy, 6.2, 0, Math.PI * 2);
    ctx.fillStyle = core;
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

  const trailColor = safeHex(config.cursorTrailColor, '#FACC15');
  if (config.cursorStyle === 'seoul-glow') {
    const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, 34);
    grad.addColorStop(0, toRgba(trailColor, 0.72));
    grad.addColorStop(0.32, toRgba(trailColor, 0.36));
    grad.addColorStop(0.68, toRgba(trailColor, 0.1));
    grad.addColorStop(1, toRgba(trailColor, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
    return c.toDataURL('image/png');
  }

  const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 38);
  grad.addColorStop(0, trailColor);
  grad.addColorStop(0.5, toRgba(trailColor, 0.5));
  grad.addColorStop(1, toRgba(trailColor, 0));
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

  const fcColor = safeHex(config.followCircleColor, '#E11D64');
  const grad = ctx.createRadialGradient(cx, cy, 110, cx, cy, 178);
  grad.addColorStop(0, toRgba(fcColor, 0.04));
  grad.addColorStop(0.82, toRgba(fcColor, 0.16));
  grad.addColorStop(1, toRgba(fcColor, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 178, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, 168, 0, Math.PI * 2);
  ctx.strokeStyle = fcColor;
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
  if (kind === '300' && (config.hide300 || config.judgmentStyle === 'blank-300')) {
    return createBlankPng();
  }
  const [c, ctx] = makeCanvas(256, 128);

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
    ctx.strokeStyle = toRgba(color, 0.5);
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
  ctx.strokeStyle = toRgba(config.comboColors[0] || color, 0.4, color);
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

  const hitcircleData = cachedDataUrl(
    `hc|${config.hitcircleStyle}|${config.ringThickness}|${config.fillOpacity}`,
    () => renderHitcircle(config)
  );
  const hitcircleOverlayData = cachedDataUrl(
    `hco|${config.hitcircleStyle}|${config.ringThickness}|${config.overlayOpacity}|${config.overlayColor}`,
    () => renderHitcircleOverlay(config)
  );

  put({
    key: 'hitcircle',
    filename: 'hitcircle@2x.png',
    sdFilename: 'hitcircle.png',
    label: 'Hitcircle Base',
    category: 'gameplay',
    width: 256,
    height: 256,
    dataUrl: hitcircleData,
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
    dataUrl: hitcircleOverlayData,
    source: 'generated',
    mimeType: 'image/png',
  });

  put({
    key: 'sliderstartcircle',
    filename: 'sliderstartcircle@2x.png',
    sdFilename: 'sliderstartcircle.png',
    label: 'Slider Start Circle',
    category: 'gameplay',
    width: 256,
    height: 256,
    dataUrl: hitcircleData,
    source: 'generated',
    mimeType: 'image/png',
  });

  put({
    key: 'sliderstartcircleoverlay',
    filename: 'sliderstartcircleoverlay@2x.png',
    sdFilename: 'sliderstartcircleoverlay.png',
    label: 'Slider Start Overlay',
    category: 'gameplay',
    width: 256,
    height: 256,
    dataUrl: hitcircleOverlayData,
    source: 'generated',
    mimeType: 'image/png',
  });

  const sliderEndData = cachedDataUrl(
    `sec|${config.showSliderEndCircle}|${config.fillOpacity}|${config.ringThickness}`,
    () => renderSliderEndCircle(config)
  );
  put({
    key: 'sliderendcircle',
    filename: 'sliderendcircle@2x.png',
    sdFilename: 'sliderendcircle.png',
    label: 'Slider End Circle',
    category: 'gameplay',
    width: config.showSliderEndCircle ? 256 : 1,
    height: config.showSliderEndCircle ? 256 : 1,
    dataUrl: sliderEndData,
    source: config.showSliderEndCircle ? 'generated' : 'blank',
    mimeType: 'image/png',
  });

  const sliderEndOverlayData = cachedDataUrl(
    `seo|${config.showSliderEndCircle}|${config.overlayOpacity}|${config.overlayColor}|${config.ringThickness}`,
    () => renderSliderEndOverlay(config)
  );
  put({
    key: 'sliderendcircleoverlay',
    filename: 'sliderendcircleoverlay@2x.png',
    sdFilename: 'sliderendcircleoverlay.png',
    label: 'Slider End Overlay',
    category: 'gameplay',
    width: config.showSliderEndCircle ? 256 : 1,
    height: config.showSliderEndCircle ? 256 : 1,
    dataUrl: sliderEndOverlayData,
    source: config.showSliderEndCircle ? 'generated' : 'blank',
    mimeType: 'image/png',
  });

  put({
    key: 'sliderscorepoint',
    filename: 'sliderscorepoint@2x.png',
    sdFilename: 'sliderscorepoint.png',
    label: 'Slider Tick Dot',
    category: 'gameplay',
    width: 64,
    height: 64,
    dataUrl: cachedDataUrl(`ssp|${config.overlayColor}`, () => renderSliderTickDot(config)),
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
    dataUrl: cachedDataUrl(
      `app|${config.useComboApproachColor}|${config.approachColor}|${config.ringThickness}`,
      () => renderApproachCircle(config)
    ),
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
    dataUrl: cachedDataUrl(`sb0|${config.sliderBallColor}|${config.ringThickness}`, () =>
      renderSliderBall(config)
    ),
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
    dataUrl: cachedDataUrl(`sfc|${config.followCircleColor}`, () =>
      renderSliderFollowCircle(config)
    ),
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
    dataUrl: cachedDataUrl(`ra|${config.overlayColor}`, () => renderReverseArrow(config)),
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
    dataUrl: cachedDataUrl(`fp|${config.followPointsEnabled}|${config.overlayColor}`, () =>
      renderFollowPoint(config)
    ),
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
    dataUrl: cachedDataUrl(
      `cur|${config.cursorStyle}|${config.cursorColor}|${config.cursorBorderColor}`,
      () => renderCursor(config)
    ),
    source: 'generated',
    mimeType: 'image/png',
  });

  put({
    key: 'cursormiddle',
    filename: 'cursormiddle@2x.png',
    sdFilename: 'cursormiddle.png',
    label: 'Cursor Middle (Hidden)',
    category: 'cursor',
    width: 1,
    height: 1,
    dataUrl: createBlankPng(),
    source: 'blank',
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
    dataUrl: cachedDataUrl(
      `ct|${config.cursorTrailEnabled}|${config.cursorStyle}|${config.cursorTrailColor}`,
      () => renderCursorTrail(config)
    ),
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
      dataUrl: cachedDataUrl(
        `num|${d}|${config.numberScale}|${config.numberWeight}|${config.numberStroke}`,
        () => renderNumber(d, config)
      ),
      source: 'generated',
      mimeType: 'image/png',
    });
  }

  const blankPng = createBlankPng();
  const hide300 = Boolean(config.hide300 || config.judgmentStyle === 'blank-300');
  const hit300Url = hide300
    ? blankPng
    : cachedDataUrl(`j|300|${config.judgmentStyle}|${hide300}`, () => renderJudgment('300', config));
  const hit100Url = cachedDataUrl(`j|100|${config.judgmentStyle}`, () => renderJudgment('100', config));
  (['300', '100', '50', 'miss'] as const).forEach((k) => {
    const fileKey = k === 'miss' ? 'hit0' : `hit${k}`;
    const isBlank300 = k === '300' && hide300;
    put({
      key: fileKey,
      filename: `${fileKey}@2x.png`,
      sdFilename: `${fileKey}.png`,
      label: k === 'miss' ? 'Miss (hit0)' : `Hit ${k}`,
      category: 'judgments',
      width: isBlank300 ? 1 : 256,
      height: isBlank300 ? 1 : 128,
      dataUrl:
        k === '300'
          ? hit300Url
          : k === '100'
            ? hit100Url
            : cachedDataUrl(`j|${k}|${config.judgmentStyle}`, () => renderJudgment(k, config)),
      source: isBlank300 ? 'blank' : 'generated',
      mimeType: 'image/png',
    });
  });

  // Geki & Katu judgments (prevents osu!'s default Japanese kanji 激 from appearing!)
  const gekiBlank = config.hideGekiKatu || hide300;
  const katuBlank = config.hideGekiKatu;
  put({
    key: 'hit300g',
    filename: 'hit300g@2x.png',
    sdFilename: 'hit300g.png',
    label: 'Hit 300g (Geki)',
    category: 'judgments',
    width: gekiBlank ? 1 : 256,
    height: gekiBlank ? 1 : 128,
    dataUrl: gekiBlank ? blankPng : hit300Url,
    source: gekiBlank ? 'blank' : 'generated',
    mimeType: 'image/png',
  });
  put({
    key: 'hit300k',
    filename: 'hit300k@2x.png',
    sdFilename: 'hit300k.png',
    label: 'Hit 300k (Katu)',
    category: 'judgments',
    width: gekiBlank ? 1 : 256,
    height: gekiBlank ? 1 : 128,
    dataUrl: gekiBlank ? blankPng : hit300Url,
    source: gekiBlank ? 'blank' : 'generated',
    mimeType: 'image/png',
  });
  put({
    key: 'hit100k',
    filename: 'hit100k@2x.png',
    sdFilename: 'hit100k.png',
    label: 'Hit 100k (Katu)',
    category: 'judgments',
    width: katuBlank ? 1 : 256,
    height: katuBlank ? 1 : 128,
    dataUrl: katuBlank ? blankPng : hit100Url,
    source: katuBlank ? 'blank' : 'generated',
    mimeType: 'image/png',
  });

  // Clean gameplay effect suppressors (kills kiai stars, hit flashes, particles & combo burst mascots)
  const effectDefs: Array<{ key: string; label: string; hide: boolean; color?: string }> = [
    { key: 'star', label: 'Kiai Star 1', hide: config.hideKiaiEffects, color: '#FFFFFF' },
    { key: 'star2', label: 'Kiai Star 2', hide: config.hideKiaiEffects, color: config.comboColors[0] || '#E11D64' },
    { key: 'star3', label: 'Kiai Star 3', hide: config.hideKiaiEffects, color: config.comboColors[1] || '#38BDF8' },
    { key: 'lighting', label: 'Hit Lighting Flash', hide: config.hideKiaiEffects, color: '#FFFFFF' },
    { key: 'particle50', label: 'Particle 50', hide: config.hideKiaiEffects, color: '#FBBF24' },
    { key: 'particle100', label: 'Particle 100', hide: config.hideKiaiEffects, color: '#4ADE80' },
    { key: 'particle300', label: 'Particle 300', hide: config.hideKiaiEffects, color: '#38BDF8' },
    { key: 'sliderpoint10', label: 'Slider Tick +10', hide: config.hideKiaiEffects, color: '#FFFFFF' },
    { key: 'sliderpoint30', label: 'Slider End +30', hide: config.hideKiaiEffects, color: '#FFFFFF' },
    { key: 'comboburst', label: 'Combo Burst Graphic', hide: config.hideComboBurst },
  ];
  for (const ef of effectDefs) {
    put({
      key: ef.key,
      filename: `${ef.key}@2x.png`,
      sdFilename: `${ef.key}.png`,
      label: ef.label,
      category: 'effects',
      width: ef.hide ? 1 : 64,
      height: ef.hide ? 1 : 64,
      dataUrl: ef.hide
        ? blankPng
        : cachedDataUrl(`ef|${ef.color || '#FFFFFF'}`, () =>
            renderSubtleStar(ef.color || '#FFFFFF')
          ),
      source: ef.hide ? 'blank' : 'generated',
      mimeType: 'image/png',
    });
  }

  // Minimal clean HUD elements (replaces default glowing white scorebar & yellow key boxes)
  if (config.cleanHud) {
    put({
      key: 'scorebar-bg',
      filename: 'scorebar-bg@2x.png',
      sdFilename: 'scorebar-bg.png',
      label: 'Health Bar Track',
      category: 'effects',
      width: 1280,
      height: 28,
      dataUrl: cachedDataUrl('hud|sbg', () => renderScorebarBg()),
      source: 'generated',
      mimeType: 'image/png',
    });
    put({
      key: 'scorebar-colour',
      filename: 'scorebar-colour@2x.png',
      sdFilename: 'scorebar-colour.png',
      label: 'Health Bar Fill',
      category: 'effects',
      width: 552,
      height: 8,
      dataUrl: cachedDataUrl(`hud|scol|${config.comboColors[0]}|${config.comboColors[1]}`, () =>
        renderScorebarColour(config)
      ),
      source: 'generated',
      mimeType: 'image/png',
    });
    put({
      key: 'inputoverlay-background',
      filename: 'inputoverlay-background@2x.png',
      sdFilename: 'inputoverlay-background.png',
      label: 'Key Overlay Frame',
      category: 'effects',
      width: 96,
      height: 200,
      dataUrl: cachedDataUrl('hud|iob', () => renderInputOverlayBg()),
      source: 'generated',
      mimeType: 'image/png',
    });
    put({
      key: 'inputoverlay-key',
      filename: 'inputoverlay-key@2x.png',
      sdFilename: 'inputoverlay-key.png',
      label: 'Key Overlay Box',
      category: 'effects',
      width: 92,
      height: 92,
      dataUrl: cachedDataUrl(`hud|iok|${config.comboColors[0]}`, () =>
        renderInputOverlayKey(config)
      ),
      source: 'generated',
      mimeType: 'image/png',
    });
  }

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
      dataUrl: cachedDataUrl(
        `rk|${grade}|${config.comboColors[0]}|${config.comboColors[1]}|${config.comboColors[2]}`,
        () => renderRankingBadge(grade, config)
      ),
      source: 'generated',
      mimeType: 'image/png',
    });
  });

  const silenceExtras = Boolean(config.muteExtraHitsounds || config.hitsoundPreset === 'clean-silent');
  const hitsounds = generateHitsoundSet(
    config.hitsoundPreset,
    silenceExtras,
    config.customHitsound,
    config.customHitsoundOverrides,
    config.customHitsoundMuted
  );
  for (const group of HITSOUND_GROUPS) {
    for (const item of group.items) {
      const hasMuteOverride =
        config.customHitsoundMuted !== undefined && item.key in config.customHitsoundMuted;
      const isMuted = hasMuteOverride
        ? Boolean(config.customHitsoundMuted?.[item.key])
        : silenceExtras && MUTED_EXTRA_HITSOUND_KEYS.has(item.key);
      const isCustomSlot = Boolean(config.customHitsoundOverrides?.[item.key]);
      put({
        key: item.key,
        filename: `${item.key}.wav`,
        sdFilename: `${item.key}.wav`,
        label: `${group.label} · ${item.label}`,
        category: 'audio',
        width: 0,
        height: 0,
        dataUrl: hitsounds[item.key] || '',
        source: isMuted ? 'blank' : 'generated',
        sourceLabel: isMuted ? 'Silent WAV' : isCustomSlot ? 'Custom' : undefined,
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
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}
