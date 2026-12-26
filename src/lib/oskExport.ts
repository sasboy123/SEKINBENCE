import JSZip from 'jszip';
import type { AssetSlot, ImportedSkinAsset, ImportedSkinPack, SkinConfig } from '../types/skin';
import { downscaleImageDataUrl } from './assetGenerator';
import { generateSkinIni, parseSkinIni } from './skinIni';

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

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function exportOskArchive(
  config: SkinConfig,
  assets: Record<string, AssetSlot>,
  includeSd = true
): Promise<{ filename: string; fileCount: number }> {
  const zip = new JSZip();
  zip.file('skin.ini', generateSkinIni(config));
  let fileCount = 1;

  const tasks: Array<Promise<void>> = [];

  for (const slot of Object.values(assets)) {
    if (!slot.dataUrl) continue;

    if (slot.dataUrl.startsWith('data:')) {
      const bytes = dataUrlToBytes(slot.dataUrl);
      zip.file(slot.filename, bytes, { compression: 'STORE' });
      fileCount++;

      if (includeSd && slot.sdFilename !== slot.filename && slot.mimeType.startsWith('image/png')) {
        if (slot.source === 'blank' || (slot.width <= 2 && slot.height <= 2)) {
          zip.file(slot.sdFilename, bytes, { compression: 'STORE' });
          fileCount++;
        } else {
          tasks.push(
            downscaleImageDataUrl(slot.dataUrl, 0.5).then((sdBlob) => {
              if (sdBlob) {
                zip.file(slot.sdFilename, sdBlob, { compression: 'STORE' });
                fileCount++;
              }
            })
          );
        }
      }
    } else {
      // Static generated asset path (e.g., /src/assets/images/...)
      tasks.push(
        fetch(slot.dataUrl)
          .then((res) => (res.ok ? res.blob() : null))
          .then((blob) => {
            if (blob) {
              zip.file(slot.filename, blob, { compression: 'STORE' });
              fileCount++;
            }
          })
          .catch(() => {
            // skip unreachable background
          })
      );
    }
  }

  if (tasks.length > 0) {
    await Promise.all(tasks);
  }

  const outBlob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  const safeName =
    config.name.replace(/[^\w\s.\-()[\]]/g, '').trim().replace(/\s+/g, '_') || 'SkinBench_Skin';
  const filename = `${safeName}.osk`;
  triggerDownload(outBlob, filename);
  return { filename, fileCount };
}

export function downloadSingleAsset(slot: AssetSlot) {
  if (!slot.dataUrl) return;
  if (slot.dataUrl.startsWith('data:')) {
    const bytes = dataUrlToBytes(slot.dataUrl);
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: slot.mimeType });
    triggerDownload(blob, slot.filename);
  } else {
    fetch(slot.dataUrl)
      .then((r) => r.blob())
      .then((blob) => triggerDownload(blob, slot.filename))
      .catch(() => {});
  }
}

export function downloadTextFile(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, filename);
}

function normalizeAssetKey(filename: string): string {
  const base = filename.split(/[/\\]/).pop() || filename;
  return base.toLowerCase().replace(/@2x(?=\.[^.]+$)/, '').replace(/\.[^.]+$/, '');
}

function mimeFromName(filename: string): string | null {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.ogg')) return 'audio/ogg';
  return null;
}

const PRIORITY_KEYS = new Set([
  'hitcircle',
  'hitcircleoverlay',
  'approachcircle',
  'sliderstartcircle',
  'sliderstartcircleoverlay',
  'sliderendcircle',
  'sliderendcircleoverlay',
  'sliderscorepoint',
  'cursor',
  'cursormiddle',
  'cursortrail',
  'sliderb0',
  'sliderfollowcircle',
  'reversearrow',
  'followpoint',
  'hit300',
  'hit300g',
  'hit300k',
  'hit100',
  'hit100k',
  'hit50',
  'hit0',
  'star',
  'star2',
  'star3',
  'lighting',
  'comboburst',
  'particle50',
  'particle100',
  'particle300',
  'sliderpoint10',
  'sliderpoint30',
  'scorebar-bg',
  'scorebar-colour',
  'inputoverlay-background',
  'inputoverlay-key',
  'ranking-ss',
  'ranking-s',
  'ranking-a',
  'ranking-b',
  'menu-background',
  ...Array.from({ length: 10 }, (_, i) => `default-${i}`),
  'normal-hitclap',
  'normal-hitfinish',
  'normal-hitnormal',
  'normal-hitwhistle',
  'normal-sliderslide',
  'normal-slidertick',
  'normal-sliderwhistle',
  'soft-hitclap',
  'soft-hitfinish',
  'soft-hitnormal',
  'soft-hitwhistle',
  'soft-sliderslide',
  'soft-slidertick',
  'soft-sliderwhistle',
  'drum-hitclap',
  'drum-hitfinish',
  'drum-hitnormal',
  'drum-hitwhistle',
  'drum-sliderslide',
  'drum-slidertick',
  'drum-sliderwhistle',
  'spinnerbonus',
  'spinnerspin',
  'nightcore-clap',
  'nightcore-finish',
  'nightcore-hat',
  'nightcore-kick',
]);

export async function parseLocalOskFile(file: File): Promise<ImportedSkinPack> {
  const buffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);
  let skinIni = '';

  const entries: Array<{ obj: JSZip.JSZipObject; baseName: string; key: string; mime: string; isHd: boolean; priority: number }> = [];

  for (const [entryPath, obj] of Object.entries(zip.files)) {
    if (obj.dir) continue;
    const norm = entryPath.replace(/\\/g, '/');
    if (norm.startsWith('__MACOSX/')) continue;
    const baseName = norm.split('/').pop() || norm;
    if (baseName.toLowerCase() === 'skin.ini' && !skinIni) {
      skinIni = await obj.async('string');
      continue;
    }
    const mime = mimeFromName(baseName);
    if (!mime) continue;
    const key = normalizeAssetKey(baseName);
    const isHd = baseName.toLowerCase().includes('@2x.');
    entries.push({
      obj,
      baseName,
      key,
      mime,
      isHd,
      priority: (PRIORITY_KEYS.has(key) ? 0 : 10) + (isHd ? 0 : 1),
    });
  }

  entries.sort((a, b) => a.priority - b.priority || a.baseName.localeCompare(b.baseName));

  const assets: ImportedSkinAsset[] = [];
  const seen = new Set<string>();
  for (const item of entries) {
    if (assets.length >= 140) break;
    if (seen.has(item.key) && PRIORITY_KEYS.has(item.key)) continue;
    const bytes = await item.obj.async('uint8array');
    if (bytes.byteLength === 0 || bytes.byteLength > 5 * 1024 * 1024) continue;
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    assets.push({
      filename: item.baseName,
      key: item.key,
      mimeType: item.mime,
      size: bytes.byteLength,
      isHd: item.isHd,
      dataUrl: `data:${item.mime};base64,${btoa(bin)}`,
    });
    seen.add(item.key);
  }

  const parsedConfig = skinIni ? parseSkinIni(skinIni) : {};
  const fallbackName = file.name.replace(/\.(osk|zip)$/i, '').trim() || 'Local Skin';

  return {
    id: `pack-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: parsedConfig.name || fallbackName,
    author: parsedConfig.author,
    sourceLabel: file.name,
    skinIni,
    assets,
    parsedConfig,
  };
}
