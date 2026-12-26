import type { HitsoundPreset } from '../types/skin';

const SAMPLE_RATE = 44100;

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

type SampleSet = 'normal' | 'soft' | 'drum';

function setGain(set: SampleSet): number {
  return set === 'soft' ? 0.68 : set === 'drum' ? 0.92 : 0.85;
}

function setPitchFactor(set: SampleSet): number {
  return set === 'soft' ? 0.82 : set === 'drum' ? 0.7 : 1.0;
}

function synthHitnormal(preset: HitsoundPreset, set: SampleSet): Float32Array {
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

export function generateHitsoundSet(
  preset: HitsoundPreset,
  muteExtras = false
): Record<string, string> {
  const map: Record<string, string> = {};
  const sets: SampleSet[] = ['normal', 'soft', 'drum'];
  const silence = muteExtras || preset === 'clean-silent';
  const silentUrl = silence ? createSilentWavDataUrl() : '';

  const put = (key: string, synth: () => Float32Array) => {
    map[key] = silence && MUTED_EXTRA_HITSOUND_KEYS.has(key) ? silentUrl : writeWavDataUrl(synth());
  };

  for (const set of sets) {
    put(`${set}-hitnormal`, () => synthHitnormal(preset, set));
    put(`${set}-hitclap`, () => synthClap(preset, set));
    put(`${set}-hitfinish`, () => synthFinish(preset, set));
    put(`${set}-hitwhistle`, () => synthWhistle(preset, set));
    put(`${set}-sliderslide`, () => synthSliderSlide(preset, set));
    put(`${set}-slidertick`, () => synthSliderTick(preset, set));
    put(`${set}-sliderwhistle`, () => synthSliderWhistle(preset, set));
  }

  put('spinnerbonus', () => synthSpinnerBonus(preset));
  put('spinnerspin', () => synthSpinnerSpin(preset));

  put('nightcore-clap', () => synthClap(preset, 'normal'));
  put('nightcore-finish', () => synthFinish(preset, 'drum'));
  put('nightcore-hat', () => synthNightcoreHat());
  put('nightcore-kick', () => synthNightcoreKick());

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
