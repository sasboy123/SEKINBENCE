import type { CustomHitsoundParams, HitsoundPreset } from '../types/skin';

const SAMPLE_RATE = 44100;

export const DEFAULT_CUSTOM_HITSOUND: CustomHitsoundParams = {
  baseFreq: 260,
  pitchDrop: 520,
  pitchSpeed: 68,
  decayMs: 110,
  attackMs: 2.2,
  warmth: 0.22,
  noiseMix: 0.14,
  noiseBright: 0.72,
  volume: 0.85,
  softPitch: 0.84,
  drumPunch: 0.65,
};

export const CUSTOM_HITSOUND_TEMPLATES: Record<Exclude<HitsoundPreset, 'custom'>, CustomHitsoundParams> = {
  'clean-silent': { baseFreq: 290, pitchDrop: 460, pitchSpeed: 68, decayMs: 105, attackMs: 2.0, warmth: 0.15, noiseMix: 0.04, noiseBright: 0.7, volume: 0.82, softPitch: 0.84, drumPunch: 0.15 },
  'seoul-soft': { baseFreq: 220, pitchDrop: 340, pitchSpeed: 48, decayMs: 135, attackMs: 4.5, warmth: 0.36, noiseMix: 0.08, noiseBright: 0.55, volume: 0.84, softPitch: 0.82, drumPunch: 0.5 },
  'bubble-pop': { baseFreq: 190, pitchDrop: 680, pitchSpeed: 88, decayMs: 85, attackMs: 1.8, warmth: 0.2, noiseMix: 0.02, noiseBright: 0.6, volume: 0.88, softPitch: 0.86, drumPunch: 0.45 },
  'feather-click': { baseFreq: 980, pitchDrop: 1400, pitchSpeed: 185, decayMs: 48, attackMs: 0.8, warmth: 0.1, noiseMix: 0.28, noiseBright: 0.88, volume: 0.78, softPitch: 0.85, drumPunch: 0.35 },
  'soft-pop': { baseFreq: 240, pitchDrop: 520, pitchSpeed: 55, decayMs: 120, attackMs: 2.0, warmth: 0.16, noiseMix: 0.18, noiseBright: 0.68, volume: 0.85, softPitch: 0.82, drumPunch: 0.7 },
  'crisp-click': { baseFreq: 520, pitchDrop: 1100, pitchSpeed: 90, decayMs: 90, attackMs: 1.2, warmth: 0.12, noiseMix: 0.42, noiseBright: 0.86, volume: 0.82, softPitch: 0.84, drumPunch: 0.55 },
  'warm-wood': { baseFreq: 360, pitchDrop: 240, pitchSpeed: 36, decayMs: 155, attackMs: 2.5, warmth: 0.55, noiseMix: 0.14, noiseBright: 0.48, volume: 0.84, softPitch: 0.82, drumPunch: 0.6 },
  'mechanical': { baseFreq: 420, pitchDrop: 1350, pitchSpeed: 135, decayMs: 78, attackMs: 0.9, warmth: 0.28, noiseMix: 0.36, noiseBright: 0.9, volume: 0.84, softPitch: 0.8, drumPunch: 0.7 },
  'synth-tick': { baseFreq: 680, pitchDrop: 880, pitchSpeed: 72, decayMs: 98, attackMs: 1.2, warmth: 0.44, noiseMix: 0.08, noiseBright: 0.82, volume: 0.8, softPitch: 0.86, drumPunch: 0.4 },
};

export interface HitsoundItemDef {
  key: string;
  label: string;
}

export interface HitsoundGroupDef {
  id: 'normal' | 'soft' | 'drum' | 'spinner' | 'nightcore';
  label: string;
  items: HitsoundItemDef[];
}

export const HITSOUND_GROUPS: HitsoundGroupDef[] = [
  {
    id: 'normal',
    label: 'Normal',
    items: [
      { key: 'normal-hitclap', label: 'Clap' },
      { key: 'normal-hitfinish', label: 'Finish' },
      { key: 'normal-hitnormal', label: 'Normal' },
      { key: 'normal-hitwhistle', label: 'Whistle' },
      { key: 'normal-sliderslide', label: 'Slider slide' },
      { key: 'normal-slidertick', label: 'Slider tick' },
      { key: 'normal-sliderwhistle', label: 'Slider whistle' },
    ],
  },
  {
    id: 'soft',
    label: 'Soft',
    items: [
      { key: 'soft-hitclap', label: 'Clap' },
      { key: 'soft-hitfinish', label: 'Finish' },
      { key: 'soft-hitnormal', label: 'Normal' },
      { key: 'soft-hitwhistle', label: 'Whistle' },
      { key: 'soft-sliderslide', label: 'Slider slide' },
      { key: 'soft-slidertick', label: 'Slider tick' },
      { key: 'soft-sliderwhistle', label: 'Slider whistle' },
    ],
  },
  {
    id: 'drum',
    label: 'Drum',
    items: [
      { key: 'drum-hitclap', label: 'Clap' },
      { key: 'drum-hitfinish', label: 'Finish' },
      { key: 'drum-hitnormal', label: 'Normal' },
      { key: 'drum-hitwhistle', label: 'Whistle' },
      { key: 'drum-sliderslide', label: 'Slider slide' },
      { key: 'drum-slidertick', label: 'Slider tick' },
      { key: 'drum-sliderwhistle', label: 'Slider whistle' },
    ],
  },
  {
    id: 'spinner',
    label: 'Spinner',
    items: [
      { key: 'spinnerbonus', label: 'Bonus' },
      { key: 'spinnerspin', label: 'Spin' },
    ],
  },
  {
    id: 'nightcore',
    label: 'Nightcore beats',
    items: [
      { key: 'nightcore-clap', label: 'Clap' },
      { key: 'nightcore-finish', label: 'Finish' },
      { key: 'nightcore-hat', label: 'Hat' },
      { key: 'nightcore-kick', label: 'Kick' },
    ],
  },
];

export const ALL_HITSOUND_KEYS: string[] = HITSOUND_GROUPS.flatMap((g) =>
  g.items.map((item) => item.key)
);

// Matches the 13 silent reference WAVs used in clean competitive osu! skins
export const MUTED_EXTRA_HITSOUND_KEYS = new Set<string>([
  'normal-hitclap',
  'normal-hitfinish',
  'normal-hitwhistle',
  'normal-sliderslide',
  'normal-slidertick',
  'normal-sliderwhistle',
  'soft-sliderslide',
  'soft-slidertick',
  'soft-sliderwhistle',
  'nightcore-clap',
  'nightcore-finish',
  'nightcore-hat',
  'nightcore-kick',
]);

let cachedSilentWavUrl: string | null = null;
export function createSilentWavDataUrl(): string {
  if (cachedSilentWavUrl) return cachedSilentWavUrl;
  // Valid 44.1kHz 16-bit PCM WAV with 1 silent frame (plays safely in Web Audio & osu!)
  cachedSilentWavUrl = writeWavDataUrl(new Float32Array(2));
  return cachedSilentWavUrl;
}

function writeWavDataUrl(samples: Float32Array): string {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = SAMPLE_RATE * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

// Deterministic pseudo-random noise for reproducible hitsounds
function makeNoise(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return (state / 0xffffffff) * 2 - 1;
  };
}

export type SampleSet = 'normal' | 'soft' | 'drum';

function setGain(set: SampleSet): number {
  return set === 'soft' ? 0.68 : set === 'drum' ? 0.92 : 0.85;
}

function setPitchFactor(set: SampleSet, custom?: CustomHitsoundParams): number {
  if (set === 'soft') return custom ? custom.softPitch : 0.82;
  if (set === 'drum') return 0.7;
  return 1.0;
}

function synthCustomHitnormal(p: CustomHitsoundParams, set: SampleSet): Float32Array {
  const duration = Math.max(0.03, Math.min(0.28, p.decayMs / 1000));
  const len = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(len);
  const rand = makeNoise(set === 'soft' ? 52 : set === 'drum' ? 71 : 42);
  const pf = setPitchFactor(set, p);
  const gain = setGain(set) * Math.max(0.2, Math.min(1, p.volume));
  const decayRate = 4.6 / duration;
  const attackSamples = Math.max(4, SAMPLE_RATE * (Math.max(0.4, p.attackMs) / 1000));
  const noiseHp = Math.max(0.1, Math.min(0.98, p.noiseBright));
  let lastNoise = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const freq = (p.baseFreq + p.pitchDrop * Math.exp(-t * p.pitchSpeed)) * pf;
    const tone = Math.sin(2 * Math.PI * freq * t);
    const overtone =
      Math.sin(2 * Math.PI * (freq * 1.98) * t) * 0.55 +
      Math.sin(2 * Math.PI * (freq * 0.5) * t) * 0.45;
    const raw = rand();
    const hp = raw - lastNoise * noiseHp;
    lastNoise = raw;

    let s = (tone * 0.78 + overtone * p.warmth * 0.42) * Math.exp(-t * decayRate);
    s += hp * Math.exp(-t * (decayRate * 3.4)) * p.noiseMix * 0.9;

    if (set === 'drum' && p.drumPunch > 0.01) {
      const df = 72 + 165 * Math.exp(-t * 44);
      s = s * (1 - p.drumPunch * 0.5) + Math.sin(2 * Math.PI * df * t) * Math.exp(-t * 22) * p.drumPunch * 0.85;
    }

    const attack = Math.min(1, i / attackSamples);
    out[i] = Math.tanh(s * attack * gain * 1.15);
  }
  return out;
}

function synthHitnormal(
  preset: HitsoundPreset,
  set: SampleSet,
  custom?: CustomHitsoundParams
): Float32Array {
  if (preset === 'custom') {
    return synthCustomHitnormal(custom || DEFAULT_CUSTOM_HITSOUND, set);
  }
  const duration =
    preset === 'feather-click'
      ? 0.055
      : preset === 'bubble-pop'
        ? 0.085
        : preset === 'warm-wood'
          ? 0.16
          : set === 'soft'
            ? 0.14
            : 0.12;
  const len = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(len);
  const rand = makeNoise(set === 'soft' ? 52 : set === 'drum' ? 71 : 42);
  const pf = setPitchFactor(set);
  const gain = setGain(set);

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    let s = 0;

    if (set === 'drum' && preset !== 'clean-silent') {
      const freq = 95 + 190 * Math.exp(-t * 42);
      s = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 24) * 0.8;
      s += rand() * Math.exp(-t * 150) * 0.22;
    } else if (preset === 'clean-silent') {
      // Pure understated minimalist tap (pairs with 13 muted extra WAVs)
      const freq = (290 + 460 * Math.exp(-t * 68)) * pf;
      s = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * (set === 'soft' ? 38 : 42)) * 0.68;
      s += Math.sin(2 * Math.PI * (freq * 1.98) * t) * Math.exp(-t * 95) * 0.12;
    } else if (preset === 'seoul-soft') {
      // Warm rounded soft-tap inspired by Seoul / Shigetora skins
      const freq = (220 + 340 * Math.exp(-t * 48)) * pf;
      const body = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 28) * 0.62;
      const warmth = Math.sin(2 * Math.PI * (freq * 0.5) * t) * Math.exp(-t * 22) * 0.24;
      const whisper = rand() * Math.exp(-t * 170) * (set === 'soft' ? 0.05 : 0.09);
      s = body + warmth + whisper;
    } else if (preset === 'bubble-pop') {
      // Tight, zero-noise pitch-dropped bubble pop for high-BPM streams
      const freq = (190 + 680 * Math.exp(-t * 88)) * pf;
      s = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 46) * 0.78;
      s += Math.sin(2 * Math.PI * (freq * 1.5) * t) * Math.exp(-t * 115) * 0.14;
    } else if (preset === 'feather-click') {
      // Ultra-short dry tactile click so streams and bursts stay distinct
      const freq = (980 + 1600 * Math.exp(-t * 190)) * pf;
      s = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 95) * 0.44;
      s += rand() * Math.exp(-t * 340) * (set === 'soft' ? 0.14 : 0.26);
    } else if (preset === 'soft-pop') {
      const freq = (240 + 520 * Math.exp(-t * 55)) * pf;
      s = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * (set === 'soft' ? 28 : 32)) * 0.72;
      s += rand() * Math.exp(-t * 140) * (set === 'soft' ? 0.08 : 0.18);
    } else if (preset === 'crisp-click') {
      const freq = (520 + 1100 * Math.exp(-t * 90)) * pf;
      s = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 48) * 0.52;
      s += rand() * Math.exp(-t * 210) * (set === 'soft' ? 0.22 : 0.42);
    } else if (preset === 'warm-wood') {
      const f1 = 360 * pf * Math.exp(-t * 14);
      const f2 = 720 * pf * Math.exp(-t * 22);
      s = (Math.sin(2 * Math.PI * f1 * t) * 0.65 + Math.sin(2 * Math.PI * f2 * t) * 0.35) * Math.exp(-t * 26);
      s += rand() * Math.exp(-t * 180) * 0.14;
    } else if (preset === 'mechanical') {
      const freq = (1400 * Math.exp(-t * 130) + 180) * pf;
      s = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 58) * 0.6;
      s += Math.tanh(rand() * 2.5) * Math.exp(-t * 240) * 0.32;
    } else {
      const freq = (880 * Math.exp(-t * 45) + 220) * pf;
      const wave = Math.sin(2 * Math.PI * freq * t) + 0.3 * Math.sin(4 * Math.PI * freq * t);
      s = wave * Math.exp(-t * 42) * 0.52;
    }

    const attackMs = preset === 'feather-click' ? 0.001 : set === 'soft' || preset === 'seoul-soft' ? 0.005 : 0.002;
    const attack = Math.min(1, i / (SAMPLE_RATE * attackMs));
    out[i] = s * attack * gain;
  }
  return out;
}

function synthClap(preset: HitsoundPreset, set: SampleSet): Float32Array {
  const len = Math.floor(SAMPLE_RATE * (set === 'soft' ? 0.16 : 0.18));
  const out = new Float32Array(len);
  const rand = makeNoise(set === 'soft' ? 118 : set === 'drum' ? 131 : 108);
  const baseTone = (preset === 'warm-wood' ? 540 : 1200) * setPitchFactor(set);
  const hpCoef = set === 'soft' ? 0.55 : set === 'drum' ? 0.7 : 0.82;
  let last = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const raw = rand();
    const hp = raw - last * hpCoef;
    last = raw;
    const burst =
      Math.exp(-t * 120) * 0.7 +
      Math.exp(-Math.max(0, t - 0.011) * 90) * (t > 0.011 ? 0.5 : 0) +
      Math.exp(-Math.max(0, t - 0.022) * (set === 'soft' ? 38 : 28)) * (t > 0.022 ? 0.45 : 0);
    const body = Math.sin(2 * Math.PI * baseTone * t) * Math.exp(-t * 60) * 0.16;
    out[i] = (hp * burst * 0.65 + body) * setGain(set);
  }
  return out;
}

function synthFinish(preset: HitsoundPreset, set: SampleSet): Float32Array {
  const len = Math.floor(SAMPLE_RATE * (set === 'drum' ? 0.36 : 0.32));
  const out = new Float32Array(len);
  const rand = makeNoise(set === 'soft' ? 276 : set === 'drum' ? 291 : 256);
  const root = (preset === 'mechanical' ? 120 : 95) * (set === 'drum' ? 0.82 : 1.0);

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const freq = root + 140 * Math.exp(-t * 28);
    const sub = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * (set === 'soft' ? 11 : 9)) * 0.75;
    const shimmer = rand() * Math.exp(-t * (set === 'drum' ? 11 : 18)) * (set === 'soft' ? 0.14 : 0.25);
    const attack = Math.min(1, i / (SAMPLE_RATE * 0.003));
    out[i] = (sub + shimmer) * attack * setGain(set);
  }
  return out;
}

function synthWhistle(preset: HitsoundPreset, set: SampleSet): Float32Array {
  const len = Math.floor(SAMPLE_RATE * 0.22);
  const out = new Float32Array(len);
  const base = (preset === 'synth-tick' ? 1760 : 1480) * setPitchFactor(set);

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, i / (SAMPLE_RATE * (set === 'soft' ? 0.008 : 0.004))) * Math.exp(-t * 18);
    const sig =
      Math.sin(2 * Math.PI * base * t) * 0.55 +
      Math.sin(2 * Math.PI * (base * 1.5) * t) * (set === 'soft' ? 0.1 : 0.2);
    out[i] = sig * env * 0.55 * setGain(set);
  }
  return out;
}

function synthSliderSlide(preset: HitsoundPreset, set: SampleSet): Float32Array {
  const len = Math.floor(SAMPLE_RATE * 0.35);
  const out = new Float32Array(len);
  const rand = makeNoise(set === 'soft' ? 311 : set === 'drum' ? 329 : 301);
  let lp = 0;
  const smooth = set === 'soft' ? 0.14 : set === 'drum' ? 0.24 : 0.18;
  const humFreq = (preset === 'synth-tick' ? 320 : 210) * setPitchFactor(set);

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    lp = lp + (rand() - lp) * smooth;
    const fade = Math.min(1, i / (SAMPLE_RATE * 0.02)) * Math.min(1, (len - i) / (SAMPLE_RATE * 0.03));
    const hum = Math.sin(2 * Math.PI * humFreq * t) * 0.08;
    out[i] = (lp * 0.32 + hum) * fade * setGain(set);
  }
  return out;
}

function synthSliderTick(preset: HitsoundPreset, set: SampleSet): Float32Array {
  const len = Math.floor(SAMPLE_RATE * 0.06);
  const out = new Float32Array(len);
  const rand = makeNoise(set === 'soft' ? 412 : set === 'drum' ? 429 : 405);
  const freq = (preset === 'mechanical' ? 1600 : 1050) * setPitchFactor(set);

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, i / (SAMPLE_RATE * 0.0015)) * Math.exp(-t * 95);
    const sig = Math.sin(2 * Math.PI * freq * t) * 0.65 + rand() * 0.25;
    out[i] = sig * env * 0.52 * setGain(set);
  }
  return out;
}

function synthSliderWhistle(preset: HitsoundPreset, set: SampleSet): Float32Array {
  const len = Math.floor(SAMPLE_RATE * 0.32);
  const out = new Float32Array(len);
  const base = (preset === 'synth-tick' ? 1560 : 1240) * setPitchFactor(set);

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const fade = Math.min(1, i / (SAMPLE_RATE * 0.02)) * Math.min(1, (len - i) / (SAMPLE_RATE * 0.04));
    const vibrato = 1 + 0.006 * Math.sin(2 * Math.PI * 6.5 * t);
    const sig = Math.sin(2 * Math.PI * base * vibrato * t) * 0.42;
    out[i] = sig * fade * setGain(set);
  }
  return out;
}

function synthSpinnerBonus(preset: HitsoundPreset): Float32Array {
  const len = Math.floor(SAMPLE_RATE * 0.26);
  const out = new Float32Array(len);
  const f1 = preset === 'warm-wood' ? 880 : 1046.5; // C6
  const f2 = f1 * 1.25;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, i / (SAMPLE_RATE * 0.004)) * Math.exp(-t * 14);
    const sig = Math.sin(2 * Math.PI * f1 * t) * 0.45 + Math.sin(2 * Math.PI * f2 * t) * 0.35;
    out[i] = sig * env * 0.65;
  }
  return out;
}

function synthSpinnerSpin(preset: HitsoundPreset): Float32Array {
  const len = Math.floor(SAMPLE_RATE * 0.45);
  const out = new Float32Array(len);
  const startF = preset === 'mechanical' ? 280 : 220;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / 0.45;
    const freq = startF + p * 340;
    const env = Math.sin(Math.PI * p) * 0.4;
    out[i] = (Math.sin(2 * Math.PI * freq * t) + 0.2 * Math.sin(4 * Math.PI * freq * t)) * env;
  }
  return out;
}

function synthNightcoreKick(): Float32Array {
  const len = Math.floor(SAMPLE_RATE * 0.22);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const freq = 58 + 195 * Math.exp(-t * 36);
    out[i] = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 17) * 0.9;
  }
  return out;
}

function synthNightcoreHat(): Float32Array {
  const len = Math.floor(SAMPLE_RATE * 0.08);
  const out = new Float32Array(len);
  const rand = makeNoise(777);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const raw = rand();
    const hp = raw - last * 0.92;
    last = raw;
    out[i] = hp * Math.exp(-t * 68) * 0.72;
  }
  return out;
}

const singleWavCache = new Map<string, string>();
const hitsoundSetCache = new Map<string, Record<string, string>>();

export function getDefaultParamsForSlot(
  key: string,
  preset: HitsoundPreset,
  globalCustom?: CustomHitsoundParams
): CustomHitsoundParams {
  const base =
    preset === 'custom'
      ? globalCustom || DEFAULT_CUSTOM_HITSOUND
      : CUSTOM_HITSOUND_TEMPLATES[preset] || DEFAULT_CUSTOM_HITSOUND;

  const isSoft = key.startsWith('soft-');
  const isDrum = key.startsWith('drum-');
  const pitchMul = isSoft ? base.softPitch : isDrum ? 0.72 : 1.0;

  if (key.endsWith('hitclap') || key === 'nightcore-clap') {
    return {
      baseFreq: Math.round(980 * pitchMul),
      pitchDrop: 420,
      pitchSpeed: 95,
      decayMs: isSoft ? 140 : 170,
      attackMs: 1.0,
      warmth: 0.25,
      noiseMix: 0.78,
      noiseBright: isSoft ? 0.62 : 0.84,
      volume: isSoft ? 0.68 : 0.84,
      softPitch: base.softPitch,
      drumPunch: isDrum ? 0.55 : 0.15,
    };
  }
  if (key.endsWith('hitfinish') || key === 'nightcore-finish') {
    return {
      baseFreq: Math.round(92 * (isDrum ? 0.84 : 1.0)),
      pitchDrop: 180,
      pitchSpeed: 30,
      decayMs: isDrum ? 320 : 280,
      attackMs: 2.2,
      warmth: 0.35,
      noiseMix: isSoft ? 0.28 : 0.48,
      noiseBright: 0.64,
      volume: isSoft ? 0.72 : 0.9,
      softPitch: base.softPitch,
      drumPunch: isDrum ? 0.85 : 0.55,
    };
  }
  if (key.endsWith('hitwhistle')) {
    return {
      baseFreq: Math.round(1180 * pitchMul),
      pitchDrop: 240,
      pitchSpeed: 42,
      decayMs: 200,
      attackMs: isSoft ? 7.0 : 3.5,
      warmth: 0.55,
      noiseMix: 0.08,
      noiseBright: 0.9,
      volume: isSoft ? 0.58 : 0.68,
      softPitch: base.softPitch,
      drumPunch: 0,
    };
  }
  if (key.endsWith('sliderslide')) {
    return {
      baseFreq: Math.round(210 * pitchMul),
      pitchDrop: 0,
      pitchSpeed: 20,
      decayMs: 280,
      attackMs: 12.0,
      warmth: 0.22,
      noiseMix: 0.58,
      noiseBright: isSoft ? 0.28 : 0.42,
      volume: isSoft ? 0.42 : 0.52,
      softPitch: base.softPitch,
      drumPunch: 0,
    };
  }
  if (key.endsWith('slidertick')) {
    return {
      baseFreq: Math.round(980 * pitchMul),
      pitchDrop: 520,
      pitchSpeed: 165,
      decayMs: 52,
      attackMs: 1.0,
      warmth: 0.14,
      noiseMix: 0.28,
      noiseBright: 0.76,
      volume: isSoft ? 0.58 : 0.72,
      softPitch: base.softPitch,
      drumPunch: 0,
    };
  }
  if (key.endsWith('sliderwhistle')) {
    return {
      baseFreq: Math.round(1120 * pitchMul),
      pitchDrop: 80,
      pitchSpeed: 24,
      decayMs: 280,
      attackMs: 10.0,
      warmth: 0.3,
      noiseMix: 0.04,
      noiseBright: 0.88,
      volume: isSoft ? 0.5 : 0.6,
      softPitch: base.softPitch,
      drumPunch: 0,
    };
  }
  if (key === 'spinnerbonus') {
    return {
      baseFreq: preset === 'warm-wood' ? 880 : 1040,
      pitchDrop: 120,
      pitchSpeed: 40,
      decayMs: 240,
      attackMs: 3.0,
      warmth: 0.78,
      noiseMix: 0.02,
      noiseBright: 0.85,
      volume: 0.72,
      softPitch: base.softPitch,
      drumPunch: 0,
    };
  }
  if (key === 'spinnerspin') {
    return {
      baseFreq: preset === 'mechanical' ? 280 : 220,
      pitchDrop: 340,
      pitchSpeed: 24,
      decayMs: 360,
      attackMs: 12.0,
      warmth: 0.45,
      noiseMix: 0.1,
      noiseBright: 0.65,
      volume: 0.52,
      softPitch: base.softPitch,
      drumPunch: 0,
    };
  }
  if (key === 'nightcore-hat') {
    return {
      baseFreq: 1200,
      pitchDrop: 400,
      pitchSpeed: 180,
      decayMs: 75,
      attackMs: 0.8,
      warmth: 0.08,
      noiseMix: 0.94,
      noiseBright: 0.92,
      volume: 0.74,
      softPitch: base.softPitch,
      drumPunch: 0,
    };
  }
  if (key === 'nightcore-kick') {
    return {
      baseFreq: 80,
      pitchDrop: 220,
      pitchSpeed: 42,
      decayMs: 210,
      attackMs: 1.5,
      warmth: 0.25,
      noiseMix: 0.12,
      noiseBright: 0.55,
      volume: 0.94,
      softPitch: base.softPitch,
      drumPunch: 0.92,
    };
  }

  return { ...base };
}

function synthCustomForSlot(key: string, p: CustomHitsoundParams): Float32Array {
  const duration = Math.max(0.03, Math.min(0.45, p.decayMs / 1000));
  const len = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(len);
  let seed = 42;
  for (let i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) >>> 0;
  const rand = makeNoise(seed);

  const isSoft = key.startsWith('soft-');
  const isDrum = key.startsWith('drum-');
  const gain = Math.max(0.15, Math.min(1, p.volume)) * (isSoft ? 0.86 : 1.0);
  const decayRate = 4.6 / duration;
  const attackSamples = Math.max(4, SAMPLE_RATE * (Math.max(0.4, p.attackMs) / 1000));
  const noiseHp = Math.max(0.08, Math.min(0.98, p.noiseBright));
  let lastNoise = 0;
  let lpNoise = 0;

  if (key.endsWith('hitclap') || key === 'nightcore-clap') {
    for (let i = 0; i < len; i++) {
      const t = i / SAMPLE_RATE;
      const raw = rand();
      const hp = raw - lastNoise * noiseHp;
      lastNoise = raw;
      const burst =
        Math.exp(-t * 115) * 0.72 +
        (t > 0.011 ? Math.exp(-(t - 0.011) * 90) * 0.52 : 0) +
        (t > 0.022 ? Math.exp(-(t - 0.022) * (decayRate * 0.92)) * 0.48 : 0);
      const freq = p.baseFreq + p.pitchDrop * Math.exp(-t * p.pitchSpeed);
      const body = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * decayRate * 1.4) * p.warmth * 0.48;
      const punch =
        p.drumPunch > 0.02
          ? Math.sin(2 * Math.PI * (85 + 140 * Math.exp(-t * 42)) * t) * Math.exp(-t * 26) * p.drumPunch * 0.45
          : 0;
      const attack = Math.min(1, i / attackSamples);
      out[i] = Math.tanh((hp * burst * p.noiseMix * 0.95 + body + punch) * attack * gain * 1.15);
    }
    return out;
  }

  if (key.endsWith('sliderslide')) {
    const smooth = 0.08 + (1 - noiseHp) * 0.25;
    for (let i = 0; i < len; i++) {
      const t = i / SAMPLE_RATE;
      lpNoise += (rand() - lpNoise) * smooth;
      const fade = Math.min(1, i / attackSamples) * Math.min(1, (len - i) / (SAMPLE_RATE * 0.035));
      const hum = Math.sin(2 * Math.PI * p.baseFreq * t) * p.warmth * 0.35;
      out[i] = Math.tanh((lpNoise * p.noiseMix * 0.65 + hum) * fade * gain);
    }
    return out;
  }

  if (key.endsWith('sliderwhistle')) {
    for (let i = 0; i < len; i++) {
      const t = i / SAMPLE_RATE;
      const fade = Math.min(1, i / attackSamples) * Math.min(1, (len - i) / (SAMPLE_RATE * 0.04));
      const vibrato = 1 + 0.007 * Math.sin(2 * Math.PI * 6.5 * t);
      const freq = (p.baseFreq + p.pitchDrop * Math.exp(-t * p.pitchSpeed)) * vibrato;
      const sig =
        Math.sin(2 * Math.PI * freq * t) * 0.65 +
        Math.sin(2 * Math.PI * (freq * 1.5) * t) * p.warmth * 0.32;
      const raw = rand();
      const hp = raw - lastNoise * noiseHp;
      lastNoise = raw;
      out[i] = Math.tanh((sig + hp * p.noiseMix * 0.25) * fade * gain * 0.72);
    }
    return out;
  }

  if (key === 'spinnerbonus') {
    for (let i = 0; i < len; i++) {
      const t = i / SAMPLE_RATE;
      const freq = p.baseFreq + p.pitchDrop * Math.exp(-t * p.pitchSpeed);
      const env = Math.min(1, i / attackSamples) * Math.exp(-t * decayRate);
      const chime =
        Math.sin(2 * Math.PI * freq * t) * 0.52 +
        Math.sin(2 * Math.PI * (freq * 1.25) * t) * (0.2 + p.warmth * 0.35) +
        Math.sin(2 * Math.PI * (freq * 1.5) * t) * p.warmth * 0.18;
      const raw = rand();
      const hp = raw - lastNoise * noiseHp;
      lastNoise = raw;
      out[i] = Math.tanh((chime + hp * p.noiseMix * 0.25) * env * gain);
    }
    return out;
  }

  if (key === 'spinnerspin') {
    for (let i = 0; i < len; i++) {
      const t = i / SAMPLE_RATE;
      const prog = t / duration;
      const freq = p.baseFreq + prog * p.pitchDrop;
      const env = Math.sin(Math.PI * prog);
      const sig =
        Math.sin(2 * Math.PI * freq * t) * 0.55 +
        Math.sin(2 * Math.PI * (freq * 2) * t) * p.warmth * 0.32;
      const raw = rand();
      const hp = raw - lastNoise * noiseHp;
      lastNoise = raw;
      out[i] = Math.tanh((sig + hp * p.noiseMix * 0.22) * env * gain);
    }
    return out;
  }

  if (key === 'nightcore-hat') {
    for (let i = 0; i < len; i++) {
      const t = i / SAMPLE_RATE;
      const raw = rand();
      const hp = raw - lastNoise * noiseHp;
      lastNoise = raw;
      const env = Math.min(1, i / attackSamples) * Math.exp(-t * decayRate);
      const ring = Math.sin(2 * Math.PI * (p.baseFreq * 3.1) * t) * p.warmth * 0.2;
      out[i] = Math.tanh((hp * p.noiseMix + ring) * env * gain);
    }
    return out;
  }

  if (key.endsWith('hitfinish') || key === 'nightcore-finish') {
    for (let i = 0; i < len; i++) {
      const t = i / SAMPLE_RATE;
      const freq = p.baseFreq + p.pitchDrop * Math.exp(-t * p.pitchSpeed);
      const sub = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * decayRate * 0.88) * (0.55 + p.drumPunch * 0.45);
      const raw = rand();
      const hp = raw - lastNoise * noiseHp;
      lastNoise = raw;
      const shimmer = hp * Math.exp(-t * decayRate * 0.95) * p.noiseMix * 0.65;
      const overtone = Math.sin(2 * Math.PI * (freq * 2) * t) * Math.exp(-t * decayRate * 1.4) * p.warmth * 0.28;
      const attack = Math.min(1, i / attackSamples);
      out[i] = Math.tanh((sub + shimmer + overtone) * attack * gain);
    }
    return out;
  }

  if (key.endsWith('hitwhistle')) {
    for (let i = 0; i < len; i++) {
      const t = i / SAMPLE_RATE;
      const freq = p.baseFreq + p.pitchDrop * Math.exp(-t * p.pitchSpeed);
      const env = Math.min(1, i / attackSamples) * Math.exp(-t * decayRate);
      const sig =
        Math.sin(2 * Math.PI * freq * t) * 0.62 +
        Math.sin(2 * Math.PI * (freq * 1.5) * t) * p.warmth * 0.36;
      const raw = rand();
      const hp = raw - lastNoise * noiseHp;
      lastNoise = raw;
      out[i] = Math.tanh((sig + hp * p.noiseMix * 0.3) * env * gain);
    }
    return out;
  }

  // hitnormal, slidertick, nightcore-kick (use pitch-drop body + transient click + drum punch)
  const pf = isSoft ? p.softPitch : isDrum ? 0.78 : 1.0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const freq = (p.baseFreq + p.pitchDrop * Math.exp(-t * p.pitchSpeed)) * (key === 'nightcore-kick' ? 1 : pf);
    const tone = Math.sin(2 * Math.PI * freq * t);
    const overtone =
      Math.sin(2 * Math.PI * (freq * 1.98) * t) * 0.55 +
      Math.sin(2 * Math.PI * (freq * 0.5) * t) * 0.45;
    const raw = rand();
    const hp = raw - lastNoise * noiseHp;
    lastNoise = raw;
    let s = (tone * 0.78 + overtone * p.warmth * 0.42) * Math.exp(-t * decayRate);
    s += hp * Math.exp(-t * (decayRate * 3.1)) * p.noiseMix * 0.9;
    if ((isDrum || key === 'nightcore-kick') && p.drumPunch > 0.01) {
      const df = (key === 'nightcore-kick' ? 54 : 72) + 175 * Math.exp(-t * 42);
      s = s * (1 - p.drumPunch * 0.45) + Math.sin(2 * Math.PI * df * t) * Math.exp(-t * 20) * p.drumPunch * 0.85;
    }
    const attack = Math.min(1, i / attackSamples);
    out[i] = Math.tanh(s * attack * gain * 1.15);
  }
  return out;
}

function synthBuiltInSlot(
  key: string,
  preset: HitsoundPreset,
  custom?: CustomHitsoundParams
): Float32Array {
  if (key === 'spinnerbonus') return synthSpinnerBonus(preset);
  if (key === 'spinnerspin') return synthSpinnerSpin(preset);
  if (key === 'nightcore-clap') return synthClap(preset, 'normal');
  if (key === 'nightcore-finish') return synthFinish(preset, 'drum');
  if (key === 'nightcore-hat') return synthNightcoreHat();
  if (key === 'nightcore-kick') return synthNightcoreKick();

  const match = key.match(/^(normal|soft|drum)-(.+)$/);
  if (!match) return synthHitnormal(preset, 'normal', custom);
  const set = match[1] as SampleSet;
  const kind = match[2];
  if (kind === 'hitnormal') return synthHitnormal(preset, set, custom);
  if (kind === 'hitclap') return synthClap(preset, set);
  if (kind === 'hitfinish') return synthFinish(preset, set);
  if (kind === 'hitwhistle') return synthWhistle(preset, set);
  if (kind === 'sliderslide') return synthSliderSlide(preset, set);
  if (kind === 'slidertick') return synthSliderTick(preset, set);
  return synthSliderWhistle(preset, set);
}

export function synthesizeSamplesForSlot(
  key: string,
  preset: HitsoundPreset,
  custom?: CustomHitsoundParams,
  overrides?: Record<string, CustomHitsoundParams>,
  isMuted = false
): Float32Array {
  if (isMuted) return new Float32Array(2);
  if (overrides?.[key]) {
    return synthCustomForSlot(key, overrides[key]);
  }
  return synthBuiltInSlot(key, preset, custom);
}

export function synthesizeCustomPreviewSamples(params: CustomHitsoundParams): Float32Array {
  return synthCustomHitnormal(params, 'normal');
}

export function synthesizeSingleHitsound(
  key: string,
  preset: HitsoundPreset,
  custom?: CustomHitsoundParams,
  muteExtras = false,
  overrides?: Record<string, CustomHitsoundParams>,
  customMuted?: Record<string, boolean>
): string {
  const silence = muteExtras || preset === 'clean-silent';
  const isMuted =
    customMuted && key in customMuted
      ? Boolean(customMuted[key])
      : silence && MUTED_EXTRA_HITSOUND_KEYS.has(key);
  if (isMuted) {
    return createSilentWavDataUrl();
  }
  if (overrides?.[key]) {
    return writeWavDataUrl(synthCustomForSlot(key, overrides[key]));
  }
  return writeWavDataUrl(synthBuiltInSlot(key, preset, custom));
}

function getCachedWav(
  key: string,
  preset: HitsoundPreset,
  custom: CustomHitsoundParams | undefined,
  override: CustomHitsoundParams | undefined,
  isMuted: boolean
): string {
  if (isMuted) return createSilentWavDataUrl();
  const isNormalHit = key.endsWith('-hitnormal');
  const cacheKey = override
    ? `${key}|ov|${JSON.stringify(override)}`
    : isNormalHit && preset === 'custom'
      ? `${key}|cu|${JSON.stringify(custom || DEFAULT_CUSTOM_HITSOUND)}`
      : `${key}|${preset}`;
  const hit = singleWavCache.get(cacheKey);
  if (hit) return hit;

  const url = override
    ? writeWavDataUrl(synthCustomForSlot(key, override))
    : writeWavDataUrl(synthBuiltInSlot(key, preset, custom));

  if (singleWavCache.size > 180) {
    const first = singleWavCache.keys().next().value;
    if (first) singleWavCache.delete(first);
  }
  singleWavCache.set(cacheKey, url);
  return url;
}

export function generateHitsoundSet(
  preset: HitsoundPreset,
  muteExtras = false,
  custom?: CustomHitsoundParams,
  overrides?: Record<string, CustomHitsoundParams>,
  customMuted?: Record<string, boolean>
): Record<string, string> {
  const silence = muteExtras || preset === 'clean-silent';
  const cacheKey = `${preset}|${silence ? 1 : 0}|${JSON.stringify(custom || '')}|${JSON.stringify(
    overrides || ''
  )}|${JSON.stringify(customMuted || '')}`;
  const cached = hitsoundSetCache.get(cacheKey);
  if (cached) return cached;

  const map: Record<string, string> = {};
  for (const key of ALL_HITSOUND_KEYS) {
    const isMuted =
      customMuted && key in customMuted
        ? Boolean(customMuted[key])
        : silence && MUTED_EXTRA_HITSOUND_KEYS.has(key);
    map[key] = getCachedWav(key, preset, custom, overrides?.[key], isMuted);
  }

  if (hitsoundSetCache.size >= 16) {
    const firstKey = hitsoundSetCache.keys().next().value;
    if (firstKey) hitsoundSetCache.delete(firstKey);
  }
  hitsoundSetCache.set(cacheKey, map);
  return map;
}

let sharedAudioCtx: AudioContext | null = null;
const decodedCache = new Map<string, AudioBuffer>();

export async function playHitsoundDataUrl(dataUrl: string, volume = 0.35): Promise<void> {
  if (!dataUrl || typeof window === 'undefined') return;
  try {
    if (!sharedAudioCtx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      await sharedAudioCtx.resume();
    }

    let audioBuf = decodedCache.get(dataUrl);
    if (!audioBuf) {
      const res = await fetch(dataUrl);
      const arr = await res.arrayBuffer();
      audioBuf = await sharedAudioCtx.decodeAudioData(arr);
      if (decodedCache.size > 80) {
        const firstKey = decodedCache.keys().next().value;
        if (firstKey) decodedCache.delete(firstKey);
      }
      decodedCache.set(dataUrl, audioBuf);
    }

    const src = sharedAudioCtx.createBufferSource();
    const gain = sharedAudioCtx.createGain();
    src.buffer = audioBuf;
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    src.start(0);
  } catch {
    // silently ignore playback restrictions
  }
}
