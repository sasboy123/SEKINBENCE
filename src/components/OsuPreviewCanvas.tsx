import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, RotateCcw } from 'lucide-react';
import type { AssetSlot, PreviewSettings, SkinConfig } from '../types/skin';
import { playHitsoundDataUrl } from '../lib/hitsounds';
import { BACKDROP_ASSETS } from '../lib/presets';

interface OsuPreviewCanvasProps {
  config: SkinConfig;
  assets: Record<string, AssetSlot>;
  settings: PreviewSettings;
  onChangeSettings: (patch: Partial<PreviewSettings>) => void;
}

interface DemoObject {
  id: number;
  kind: 'circle' | 'slider';
  x: number; // normalized 0..1 inside 4:3 playfield
  y: number;
  endX?: number;
  endY?: number;
  ctrlX?: number;
  ctrlY?: number;
  repeats?: number;
  comboIndex: number;
  comboNumber: number;
  beatOffset: number; // beats from loop start
  durationBeats: number; // 0 for circle
}

const DEMO_PATTERN: DemoObject[] = [
  { id: 1, kind: 'circle', x: 0.24, y: 0.34, comboIndex: 0, comboNumber: 1, beatOffset: 1.0, durationBeats: 0 },
  { id: 2, kind: 'circle', x: 0.44, y: 0.26, comboIndex: 0, comboNumber: 2, beatOffset: 2.0, durationBeats: 0 },
  { id: 3, kind: 'circle', x: 0.62, y: 0.42, comboIndex: 0, comboNumber: 3, beatOffset: 3.0, durationBeats: 0 },
  {
    id: 4,
    kind: 'slider',
    x: 0.76,
    y: 0.28,
    ctrlX: 0.56,
    ctrlY: 0.64,
    endX: 0.32,
    endY: 0.68,
    repeats: 1,
    comboIndex: 1,
    comboNumber: 1,
    beatOffset: 4.0,
    durationBeats: 2.0,
  },
  // Quick triple burst
  { id: 5, kind: 'circle', x: 0.26, y: 0.56, comboIndex: 2, comboNumber: 1, beatOffset: 7.0, durationBeats: 0 },
  { id: 6, kind: 'circle', x: 0.34, y: 0.46, comboIndex: 2, comboNumber: 2, beatOffset: 7.5, durationBeats: 0 },
  { id: 7, kind: 'circle', x: 0.42, y: 0.56, comboIndex: 2, comboNumber: 3, beatOffset: 8.0, durationBeats: 0 },
  // Jump sequence
  { id: 8, kind: 'circle', x: 0.72, y: 0.66, comboIndex: 3, comboNumber: 1, beatOffset: 9.0, durationBeats: 0 },
  { id: 9, kind: 'circle', x: 0.32, y: 0.24, comboIndex: 3, comboNumber: 2, beatOffset: 10.0, durationBeats: 0 },
  { id: 10, kind: 'circle', x: 0.74, y: 0.32, comboIndex: 3, comboNumber: 3, beatOffset: 11.0, durationBeats: 0 },
  {
    id: 11,
    kind: 'slider',
    x: 0.58,
    y: 0.72,
    ctrlX: 0.42,
    ctrlY: 0.24,
    endX: 0.22,
    endY: 0.58,
    repeats: 2,
    comboIndex: 0,
    comboNumber: 1,
    beatOffset: 12.0,
    durationBeats: 3.0,
  },
];

const LOOP_BEATS = 16.5;

function getApproachMs(ar: number): number {
  if (ar <= 5) return 1200 + (600 * (5 - ar)) / 5;
  return 1200 - (750 * (ar - 5)) / 5;
}

function getQuadPoint(
  t: number,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number
): { x: number; y: number; angle: number } {
  const mt = 1 - t;
  const x = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
  const y = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
  const dx = 2 * mt * (cx - x0) + 2 * t * (x1 - cx);
  const dy = 2 * mt * (cy - y0) + 2 * t * (y1 - cy);
  return { x, y, angle: Math.atan2(dy, dx) };
}

interface BurstEffect {
  x: number;
  y: number;
  born: number;
  color: string;
  judgment: '300' | '100' | '50' | 'miss';
}

export const OsuPreviewCanvas: React.FC<OsuPreviewCanvasProps> = ({
  config,
  assets,
  settings,
  onChangeSettings,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imagesRef = useRef<Record<string, HTMLImageElement>>({});
  const tintCacheRef = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const pointerRef = useRef<{ x: number; y: number; inside: boolean; pressed: boolean; pressAt: number }>({
    x: 400,
    y: 260,
    inside: false,
    pressed: false,
    pressAt: 0,
  });
  const trailRef = useRef<Array<{ x: number; y: number; t: number }>>([]);
  const burstsRef = useRef<BurstEffect[]>([]);
  const hitStateRef = useRef<{
    triggered: Set<string>;
    combo: number;
    score: number;
    judgedCount: number;
    weightedSum: number;
    loopIndex: number;
  }>({
    triggered: new Set(),
    combo: 0,
    score: 0,
    judgedCount: 0,
    weightedSum: 0,
    loopIndex: -1,
  });

  const [hud, setHud] = useState({ combo: 0, score: 0, acc: 100 });
  const [size, setSize] = useState({ w: 800, h: 520 });

  const configRef = useRef(config);
  const settingsRef = useRef(settings);
  const assetsRef = useRef(assets);
  configRef.current = config;
  settingsRef.current = settings;
  assetsRef.current = assets;

  // Track container size responsively
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(320, Math.round(rect.height));
      setSize({ w, h });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Preload active asset images & clear tint cache whenever assets change
  useEffect(() => {
    tintCacheRef.current.clear();
    const map = imagesRef.current;
    Object.entries(assets).forEach(([key, slot]) => {
      if (slot.category === 'audio' || !slot.dataUrl) return;
      const existing = map[key];
      if (existing && existing.dataset.src === slot.dataUrl) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.dataset.src = slot.dataUrl;
      img.src = slot.dataUrl;
      map[key] = img;
    });
  }, [assets]);

  // Also preload active backdrop URL if not already in assets
  useEffect(() => {
    const bgUrl =
      config.backdropKey === 'custom'
        ? config.customBackdropUrl || ''
        : config.backdropKey === 'solid-dark'
          ? ''
          : BACKDROP_ASSETS[config.backdropKey]?.url || '';
    if (!bgUrl) return;
    const existing = imagesRef.current['__backdrop'];
    if (existing && existing.dataset.src === bgUrl) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.dataset.src = bgUrl;
    img.src = bgUrl;
    imagesRef.current['__backdrop'] = img;
  }, [config.backdropKey, config.customBackdropUrl]);

  // Reset interactive score
  const resetPlay = () => {
    hitStateRef.current = {
      triggered: new Set(),
      combo: 0,
      score: 0,
      judgedCount: 0,
      weightedSum: 0,
      loopIndex: -1,
    };
    burstsRef.current = [];
    setHud({ combo: 0, score: 0, acc: 100 });
  };

  // Trigger a hit attempt in Interactive Play mode
  const attemptInteractiveHit = useRef<() => void>(() => {});

  // Main 60fps Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const startTime = performance.now();

    const getTintedImage = (key: string, img: HTMLImageElement, color: string): HTMLCanvasElement => {
      const cacheKey = `${key}|${color}|${img.dataset.src?.slice(-24) || ''}`;
      const cached = tintCacheRef.current.get(cacheKey);
      if (cached) return cached;

      const off = document.createElement('canvas');
      off.width = Math.max(2, img.naturalWidth || 256);
      off.height = Math.max(2, img.naturalHeight || 256);
      const octx = off.getContext('2d')!;
      octx.drawImage(img, 0, 0, off.width, off.height);
      octx.globalCompositeOperation = 'multiply';
      octx.fillStyle = color;
      octx.fillRect(0, 0, off.width, off.height);
      octx.globalCompositeOperation = 'destination-in';
      octx.drawImage(img, 0, 0, off.width, off.height);
      octx.globalCompositeOperation = 'source-over';
      tintCacheRef.current.set(cacheKey, off);
      return off;
    };

    const drawComboNumber = (
      num: number,
      cx: number,
      cy: number,
      radius: number,
      alpha: number
    ) => {
      const digits = String(num).split('');
      const imgs = digits.map((d) => imagesRef.current[`default-${d}`]);
      const allReady = imgs.every((im) => im && im.complete && im.naturalWidth > 0);
      if (!allReady) return;

      const cfg = configRef.current;
      const digitH = radius * 0.92;
      const overlapPx = (cfg.hitCircleOverlap / 160) * digitH;
      const widths = imgs.map((im) => (im.naturalWidth / im.naturalHeight) * digitH);
      const totalW = widths.reduce((a, b) => a + b, 0) - overlapPx * Math.max(0, digits.length - 1);
      let cursorX = cx - totalW / 2;

      ctx.save();
      ctx.globalAlpha = alpha;
      imgs.forEach((im, idx) => {
        ctx.drawImage(im, cursorX, cy - digitH / 2, widths[idx], digitH);
        cursorX += widths[idx] - overlapPx;
      });
      ctx.restore();
    };

    const drawHitCircle = (
      cx: number,
      cy: number,
      radius: number,
      color: string,
      comboNum: number,
      alpha: number,
      approachScale?: number,
      approachAlpha?: number
    ) => {
      const baseImg = imagesRef.current['hitcircle'];
      const overlayImg = imagesRef.current['hitcircleoverlay'];
      const appImg = imagesRef.current['approachcircle'];
      const cfg = configRef.current;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

      if (baseImg && baseImg.complete && baseImg.naturalWidth > 0) {
        const tinted = getTintedImage('hitcircle', baseImg, color);
        ctx.drawImage(tinted, cx - radius, cy - radius, radius * 2, radius * 2);
      } else {
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.88, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }

      drawComboNumber(comboNum, cx, cy, radius, alpha);

      if (overlayImg && overlayImg.complete && overlayImg.naturalWidth > 0) {
        ctx.drawImage(overlayImg, cx - radius, cy - radius, radius * 2, radius * 2);
      }

      if (approachScale !== undefined && approachScale >= 0.95) {
        const aAlpha = approachAlpha !== undefined ? approachAlpha : alpha;
        ctx.globalAlpha = Math.max(0, Math.min(1, aAlpha));
        const ar = radius * approachScale;
        if (appImg && appImg.complete && appImg.naturalWidth > 0) {
          const appSource = cfg.useComboApproachColor
            ? getTintedImage('approachcircle', appImg, color)
            : appImg;
          ctx.drawImage(appSource, cx - ar, cy - ar, ar * 2, ar * 2);
        } else {
          ctx.beginPath();
          ctx.arc(cx, cy, ar * 0.88, 0, Math.PI * 2);
          ctx.strokeStyle = cfg.useComboApproachColor ? color : cfg.approachColor;
          ctx.lineWidth = 4;
          ctx.stroke();
        }
      }

      ctx.restore();
    };

    const drawBackdrop = (w: number, h: number) => {
      const st = settingsRef.current;
      const cfg = configRef.current;

      if (st.stageBg === 'checker') {
        ctx.fillStyle = '#141720';
        ctx.fillRect(0, 0, w, h);
        const sq = 18;
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        for (let y = 0; y < h; y += sq) {
          for (let x = ((y / sq) % 2) * sq; x < w; x += sq * 2) {
            ctx.fillRect(x, y, sq, sq);
          }
        }
        return;
      }

      ctx.fillStyle = '#090B10';
      ctx.fillRect(0, 0, w, h);

      if (st.stageBg === 'backdrop' && cfg.backdropKey !== 'solid-dark') {
        const bgImg = imagesRef.current['__backdrop'];
        if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
          const scale = Math.max(w / bgImg.naturalWidth, h / bgImg.naturalHeight);
          const dw = bgImg.naturalWidth * scale;
          const dh = bgImg.naturalHeight * scale;
          ctx.drawImage(bgImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
        }
        // Background dim overlay
        ctx.fillStyle = `rgba(9,11,16,${Math.max(0, Math.min(1, st.dim / 100))})`;
        ctx.fillRect(0, 0, w, h);
      }
    };

    const drawCursorAndTrail = (now: number, x: number, y: number) => {
      const cfg = configRef.current;
      const trail = trailRef.current;
      if (cfg.cursorTrailEnabled && trail.length > 1) {
        const trailImg = imagesRef.current['cursortrail'];
        const maxAge = 90 + cfg.cursorTrailLength * 14;
        for (let i = trail.length - 1; i >= 0; i--) {
          const p = trail[i];
          const age = now - p.t;
          if (age > maxAge) continue;
          const k = 1 - age / maxAge;
          const trSize = 26 * cfg.cursorSize * (0.4 + 0.6 * k);
          ctx.save();
          ctx.globalAlpha = k * 0.72;
          if (trailImg && trailImg.complete && trailImg.naturalWidth > 0) {
            ctx.drawImage(trailImg, p.x - trSize, p.y - trSize, trSize * 2, trSize * 2);
          } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, trSize * 0.45, 0, Math.PI * 2);
            ctx.fillStyle = cfg.cursorTrailColor;
            ctx.fill();
          }
          ctx.restore();
        }
      }

      const cursorImg = imagesRef.current['cursor'];
      const ptr = pointerRef.current;
      const pressAge = now - ptr.pressAt;
      const expandBoost =
        cfg.cursorExpand && (ptr.pressed || pressAge < 120)
          ? 1 + 0.28 * Math.max(0, ptr.pressed ? 1 : 1 - pressAge / 120)
          : 1;
      const cRadius = 26 * cfg.cursorSize * expandBoost;

      ctx.save();
      ctx.translate(x, y);
      if (cfg.cursorRotate) {
        ctx.rotate((now * 0.0014) % (Math.PI * 2));
      }
      if (cursorImg && cursorImg.complete && cursorImg.naturalWidth > 0) {
        ctx.drawImage(cursorImg, -cRadius, -cRadius, cRadius * 2, cRadius * 2);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, cRadius * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = cfg.cursorColor;
        ctx.fill();
      }
      ctx.restore();
    };

    const drawElementSheet = (w: number, h: number, now: number) => {
      const cfg = configRef.current;
      const padX = Math.max(28, w * 0.055);
      const cols = 4;
      const cellW = (w - padX * 2) / cols;
      const row1Y = h * 0.3;
      const row2Y = h * 0.7;
      const circleR = Math.min(62, cellW * 0.33);

      // Subtle section labels
      ctx.save();
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(241,243,247,0.58)';
      ctx.textAlign = 'center';

      // Row 1: 4 combo hitcircle compositions
      for (let i = 0; i < 4; i++) {
        const cx = padX + cellW * (i + 0.5);
        const color = cfg.comboColors[i % Math.max(1, cfg.comboColors.length)] || '#E11D64';
        const pulse = 1 + ((Math.sin(now * 0.003 + i * 0.9) + 1) * 0.5) * 0.85;
        drawHitCircle(cx, row1Y, circleR, color, i + 1, 1, pulse, 0.82);
        ctx.fillText(`Combo ${i + 1} · ${color.toUpperCase()}`, cx, row1Y + circleR + 28);
      }

      // Subtle horizontal divider
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, h * 0.51);
      ctx.lineTo(w - padX, h * 0.51);
      ctx.stroke();

      // Row 2: Cursor, Slider Elements, Judgments, Ranking
      // Col 1: Cursor
      const c1 = padX + cellW * 0.5;
      const curImg = imagesRef.current['cursor'];
      const trImg = imagesRef.current['cursortrail'];
      if (trImg && trImg.complete && trImg.naturalWidth > 0 && cfg.cursorTrailEnabled) {
        ctx.save();
        ctx.globalAlpha = 0.65;
        ctx.drawImage(trImg, c1 - 46, row2Y - 18, 40, 40);
        ctx.globalAlpha = 0.85;
        ctx.drawImage(trImg, c1 - 30, row2Y - 22, 46, 46);
        ctx.restore();
      }
      if (curImg && curImg.complete && curImg.naturalWidth > 0) {
        const cr = 36 * cfg.cursorSize;
        ctx.save();
        ctx.translate(c1 + 8, row2Y);
        if (cfg.cursorRotate) ctx.rotate((now * 0.0014) % (Math.PI * 2));
        ctx.drawImage(curImg, -cr, -cr, cr * 2, cr * 2);
        ctx.restore();
      }
      ctx.fillText('cursor@2x + trail', c1, row2Y + 62);

      // Col 2: Slider Ball + Follow Circle + Reverse Arrow
      const c2 = padX + cellW * 1.5;
      const sfImg = imagesRef.current['sliderfollowcircle'];
      const sbImg = imagesRef.current['sliderb0'];
      const raImg = imagesRef.current['reversearrow'];
      if (sfImg && sfImg.complete && sfImg.naturalWidth > 0) {
        ctx.drawImage(sfImg, c2 - 58, row2Y - 58, 116, 116);
      }
      if (sbImg && sbImg.complete && sbImg.naturalWidth > 0) {
        const tintedSb = getTintedImage('sliderb0', sbImg, cfg.sliderBallColor);
        ctx.drawImage(tintedSb, c2 - 30, row2Y - 30, 60, 60);
      }
      if (raImg && raImg.complete && raImg.naturalWidth > 0) {
        ctx.drawImage(raImg, c2 + 24, row2Y - 18, 36, 36);
      }
      ctx.fillText('sliderfollow + ball', c2, row2Y + 62);

      // Col 3: Judgments
      const c3 = padX + cellW * 2.5;
      const jKeys = [
        { k: 'hit300', lbl: '300', ox: -42, oy: -22 },
        { k: 'hit100', lbl: '100', ox: 38, oy: -22 },
        { k: 'hit50', lbl: '50', ox: -42, oy: 18 },
        { k: 'hit0', lbl: '0', ox: 38, oy: 18 },
      ];
      for (const j of jKeys) {
        const jim = imagesRef.current[j.k];
        if (jim && jim.complete && jim.naturalWidth > 0) {
          const isBlank = assetsRef.current[j.k]?.source === 'blank';
          if (isBlank) {
            ctx.fillStyle = 'rgba(241,243,247,0.32)';
            ctx.fillText(`${j.lbl} (blank)`, c3 + j.ox, row2Y + j.oy + 4);
          } else {
            ctx.drawImage(jim, c3 + j.ox - 34, row2Y + j.oy - 17, 68, 34);
          }
        }
      }
      ctx.fillStyle = 'rgba(241,243,247,0.58)';
      ctx.fillText('hit300 / 100 / 50 / 0', c3, row2Y + 62);

      // Col 4: Ranking badges
      const c4 = padX + cellW * 3.5;
      const grades = ['ranking-ss', 'ranking-s', 'ranking-a', 'ranking-b'];
      grades.forEach((gk, idx) => {
        const gImg = imagesRef.current[gk];
        const gx = c4 + (idx % 2 === 0 ? -24 : 24);
        const gy = row2Y + (idx < 2 ? -22 : 24);
        if (gImg && gImg.complete && gImg.naturalWidth > 0) {
          ctx.drawImage(gImg, gx - 21, gy - 21, 42, 42);
        }
      });
      ctx.fillText('ranking SS / S / A / B', c4, row2Y + 62);
      ctx.restore();
    };

    let currentObjectsScreen: Array<{
      obj: DemoObject;
      hitTimeMs: number;
      sx: number;
      sy: number;
      key: string;
    }> = [];
    let currentBeatMs = 0;

    attemptInteractiveHit.current = () => {
      const st = settingsRef.current;
      if (st.mode !== 'play') return;
      const ptr = pointerRef.current;
      const cfg = configRef.current;
      const radius = Math.max(24, (54.4 - 4.48 * st.cs) * (Math.min(size.w * 0.78, size.h * 0.92) / 384));

      // Find closest unhit object within timing window
      let best: (typeof currentObjectsScreen)[number] | null = null;
      let bestAbs = 240;

      for (const item of currentObjectsScreen) {
        if (hitStateRef.current.triggered.has(item.key)) continue;
        const delta = Math.abs(currentBeatMs - item.hitTimeMs);
        const dist = Math.hypot(ptr.x - item.sx, ptr.y - item.sy);
        if (dist <= radius * 1.3 && delta < bestAbs) {
          bestAbs = delta;
          best = item;
        }
      }

      if (best) {
        hitStateRef.current.triggered.add(best.key);
        const judgment: '300' | '100' | '50' = bestAbs <= 75 ? '300' : bestAbs <= 145 ? '100' : '50';
        const pts = judgment === '300' ? 300 : judgment === '100' ? 100 : 50;
        hitStateRef.current.combo += 1;
        hitStateRef.current.score += pts * hitStateRef.current.combo;
        hitStateRef.current.judgedCount += 1;
        hitStateRef.current.weightedSum += pts / 300;
        const color = cfg.comboColors[best.obj.comboIndex % Math.max(1, cfg.comboColors.length)] || '#E11D64';
        burstsRef.current.push({ x: best.sx, y: best.sy, born: performance.now(), color, judgment });

        if (st.soundEnabled) {
          const soundKey = best.obj.comboNumber === 1 ? 'normal-hitfinish' : best.obj.id % 3 === 0 ? 'normal-hitclap' : 'normal-hitnormal';
          const snd = assetsRef.current[soundKey]?.dataUrl || assetsRef.current['normal-hitnormal']?.dataUrl;
          if (snd) playHitsoundDataUrl(snd, 0.34);
        }
        setHud({
          combo: hitStateRef.current.combo,
          score: hitStateRef.current.score,
          acc: Math.round((hitStateRef.current.weightedSum / hitStateRef.current.judgedCount) * 1000) / 10,
        });
      }
    };

    const renderFrame = (now: number) => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = size.w;
      const h = size.h;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const cfg = configRef.current;
      const st = settingsRef.current;

      drawBackdrop(w, h);

      if (st.mode === 'sheet') {
        drawElementSheet(w, h, now);
        if (pointerRef.current.inside) {
          drawCursorAndTrail(now, pointerRef.current.x, pointerRef.current.y);
        }
        ctx.restore();
        raf = requestAnimationFrame(renderFrame);
        return;
      }

      // 4:3 playfield centered inside canvas
      const pfH = h * 0.86;
      const pfW = Math.min(w * 0.92, pfH * (4 / 3));
      const pfX = (w - pfW) / 2;
      const pfY = (h - pfH) / 2;
      const scale = pfH / 384;
      const radius = Math.max(22, (54.4 - 4.48 * st.cs) * scale * 1.12);

      const beatMs = 60000 / Math.max(60, st.bpm);
      const loopMs = LOOP_BEATS * beatMs;
      const elapsed = now - startTime;
      const loopIndex = Math.floor(elapsed / loopMs);
      const tMs = elapsed % loopMs;
      currentBeatMs = tMs;

      if (hitStateRef.current.loopIndex !== loopIndex) {
        hitStateRef.current.loopIndex = loopIndex;
        hitStateRef.current.triggered.clear();
      }

      const approachMs = getApproachMs(st.ar);
      const toScreen = (nx: number, ny: number) => ({
        x: pfX + nx * pfW,
        y: pfY + ny * pfH,
      });

      // Compute follow points between objects of same combo
      if (cfg.followPointsEnabled) {
        const fpImg = imagesRef.current['followpoint'];
        for (let i = 0; i < DEMO_PATTERN.length - 1; i++) {
          const a = DEMO_PATTERN[i];
          const b = DEMO_PATTERN[i + 1];
          if (a.comboIndex !== b.comboIndex) continue;
          const bHit = b.beatOffset * beatMs;
          const aEnd = (a.beatOffset + a.durationBeats) * beatMs;
          if (tMs < aEnd - approachMs * 0.65 || tMs > bHit + 80) continue;

          const startPt = toScreen(a.endX ?? a.x, a.endY ?? a.y);
          const endPt = toScreen(b.x, b.y);
          const dist = Math.hypot(endPt.x - startPt.x, endPt.y - startPt.y);
          const count = Math.floor((dist - radius * 2.1) / 30);
          if (count <= 0) continue;
          const fade = Math.max(0, Math.min(1, 1 - Math.abs(tMs - (aEnd + bHit) * 0.5) / (approachMs * 0.9)));
          for (let j = 1; j <= count; j++) {
            const frac = (j * 30 + radius) / dist;
            if (frac >= 0.85) break;
            const px = startPt.x + (endPt.x - startPt.x) * frac;
            const py = startPt.y + (endPt.y - startPt.y) * frac;
            ctx.save();
            ctx.globalAlpha = fade * 0.6;
            if (fpImg && fpImg.complete && fpImg.naturalWidth > 0) {
              ctx.drawImage(fpImg, px - 6, py - 6, 12, 12);
            } else {
              ctx.beginPath();
              ctx.arc(px, py, 3, 0, Math.PI * 2);
              ctx.fillStyle = '#FFFFFF';
              ctx.fill();
            }
            ctx.restore();
          }
        }
      }

      // Draw active objects back-to-front so earliest circle renders on top
      currentObjectsScreen = [];
      let autoCursorTarget: { x: number; y: number } | null = null;

      // Determine auto cursor position smoothly between notes
      if (st.mode === 'auto') {
        const waypoints: Array<{ time: number; x: number; y: number }> = [];
        for (const obj of DEMO_PATTERN) {
          const hitT = obj.beatOffset * beatMs;
          const p = toScreen(obj.x, obj.y);
          waypoints.push({ time: hitT, x: p.x, y: p.y });
          if (obj.kind === 'slider' && obj.endX !== undefined && obj.endY !== undefined) {
            const dur = obj.durationBeats * beatMs;
            const reps = obj.repeats || 1;
            const ctrl = toScreen(obj.ctrlX ?? (obj.x + obj.endX) / 2, obj.ctrlY ?? (obj.y + obj.endY) / 2);
            const end = toScreen(obj.endX, obj.endY);
            const steps = 12 * reps;
            for (let s = 1; s <= steps; s++) {
              const frac = s / steps;
              const cycle = frac * reps;
              const leg = Math.floor(cycle);
              const u = leg % 2 === 0 ? cycle - leg : 1 - (cycle - leg);
              const pt = getQuadPoint(Math.min(1, Math.max(0, u)), p.x, p.y, ctrl.x, ctrl.y, end.x, end.y);
              waypoints.push({ time: hitT + frac * dur, x: pt.x, y: pt.y });
            }
          }
        }

        const first = waypoints[0];
        const last = waypoints[waypoints.length - 1];
        if (tMs <= first.time) {
          autoCursorTarget = { x: first.x, y: first.y };
        } else if (tMs >= last.time) {
          autoCursorTarget = { x: last.x, y: last.y };
        } else {
          for (let i = 0; i < waypoints.length - 1; i++) {
            const w0 = waypoints[i];
            const w1 = waypoints[i + 1];
            if (tMs >= w0.time && tMs <= w1.time) {
              const f = (tMs - w0.time) / Math.max(1, w1.time - w0.time);
              const eased = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
              autoCursorTarget = {
                x: w0.x + (w1.x - w0.x) * eased,
                y: w0.y + (w1.y - w0.y) * eased,
              };
              break;
            }
          }
        }
      }

      for (let i = DEMO_PATTERN.length - 1; i >= 0; i--) {
        const obj = DEMO_PATTERN[i];
        const hitTime = obj.beatOffset * beatMs;
        const endTime = hitTime + obj.durationBeats * beatMs;
        const spawnTime = hitTime - approachMs;
        const key = `${loopIndex}-${obj.id}`;
        const p = toScreen(obj.x, obj.y);
        currentObjectsScreen.push({ obj, hitTimeMs: hitTime, sx: p.x, sy: p.y, key });

        const comboColor = cfg.comboColors[obj.comboIndex % Math.max(1, cfg.comboColors.length)] || '#E11D64';

        // Trigger auto hit or interactive miss
        if (st.mode === 'auto' && tMs >= hitTime && !hitStateRef.current.triggered.has(key)) {
          hitStateRef.current.triggered.add(key);
          hitStateRef.current.combo += 1;
          hitStateRef.current.score += 300 * hitStateRef.current.combo;
          hitStateRef.current.judgedCount += 1;
          hitStateRef.current.weightedSum += 1;
          burstsRef.current.push({ x: p.x, y: p.y, born: now, color: comboColor, judgment: '300' });
          pointerRef.current.pressAt = now;
          if (st.soundEnabled) {
            const sk = obj.comboNumber === 1 ? 'normal-hitfinish' : obj.id % 3 === 0 ? 'normal-hitclap' : 'normal-hitnormal';
            const snd = assetsRef.current[sk]?.dataUrl || assetsRef.current['normal-hitnormal']?.dataUrl;
            if (snd) playHitsoundDataUrl(snd, 0.25);
          }
          setHud({
            combo: hitStateRef.current.combo,
            score: hitStateRef.current.score,
            acc: Math.round((hitStateRef.current.weightedSum / hitStateRef.current.judgedCount) * 1000) / 10,
          });
        } else if (st.mode === 'play' && tMs > hitTime + 210 && !hitStateRef.current.triggered.has(key)) {
          hitStateRef.current.triggered.add(key);
          hitStateRef.current.combo = 0;
          hitStateRef.current.judgedCount += 1;
          burstsRef.current.push({ x: p.x, y: p.y, born: now, color: '#F43F5E', judgment: 'miss' });
          setHud({
            combo: 0,
            score: hitStateRef.current.score,
            acc: Math.round((hitStateRef.current.weightedSum / hitStateRef.current.judgedCount) * 1000) / 10,
          });
        }

        if (tMs < spawnTime || tMs > endTime + 260) continue;
        const isHit = hitStateRef.current.triggered.has(key);
        if (obj.kind === 'circle' && isHit) continue;

        const progress = (tMs - spawnTime) / approachMs; // 0..1 at hitTime
        let alpha = Math.min(1, progress / 0.45);
        if (st.hidden) {
          // Hidden fade out after 40% of approach time
          if (progress > 0.4) {
            alpha *= Math.max(0, 1 - (progress - 0.4) / 0.32);
          }
        }
        const approachScale = st.hidden ? undefined : Math.max(1, 1 + (1 - Math.min(1, progress)) * 2.15);

        if (obj.kind === 'slider' && obj.endX !== undefined && obj.endY !== undefined) {
          const ctrl = toScreen(obj.ctrlX ?? (obj.x + obj.endX) / 2, obj.ctrlY ?? (obj.y + obj.endY) / 2);
          const end = toScreen(obj.endX, obj.endY);
          const slideAlpha = tMs > endTime ? Math.max(0, 1 - (tMs - endTime) / 220) : Math.min(1, progress / 0.42);

          // Draw slider border + track
          ctx.save();
          ctx.globalAlpha = slideAlpha * 0.9;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.quadraticCurveTo(ctrl.x, ctrl.y, end.x, end.y);
          ctx.strokeStyle = cfg.sliderBorderColor;
          ctx.lineWidth = radius * 1.88;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.quadraticCurveTo(ctrl.x, ctrl.y, end.x, end.y);
          ctx.strokeStyle = cfg.sliderTrackColor;
          ctx.lineWidth = radius * 1.66;
          ctx.stroke();
          ctx.restore();

          // Optional slider end circle (matches skin export toggle)
          if (cfg.showSliderEndCircle) {
            const endImg = imagesRef.current['sliderendcircle'];
            const endOverlayImg = imagesRef.current['sliderendcircleoverlay'];
            ctx.save();
            ctx.globalAlpha = slideAlpha * 0.92;
            if (endImg && endImg.complete && endImg.naturalWidth > 1) {
              const tintedEnd = getTintedImage('sliderendcircle', endImg, comboColor);
              ctx.drawImage(tintedEnd, end.x - radius, end.y - radius, radius * 2, radius * 2);
            }
            if (endOverlayImg && endOverlayImg.complete && endOverlayImg.naturalWidth > 1) {
              ctx.drawImage(endOverlayImg, end.x - radius, end.y - radius, radius * 2, radius * 2);
            }
            ctx.restore();
          }

          // Reverse arrow if repeat > 1
          if ((obj.repeats || 1) > 1 && tMs < hitTime + (endTime - hitTime) * 0.52) {
            const raImg = imagesRef.current['reversearrow'];
            if (raImg && raImg.complete && raImg.naturalWidth > 0) {
              const tip = getQuadPoint(0.99, p.x, p.y, ctrl.x, ctrl.y, end.x, end.y);
              ctx.save();
              ctx.globalAlpha = slideAlpha;
              ctx.translate(end.x, end.y);
              ctx.rotate(tip.angle + Math.PI);
              const pulse = 1 + Math.sin(now * 0.015) * 0.08;
              const rs = radius * 0.9 * pulse;
              ctx.drawImage(raImg, -rs, -rs, rs * 2, rs * 2);
              ctx.restore();
            }
          }

          // Head circle before hitTime
          if (tMs <= hitTime) {
            drawHitCircle(p.x, p.y, radius, comboColor, obj.comboNumber, alpha, approachScale, Math.min(1, progress / 0.35));
          }

          // Active sliderball + follow circle
          if (tMs > hitTime && tMs <= endTime) {
            const dur = endTime - hitTime;
            const reps = obj.repeats || 1;
            const frac = (tMs - hitTime) / dur;
            const cycle = frac * reps;
            const leg = Math.floor(cycle);
            const u = leg % 2 === 0 ? cycle - leg : 1 - (cycle - leg);
            const pt = getQuadPoint(Math.min(1, Math.max(0, u)), p.x, p.y, ctrl.x, ctrl.y, end.x, end.y);

            const sfImg = imagesRef.current['sliderfollowcircle'];
            if (sfImg && sfImg.complete && sfImg.naturalWidth > 0) {
              const followR = radius * 1.92;
              ctx.drawImage(sfImg, pt.x - followR, pt.y - followR, followR * 2, followR * 2);
            }
            const sbImg = imagesRef.current['sliderb0'];
            if (sbImg && sbImg.complete && sbImg.naturalWidth > 0) {
              const tintedSb = getTintedImage('sliderb0', sbImg, cfg.sliderBallColor);
              ctx.drawImage(tintedSb, pt.x - radius, pt.y - radius, radius * 2, radius * 2);
            }
          }
        } else {
          drawHitCircle(p.x, p.y, radius, comboColor, obj.comboNumber, alpha, approachScale, Math.min(1, progress / 0.35));
        }
      }

      // Draw hit bursts & judgments
      const remainingBursts: BurstEffect[] = [];
      for (const b of burstsRef.current) {
        const age = now - b.born;
        if (age > 420) continue;
        remainingBursts.push(b);
        const f = age / 420;

        if (b.judgment !== 'miss') {
          ctx.save();
          ctx.globalAlpha = (1 - f) * 0.65;
          ctx.beginPath();
          ctx.arc(b.x, b.y, radius * (0.95 + f * 0.55), 0, Math.PI * 2);
          ctx.strokeStyle = b.color;
          ctx.lineWidth = Math.max(1, 5 * (1 - f));
          ctx.stroke();
          ctx.restore();
        }

        const jKey = b.judgment === 'miss' ? 'hit0' : `hit${b.judgment}`;
        const jImg = imagesRef.current[jKey];
        if (jImg && jImg.complete && jImg.naturalWidth > 0 && assetsRef.current[jKey]?.source !== 'blank') {
          const jScale = b.judgment === 'miss' ? 0.95 : 0.72 + Math.sin(Math.min(1, f * 3) * (Math.PI / 2)) * 0.16;
          const jw = 96 * jScale;
          const jh = 48 * jScale;
          ctx.save();
          ctx.globalAlpha = 1 - Math.pow(f, 1.8);
          ctx.drawImage(jImg, b.x - jw / 2, b.y - jh / 2 - (b.judgment === 'miss' ? 0 : f * 8), jw, jh);
          ctx.restore();
        }
      }
      burstsRef.current = remainingBursts;

      // Update cursor & trail
      const activeCursor =
        st.mode === 'auto' && autoCursorTarget
          ? autoCursorTarget
          : pointerRef.current;

      const trail = trailRef.current;
      const lastPt = trail[trail.length - 1];
      if (!lastPt || Math.hypot(activeCursor.x - lastPt.x, activeCursor.y - lastPt.y) > 2 || now - lastPt.t > 24) {
        trail.push({ x: activeCursor.x, y: activeCursor.y, t: now });
        if (trail.length > 48) trail.shift();
      }
      drawCursorAndTrail(now, activeCursor.x, activeCursor.y);

      ctx.restore();
      raf = requestAnimationFrame(renderFrame);
    };

    raf = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(raf);
  }, [size]);

  // Z / X keyboard taps for interactive mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (settings.mode !== 'play') return;
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'z' || e.key === 'Z' || e.key === 'x' || e.key === 'X') {
        pointerRef.current.pressed = true;
        pointerRef.current.pressAt = performance.now();
        attemptInteractiveHit.current();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'z' || e.key === 'Z' || e.key === 'x' || e.key === 'X') {
        pointerRef.current.pressed = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [settings.mode]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current.x = e.clientX - rect.left;
    pointerRef.current.y = e.clientY - rect.top;
    pointerRef.current.inside = true;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current.x = e.clientX - rect.left;
    pointerRef.current.y = e.clientY - rect.top;
    pointerRef.current.pressed = true;
    pointerRef.current.pressAt = performance.now();
    if (settings.mode === 'play') {
      attemptInteractiveHit.current();
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#13161E] border border-white/[0.08] rounded-xl overflow-hidden">
      {/* Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-white/[0.07] bg-[#151821]">
        <div className="flex items-center gap-1 p-0.5 bg-[#0E1015] border border-white/[0.07] rounded-lg">
          {([
            { id: 'auto', label: 'Auto Play' },
            { id: 'play', label: 'Interactive' },
            { id: 'sheet', label: 'Element Sheet' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                onChangeSettings({ mode: tab.id });
                if (tab.id !== 'sheet') resetPlay();
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                settings.mode === tab.id
                  ? 'bg-[#E11D64] text-white'
                  : 'text-[#9AA3B5] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-0.5 bg-[#0E1015] border border-white/[0.07] rounded-lg">
            {([
              { id: 'backdrop', label: 'Art' },
              { id: 'dark', label: 'Dark' },
              { id: 'checker', label: 'Alpha' },
            ] as const).map((bg) => (
              <button
                key={bg.id}
                type="button"
                onClick={() => onChangeSettings({ stageBg: bg.id })}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.stageBg === bg.id
                    ? 'bg-white/[0.12] text-white'
                    : 'text-[#8F98AA] hover:text-white'
                }`}
              >
                {bg.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onChangeSettings({ hidden: !settings.hidden })}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              settings.hidden
                ? 'border-[#E11D64] bg-[#E11D64]/15 text-[#FDA4AF]'
                : 'border-white/[0.08] text-[#9AA3B5] hover:text-white'
            }`}
            title="Toggle Hidden mod fade preview"
          >
            HD
          </button>

          <button
            type="button"
            onClick={() => onChangeSettings({ soundEnabled: !settings.soundEnabled })}
            className="p-1.5 rounded-lg border border-white/[0.08] text-[#9AA3B5] hover:text-white transition-colors cursor-pointer"
            title={settings.soundEnabled ? 'Mute hitsounds' : 'Enable hitsounds'}
            aria-label={settings.soundEnabled ? 'Mute hitsounds' : 'Enable hitsounds'}
          >
            {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={resetPlay}
            className="p-1.5 rounded-lg border border-white/[0.08] text-[#9AA3B5] hover:text-white transition-colors cursor-pointer"
            title="Reset combo and score"
            aria-label="Reset combo and score"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Live Canvas Stage */}
      <div ref={containerRef} className="relative flex-1 min-h-[380px] select-none overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerDown}
          onPointerUp={() => (pointerRef.current.pressed = false)}
          onPointerLeave={() => {
            pointerRef.current.inside = false;
            pointerRef.current.pressed = false;
          }}
          style={{ width: size.w, height: size.h }}
          className={`block w-full h-full ${settings.mode === 'play' ? 'cursor-none' : 'cursor-crosshair'}`}
        />

        {/* Minimal in-canvas osu! HUD */}
        {settings.mode !== 'sheet' && (
          <>
            <div className="pointer-events-none absolute top-3.5 right-4 text-right font-mono tabular-nums">
              <div className="text-xl font-semibold tracking-tight text-white/90 leading-none">
                {String(hud.score).padStart(7, '0')}
              </div>
              <div className="text-xs text-white/65 mt-1">{hud.acc.toFixed(1)}%</div>
            </div>
            <div className="pointer-events-none absolute bottom-3.5 left-4 font-mono tabular-nums">
              <div className="text-3xl font-semibold text-white/90 leading-none">
                {hud.combo}x
              </div>
              <div className="text-[11px] text-white/55 mt-1">
                {settings.mode === 'play' ? 'Click or press Z / X to tap circles' : `${config.name} · AR ${settings.ar.toFixed(1)} · CS ${settings.cs.toFixed(1)}`}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Bottom Gameplay Tuning Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-3 px-4 py-3 border-t border-white/[0.07] bg-[#151821]">
        <label className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#9AA3B5]">Approach Rate</span>
            <span className="font-mono tabular-nums text-white">{settings.ar.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min={5}
            max={10.5}
            step={0.1}
            value={settings.ar}
            onChange={(e) => onChangeSettings({ ar: parseFloat(e.target.value) })}
            className="studio-slider w-full"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#9AA3B5]">Circle Size</span>
            <span className="font-mono tabular-nums text-white">{settings.cs.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min={2}
            max={6.5}
            step={0.1}
            value={settings.cs}
            onChange={(e) => onChangeSettings({ cs: parseFloat(e.target.value) })}
            className="studio-slider w-full"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#9AA3B5]">Tempo (BPM)</span>
            <span className="font-mono tabular-nums text-white">{settings.bpm}</span>
          </div>
          <input
            type="range"
            min={100}
            max={240}
            step={5}
            value={settings.bpm}
            onChange={(e) => onChangeSettings({ bpm: parseInt(e.target.value, 10) })}
            className="studio-slider w-full"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#9AA3B5]">Background Dim</span>
            <span className="font-mono tabular-nums text-white">{settings.dim}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={95}
            step={5}
            value={settings.dim}
            onChange={(e) => onChangeSettings({ dim: parseInt(e.target.value, 10) })}
            className="studio-slider w-full"
          />
        </label>
      </div>
    </div>
  );
};
