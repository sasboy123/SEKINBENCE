import React, { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Play, Square, Shuffle, Download, Volume2, VolumeX, RotateCcw, Copy } from 'lucide-react';
import type { AssetSlot, CustomHitsoundParams, HitsoundPreset, SkinConfig } from '../types/skin';
import {
  ALL_HITSOUND_KEYS,
  CUSTOM_HITSOUND_TEMPLATES,
  HITSOUND_GROUPS,
  MUTED_EXTRA_HITSOUND_KEYS,
  getDefaultParamsForSlot,
  playHitsoundDataUrl,
  synthesizeSamplesForSlot,
  synthesizeSingleHitsound,
} from '../lib/hitsounds';
import { downloadSingleAsset } from '../lib/oskExport';

interface HitsoundGeneratorViewProps {
  config: SkinConfig;
  assets: Record<string, AssetSlot>;
  onUpdateConfig: (patch: Partial<SkinConfig>) => void;
  onNotify: (msg: string) => void;
}

const TEMPLATE_LIST: Array<{ id: Exclude<HitsoundPreset, 'custom'>; label: string }> = [
  { id: 'clean-silent', label: 'Clean Minimal' },
  { id: 'seoul-soft', label: 'Seoul Soft' },
  { id: 'bubble-pop', label: 'Bubble Pop' },
  { id: 'feather-click', label: 'Feather Click' },
  { id: 'soft-pop', label: 'Soft Pop' },
  { id: 'crisp-click', label: 'Crisp Click' },
  { id: 'warm-wood', label: 'Warm Wood' },
  { id: 'mechanical', label: 'Mechanical' },
  { id: 'synth-tick', label: 'Synth Tick' },
];

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}) => (
  <label className="block space-y-1.5">
    <div className="flex items-center justify-between text-xs">
      <span className="text-[#9AA3B5]">{label}</span>
      <span className="font-mono tabular-nums text-white">{display}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="studio-slider w-full"
    />
  </label>
);

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const comma = dataUrl.indexOf(',');
  const base64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export const HitsoundGeneratorView: React.FC<HitsoundGeneratorViewProps> = ({
  config,
  assets,
  onUpdateConfig,
  onNotify,
}) => {
  const [selectedGroupId, setSelectedGroupId] = useState<'normal' | 'soft' | 'drum' | 'spinner' | 'nightcore'>('normal');
  const [selectedKey, setSelectedKey] = useState<string>('normal-hitnormal');
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [patternPlaying, setPatternPlaying] = useState(false);
  const [patternBpm, setPatternBpm] = useState(180);
  const [patternStep, setPatternStep] = useState(-1);
  const [zipping, setZipping] = useState(false);
  const patternTimerRef = useRef<number | null>(null);

  const silenceExtras = Boolean(
    config.muteExtraHitsounds || config.hitsoundPreset === 'clean-silent'
  );

  const isSlotMuted = (key: string): boolean => {
    const customMuted = config.customHitsoundMuted;
    if (customMuted && key in customMuted) {
      return Boolean(customMuted[key]);
    }
    return silenceExtras && MUTED_EXTRA_HITSOUND_KEYS.has(key);
  };

  const selectedMuted = isSlotMuted(selectedKey);
  const hasSlotOverride = Boolean(config.customHitsoundOverrides?.[selectedKey]);
  const activeParams: CustomHitsoundParams = useMemo(
    () =>
      config.customHitsoundOverrides?.[selectedKey] ||
      getDefaultParamsForSlot(selectedKey, config.hitsoundPreset, config.customHitsound),
    [selectedKey, config.hitsoundPreset, config.customHitsound, config.customHitsoundOverrides]
  );

  const activeGroup = useMemo(
    () => HITSOUND_GROUPS.find((g) => g.id === selectedGroupId) || HITSOUND_GROUPS[0],
    [selectedGroupId]
  );

  const canApplyToAllSets = /^(normal|soft|drum)-/.test(selectedKey);

  // Instant waveform samples for whichever of the 27 slots is selected
  const previewSamples = useMemo(
    () =>
      synthesizeSamplesForSlot(
        selectedKey,
        config.hitsoundPreset,
        config.customHitsound,
        config.customHitsoundOverrides,
        selectedMuted
      ),
    [
      selectedKey,
      config.hitsoundPreset,
      config.customHitsound,
      config.customHitsoundOverrides,
      selectedMuted,
    ]
  );

  // Draw crisp oscilloscope waveform
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || 640;
    const h = canvas.clientHeight || 156;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0E1015';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    for (let q = 1; q < 4; q++) {
      const qx = (w / 4) * q;
      ctx.moveTo(qx, 0);
      ctx.lineTo(qx, h);
    }
    ctx.stroke();

    const n = previewSamples.length;
    if (selectedMuted || n <= 2) {
      ctx.strokeStyle = 'rgba(148,163,184,0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(148,163,184,0.75)';
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Silent WAV (move any slider or unmute to sculpt)', w / 2, h / 2 - 12);
      return;
    }

    ctx.beginPath();
    const mid = h / 2;
    const amp = h * 0.42;
    const step = Math.max(1, Math.floor(n / w));
    for (let x = 0; x < w; x++) {
      const idx = Math.min(n - 1, Math.floor((x / w) * n));
      let peak = 0;
      for (let k = 0; k < step && idx + k < n; k++) {
        const v = previewSamples[idx + k];
        if (Math.abs(v) > Math.abs(peak)) peak = v;
      }
      const y = mid - peak * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#E11D64';
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [previewSamples, selectedMuted]);

  const updateSlotParam = (patch: Partial<CustomHitsoundParams>) => {
    const nextParams: CustomHitsoundParams = { ...activeParams, ...patch };
    const nextOverrides = {
      ...(config.customHitsoundOverrides || {}),
      [selectedKey]: nextParams,
    };
    const nextMuted = { ...(config.customHitsoundMuted || {}) };
    // Automatically unmute this sample when the user starts sculpting it so changes are audible immediately
    if (isSlotMuted(selectedKey)) {
      nextMuted[selectedKey] = false;
    }
    onUpdateConfig({
      customHitsoundOverrides: nextOverrides,
      customHitsoundMuted: nextMuted,
      ...(selectedKey === 'normal-hitnormal' ? { customHitsound: nextParams } : {}),
    });
  };

  const toggleSlotMute = (key: string) => {
    const nextVal = !isSlotMuted(key);
    onUpdateConfig({
      customHitsoundMuted: {
        ...(config.customHitsoundMuted || {}),
        [key]: nextVal,
      },
    });
  };

  const resetSlot = (key: string) => {
    const nextOverrides = { ...(config.customHitsoundOverrides || {}) };
    delete nextOverrides[key];
    const nextMuted = { ...(config.customHitsoundMuted || {}) };
    delete nextMuted[key];
    onUpdateConfig({
      customHitsoundOverrides: nextOverrides,
      customHitsoundMuted: nextMuted,
    });
    onNotify(`Reset ${key}.wav to preset default.`);
  };

  const applyToAllThreeSets = () => {
    const match = selectedKey.match(/^(normal|soft|drum)-(.+)$/);
    if (!match) return;
    const suffix = match[2];
    const nextOverrides = { ...(config.customHitsoundOverrides || {}) };
    const nextMuted = { ...(config.customHitsoundMuted || {}) };

    (['normal', 'soft', 'drum'] as const).forEach((set) => {
      const targetKey = `${set}-${suffix}`;
      const pitchMul =
        set === 'soft'
          ? selectedKey.startsWith('normal-')
            ? activeParams.softPitch
            : selectedKey.startsWith('drum-')
              ? activeParams.softPitch / 0.78
              : 1
          : set === 'drum'
            ? selectedKey.startsWith('normal-')
              ? 0.78
              : selectedKey.startsWith('soft-')
                ? 0.78 / Math.max(0.5, activeParams.softPitch)
                : 1
            : selectedKey.startsWith('soft-')
              ? 1 / Math.max(0.5, activeParams.softPitch)
              : selectedKey.startsWith('drum-')
                ? 1 / 0.78
                : 1;
      nextOverrides[targetKey] = {
        ...activeParams,
        baseFreq: Math.max(60, Math.min(2000, Math.round(activeParams.baseFreq * pitchMul))),
        volume: set === 'soft' ? Math.max(0.2, +(activeParams.volume * 0.85).toFixed(2)) : activeParams.volume,
        drumPunch: set === 'drum' ? Math.max(0.55, activeParams.drumPunch) : activeParams.drumPunch,
      };
      nextMuted[targetKey] = false;
    });

    onUpdateConfig({
      customHitsoundOverrides: nextOverrides,
      customHitsoundMuted: nextMuted,
    });
    onNotify(`Applied ${suffix} sound across Normal, Soft, and Drum sets.`);
  };

  const auditionSingle = (key: string) => {
    const muted = isSlotMuted(key);
    if (muted) {
      const url = synthesizeSingleHitsound(
        key,
        config.hitsoundPreset,
        config.customHitsound,
        silenceExtras,
        config.customHitsoundOverrides,
        config.customHitsoundMuted
      );
      playHitsoundDataUrl(url, 0.45);
      return;
    }
    const existing = assets[key];
    if (existing?.dataUrl) {
      playHitsoundDataUrl(existing.dataUrl, 0.48);
      return;
    }
    const url = synthesizeSingleHitsound(
      key,
      config.hitsoundPreset,
      config.customHitsound,
      silenceExtras,
      config.customHitsoundOverrides,
      config.customHitsoundMuted
    );
    playHitsoundDataUrl(url, 0.48);
  };

  const selectAndPlay = (key: string) => {
    setSelectedKey(key);
    auditionSingle(key);
  };

  const loadTemplate = (id: Exclude<HitsoundPreset, 'custom'>) => {
    onUpdateConfig({
      hitsoundPreset: id,
      customHitsound: { ...CUSTOM_HITSOUND_TEMPLATES[id] },
      customHitsoundOverrides: {},
      customHitsoundMuted: {},
      ...(id === 'clean-silent' ? { muteExtraHitsounds: true } : {}),
    });
    const url = synthesizeSingleHitsound(
      selectedKey,
      id,
      CUSTOM_HITSOUND_TEMPLATES[id],
      id === 'clean-silent' ? true : config.muteExtraHitsounds,
      {},
      {}
    );
    playHitsoundDataUrl(url, 0.45);
    onNotify(`Loaded "${TEMPLATE_LIST.find((t) => t.id === id)?.label || id}" across all 27 hitsounds.`);
  };

  const randomizeSelected = () => {
    const rand = (a: number, b: number, dec = 2) =>
      Math.round((a + Math.random() * (b - a)) * Math.pow(10, dec)) / Math.pow(10, dec);
    const isClap = selectedKey.endsWith('hitclap') || selectedKey === 'nightcore-clap';
    const isFinish = selectedKey.endsWith('hitfinish') || selectedKey === 'nightcore-finish';
    const isWhistle = selectedKey.includes('whistle') || selectedKey === 'spinnerbonus';
    const isSlide = selectedKey.endsWith('sliderslide');
    const isHat = selectedKey === 'nightcore-hat';
    const isKick = selectedKey === 'nightcore-kick';

    const next: CustomHitsoundParams = {
      baseFreq: Math.round(
        isWhistle
          ? rand(760, 1580, 0)
          : isFinish || isKick
            ? rand(65, 160, 0)
            : isClap
              ? rand(600, 1280, 0)
              : isHat
                ? rand(900, 1600, 0)
                : rand(160, 720, 0)
      ),
      pitchDrop: Math.round(isSlide ? 0 : isFinish || isKick ? rand(120, 320, 0) : rand(140, 1250, 0)),
      pitchSpeed: Math.round(rand(28, 190, 0)),
      decayMs: Math.round(
        selectedKey.endsWith('slidertick') || isHat
          ? rand(38, 95, 0)
          : isSlide || isFinish
            ? rand(190, 360, 0)
            : rand(55, 220, 0)
      ),
      attackMs: isSlide ? rand(8, 12, 1) : isWhistle ? rand(2, 9, 1) : rand(0.6, 4.5, 1),
      warmth: rand(0.05, 0.72, 2),
      noiseMix: isClap || isHat ? rand(0.55, 0.96, 2) : isSlide ? rand(0.35, 0.75, 2) : rand(0.02, 0.45, 2),
      noiseBright: rand(0.28, 0.94, 2),
      volume: rand(0.6, 0.92, 2),
      softPitch: rand(0.76, 0.92, 2),
      drumPunch: isKick || isFinish ? rand(0.55, 0.95, 2) : rand(0, 0.75, 2),
    };

    const nextOverrides = {
      ...(config.customHitsoundOverrides || {}),
      [selectedKey]: next,
    };
    const nextMuted = {
      ...(config.customHitsoundMuted || {}),
      [selectedKey]: false,
    };
    onUpdateConfig({
      customHitsoundOverrides: nextOverrides,
      customHitsoundMuted: nextMuted,
      ...(selectedKey === 'normal-hitnormal' ? { customHitsound: next } : {}),
    });
    const url = synthesizeSingleHitsound(
      selectedKey,
      config.hitsoundPreset,
      config.customHitsound,
      silenceExtras,
      nextOverrides,
      nextMuted
    );
    playHitsoundDataUrl(url, 0.45);
    onNotify(`Randomized ${selectedKey}.wav.`);
  };

  // Keep latest assets ref for pattern playback
  const assetsRef = useRef(assets);
  assetsRef.current = assets;

  useEffect(() => {
    if (!patternPlaying) {
      if (patternTimerRef.current !== null) {
        window.clearInterval(patternTimerRef.current);
        patternTimerRef.current = null;
      }
      setPatternStep(-1);
      return;
    }

    const sequence = [
      'normal-hitnormal',
      'normal-hitnormal',
      'soft-hitnormal',
      'normal-hitnormal',
      'normal-hitfinish',
      'normal-hitclap',
      'normal-slidertick',
      'normal-hitnormal',
    ];
    let idx = 0;
    const intervalMs = Math.max(60, Math.round(60000 / patternBpm / 2));

    const tick = () => {
      const step = idx % sequence.length;
      setPatternStep(step);
      const k = sequence[step];
      const url = assetsRef.current[k]?.dataUrl;
      if (url) playHitsoundDataUrl(url, 0.36);
      idx++;
    };
    tick();
    patternTimerRef.current = window.setInterval(tick, intervalMs);
    return () => {
      if (patternTimerRef.current !== null) {
        window.clearInterval(patternTimerRef.current);
        patternTimerRef.current = null;
      }
    };
  }, [patternPlaying, patternBpm]);

  const downloadSelectedWav = () => {
    const slot = assets[selectedKey];
    if (slot) {
      downloadSingleAsset(slot);
      onNotify(`Downloaded ${selectedKey}.wav`);
    }
  };

  const downloadAllHitsoundsZip = async () => {
    setZipping(true);
    try {
      const zip = new JSZip();
      for (const key of ALL_HITSOUND_KEYS) {
        const slot = assets[key];
        if (!slot?.dataUrl) continue;
        zip.file(`${key}.wav`, dataUrlToBytes(slot.dataUrl), { compression: 'STORE' });
      }
      const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(config.name || 'SkinBench').replace(/[^\w\-]+/g, '_')}_hitsounds.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      onNotify(`Exported all ${ALL_HITSOUND_KEYS.length} hitsounds as .zip`);
    } finally {
      setZipping(false);
    }
  };

  const isSelectedLong =
    selectedKey.endsWith('sliderslide') ||
    selectedKey.endsWith('hitfinish') ||
    selectedKey === 'nightcore-finish' ||
    selectedKey === 'spinnerspin' ||
    selectedKey.endsWith('sliderwhistle');

  return (
    <div className="p-4 lg:p-6 max-w-6xl mx-auto space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-3 bg-[#151821] border border-white/[0.08] rounded-xl p-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-white">Hitsound Generator</h1>
          <p className="text-xs text-[#9AA3B5] mt-0.5">
            Select any of the 27 osu! hitsounds below to sculpt, mute, audition, or export individually. Changes sync live to your .osk.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={randomizeSelected}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-white/[0.1] bg-[#0E1015] hover:border-white/[0.22] text-white cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Randomize
          </button>
          <button
            type="button"
            onClick={downloadSelectedWav}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-white/[0.1] bg-[#0E1015] hover:border-white/[0.22] text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {selectedKey}.wav
          </button>
          <button
            type="button"
            onClick={downloadAllHitsoundsZip}
            disabled={zipping}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[#E11D64] hover:bg-[#BE1252] disabled:opacity-50 text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {zipping ? 'Packing...' : 'All 27 (.zip)'}
          </button>
        </div>
      </div>

      {/* Main Two-Column Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-4">
        {/* Left: Waveform + Full 27-Slot Selector + Templates */}
        <div className="space-y-4">
          {/* Waveform Preview */}
          <div className="bg-[#151821] border border-white/[0.08] rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs min-w-0">
                {selectedMuted ? (
                  <VolumeX className="w-3.5 h-3.5 text-[#7E8799] shrink-0" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#E11D64] shrink-0" />
                )}
                <span className="font-mono font-semibold text-white truncate">
                  {selectedKey}.wav
                </span>
                <span className="font-mono text-[#7E8799] whitespace-nowrap">
                  {selectedMuted ? 'silent' : `${Math.round(activeParams.decayMs)}ms · 44.1kHz`}
                  {hasSlotOverride ? ' · custom' : ''}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {canApplyToAllSets && (
                  <button
                    type="button"
                    onClick={applyToAllThreeSets}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-white/[0.09] bg-[#0E1015] hover:border-white/[0.2] text-[#D1D6E2] cursor-pointer"
                    title="Copy this sculpted sound to Normal, Soft, and Drum sets"
                  >
                    <Copy className="w-3 h-3" />
                    All 3 sets
                  </button>
                )}
                {hasSlotOverride && (
                  <button
                    type="button"
                    onClick={() => resetSlot(selectedKey)}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-white/[0.09] bg-[#0E1015] hover:border-[#E11D64]/50 text-[#FDA4AF] cursor-pointer"
                    title={`Reset ${selectedKey}.wav`}
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => toggleSlotMute(selectedKey)}
                  className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    selectedMuted
                      ? 'border-[#E11D64]/50 bg-[#E11D64]/15 text-[#FDA4AF]'
                      : 'border-white/[0.09] bg-[#0E1015] text-[#B5BCCB] hover:text-white'
                  }`}
                >
                  {selectedMuted ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                  {selectedMuted ? 'Unmute' : 'Mute'}
                </button>
                <button
                  type="button"
                  onClick={() => auditionSingle(selectedKey)}
                  className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md bg-white/[0.08] hover:bg-white/[0.14] text-white cursor-pointer"
                >
                  <Play className="w-3 h-3 text-[#E11D64]" />
                  Play
                </button>
              </div>
            </div>

            <div className="rounded-lg overflow-hidden border border-white/[0.07]">
              <canvas ref={waveCanvasRef} className="w-full h-40 block" />
            </div>

            {/* Stream / Burst Pattern Tester */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPatternPlaying((v) => !v)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    patternPlaying
                      ? 'border-[#E11D64] bg-[#E11D64]/15 text-white'
                      : 'border-white/[0.1] bg-[#0E1015] text-[#D1D6E2] hover:border-white/[0.22]'
                  }`}
                >
                  {patternPlaying ? (
                    <Square className="w-3 h-3 text-[#E11D64]" />
                  ) : (
                    <Play className="w-3 h-3 text-[#E11D64]" />
                  )}
                  {patternPlaying ? 'Stop Pattern' : 'Test Full Pattern'}
                </button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <span
                      key={i}
                      className={`w-2 h-2 rounded-full transition-colors ${
                        patternStep === i
                          ? 'bg-[#E11D64]'
                          : i % 4 === 0
                            ? 'bg-white/25'
                            : 'bg-white/10'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-[#9AA3B5]">
                <span>BPM</span>
                <input
                  type="range"
                  min={120}
                  max={260}
                  step={5}
                  value={patternBpm}
                  onChange={(e) => setPatternBpm(parseInt(e.target.value, 10))}
                  className="studio-slider w-24"
                />
                <span className="font-mono tabular-nums text-white w-8 text-right">{patternBpm}</span>
              </label>
            </div>
          </div>

          {/* All 27 Hitsound Slots Selector */}
          <div className="bg-[#151821] border border-white/[0.08] rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-0.5 bg-[#0E1015] border border-white/[0.07] rounded-lg overflow-x-auto">
                {HITSOUND_GROUPS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setSelectedGroupId(g.id);
                      if (g.items[0]) setSelectedKey(g.items[0].key);
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedGroupId === g.id
                        ? 'bg-white/[0.12] text-white'
                        : 'text-[#8F98AA] hover:text-white'
                    }`}
                  >
                    {g.id === 'nightcore' ? 'Nightcore' : g.label}
                  </button>
                ))}
              </div>

              <label className="flex items-center gap-2 text-xs text-[#B5BCCB] cursor-pointer">
                <input
                  type="checkbox"
                  checked={silenceExtras}
                  onChange={(e) =>
                    onUpdateConfig(
                      !e.target.checked && config.hitsoundPreset === 'clean-silent'
                        ? { muteExtraHitsounds: false, hitsoundPreset: 'seoul-soft' }
                        : { muteExtraHitsounds: e.target.checked }
                    )
                  }
                  className="accent-[#E11D64] w-3.5 h-3.5"
                />
                Mute 13 extra WAVs
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {activeGroup.items.map((item) => {
                const isSelected = selectedKey === item.key;
                const isMuted = isSlotMuted(item.key);
                const isCustom = Boolean(config.customHitsoundOverrides?.[item.key]);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => selectAndPlay(item.key)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#E11D64] bg-[#E11D64]/14 text-white'
                        : isMuted
                          ? 'border-white/[0.06] bg-[#0E1015]/60 text-[#7E8799] hover:border-white/[0.16]'
                          : 'border-white/[0.08] bg-[#0E1015] hover:border-white/[0.22] text-white'
                    }`}
                  >
                    <span className="truncate font-medium">{item.label}</span>
                    <span
                      className={`font-mono text-[10px] ml-2 shrink-0 ${
                        isSelected
                          ? 'text-[#FDA4AF]'
                          : isCustom
                            ? 'text-[#86EFAC]'
                            : 'text-[#7E8799]'
                      }`}
                    >
                      {isMuted ? 'silent' : isCustom ? 'custom' : 'play'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Starting Templates */}
          <div className="bg-[#151821] border border-white/[0.08] rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#9AA3B5]">Global Base Preset</span>
              <span className="text-[11px] font-mono text-[#7E8799]">
                {Object.keys(config.customHitsoundOverrides || {}).length} custom slot(s)
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {TEMPLATE_LIST.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => loadTemplate(tpl.id)}
                  className={`px-2 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer truncate ${
                    config.hitsoundPreset === tpl.id
                      ? 'border-[#E11D64] bg-[#E11D64]/15 text-white'
                      : 'border-white/[0.07] bg-[#0E1015] text-[#9AA3B5] hover:text-white'
                  }`}
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Synth Parameter Controls for Selected Slot */}
        <div className="bg-[#151821] border border-white/[0.08] rounded-xl p-4 space-y-5">
          <div className="pb-2 border-b border-white/[0.06]">
            <div className="text-xs font-medium text-[#9AA3B5]">Editing Sample</div>
            <div className="text-sm font-mono font-semibold text-white mt-0.5 truncate">
              {selectedKey}.wav
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-medium text-[#9AA3B5]">Pitch &amp; Envelope</div>
            <SliderRow
              label="Base Pitch"
              value={activeParams.baseFreq}
              min={60}
              max={1800}
              step={10}
              display={`${Math.round(activeParams.baseFreq)} Hz`}
              onChange={(v) => updateSlotParam({ baseFreq: v })}
            />
            <SliderRow
              label={selectedKey === 'spinnerspin' ? 'Pitch Rise' : 'Pitch Drop'}
              value={activeParams.pitchDrop}
              min={0}
              max={1800}
              step={10}
              display={`${selectedKey === 'spinnerspin' ? '+' : '+'}${Math.round(activeParams.pitchDrop)} Hz`}
              onChange={(v) => updateSlotParam({ pitchDrop: v })}
            />
            <SliderRow
              label="Drop Speed"
              value={activeParams.pitchSpeed}
              min={20}
              max={240}
              step={2}
              display={`${Math.round(activeParams.pitchSpeed)}`}
              onChange={(v) => updateSlotParam({ pitchSpeed: v })}
            />
            <SliderRow
              label="Decay Length"
              value={activeParams.decayMs}
              min={30}
              max={isSelectedLong ? 450 : 320}
              step={2}
              display={`${Math.round(activeParams.decayMs)} ms`}
              onChange={(v) => updateSlotParam({ decayMs: v })}
            />
            <SliderRow
              label="Attack"
              value={activeParams.attackMs}
              min={0.5}
              max={16}
              step={0.1}
              display={`${activeParams.attackMs.toFixed(1)} ms`}
              onChange={(v) => updateSlotParam({ attackMs: v })}
            />
          </div>

          <div className="space-y-3 pt-3 border-t border-white/[0.06]">
            <div className="text-xs font-medium text-[#9AA3B5]">Texture &amp; Click</div>
            <SliderRow
              label="Harmonic Warmth"
              value={activeParams.warmth}
              min={0}
              max={1}
              step={0.02}
              display={`${Math.round(activeParams.warmth * 100)}%`}
              onChange={(v) => updateSlotParam({ warmth: v })}
            />
            <SliderRow
              label="Noise / Transient"
              value={activeParams.noiseMix}
              min={0}
              max={1}
              step={0.02}
              display={`${Math.round(activeParams.noiseMix * 100)}%`}
              onChange={(v) => updateSlotParam({ noiseMix: v })}
            />
            <SliderRow
              label="Noise Brightness"
              value={activeParams.noiseBright}
              min={0.08}
              max={0.98}
              step={0.02}
              display={`${Math.round(activeParams.noiseBright * 100)}%`}
              onChange={(v) => updateSlotParam({ noiseBright: v })}
            />
          </div>

          <div className="space-y-3 pt-3 border-t border-white/[0.06]">
            <div className="text-xs font-medium text-[#9AA3B5]">Punch &amp; Level</div>
            <SliderRow
              label="Low-End Punch"
              value={activeParams.drumPunch}
              min={0}
              max={1}
              step={0.02}
              display={`${Math.round(activeParams.drumPunch * 100)}%`}
              onChange={(v) => updateSlotParam({ drumPunch: v })}
            />
            <SliderRow
              label="Output Level"
              value={activeParams.volume}
              min={0.2}
              max={1}
              step={0.02}
              display={`${Math.round(activeParams.volume * 100)}%`}
              onChange={(v) => updateSlotParam({ volume: v })}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
