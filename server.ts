import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import dns from 'dns/promises';
import net from 'net';
import JSZip from 'jszip';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const MAX_DOWNLOAD_BYTES = 28 * 1024 * 1024; // 28 MB cap
const MAX_EXTRACTED_FILES = 140;
const MAX_SINGLE_ASSET_BYTES = 4 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 18000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    if (normalized.startsWith('fe80') || normalized.startsWith('ff')) return true;
    if (normalized.startsWith('::ffff:')) {
      const mapped = normalized.slice(7);
      if (net.isIPv4(mapped)) return isPrivateIp(mapped);
    }
    return false;
  }
  return true;
}

async function assertPublicHttpUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Please enter a valid http:// or https:// URL.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are supported.');
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('Local or private network URLs cannot be fetched.');
  }

  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) {
      throw new Error('Private or reserved IP addresses cannot be fetched.');
    }
    return parsed;
  }

  const records = await dns.lookup(hostname, { all: true });
  if (!records.length) {
    throw new Error('Could not resolve hostname.');
  }
  for (const record of records) {
    if (isPrivateIp(record.address)) {
      throw new Error('Target host resolves to a private network address.');
    }
  }
  return parsed;
}

async function safeFetchWithRedirects(rawUrl: string): Promise<{
  finalUrl: string;
  contentType: string;
  contentDisposition: string;
  buffer: Buffer;
}> {
  let currentUrl = rawUrl;
  const maxRedirects = 5;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const validated = await assertPublicHttpUrl(currentUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const response = await fetch(validated.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'SkinBench/1.0 (+osu-skin-studio)',
          Accept: 'application/octet-stream,application/zip,text/html,*/*;q=0.8',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          throw new Error(`Redirect response (${response.status}) missing location header.`);
        }
        currentUrl = new URL(location, validated).toString();
        continue;
      }

      if (!response.ok) {
        throw new Error(`Remote server returned HTTP ${response.status}.`);
      }

      const contentLength = Number(response.headers.get('content-length') || 0);
      if (contentLength > MAX_DOWNLOAD_BYTES) {
        throw new Error('Archive exceeds the 28 MB remote import limit. Download it manually and drop the .osk file in the importer.');
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Empty response body from remote server.');
      }

      const chunks: Uint8Array[] = [];
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        total += value.byteLength;
        if (total > MAX_DOWNLOAD_BYTES) {
          reader.cancel().catch(() => {});
          throw new Error('Archive exceeds the 28 MB remote import limit. Download it manually and drop the .osk file in the importer.');
        }
        chunks.push(value);
      }

      return {
        finalUrl: validated.toString(),
        contentType: (response.headers.get('content-type') || '').toLowerCase(),
        contentDisposition: response.headers.get('content-disposition') || '',
        buffer: Buffer.concat(chunks),
      };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Too many redirects while fetching the URL.');
}

function isZipMagic(buf: Buffer): boolean {
  return buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 0x03 || buf[2] === 0x05);
}

function mimeForExtension(filename: string): string | null {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.ogg')) return 'audio/ogg';
  return null;
}

const KNOWN_ASSET_PRIORITY = new Set([
  'hitcircle',
  'hitcircleoverlay',
  'approachcircle',
  'sliderstartcircle',
  'sliderstartcircleoverlay',
  'sliderendcircle',
  'sliderendcircleoverlay',
  'sliderscorepoint',
  'cursor',
  'cursortrail',
  'cursormiddle',
  'sliderb0',
  'sliderb',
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
  'ranking-x',
  'menu-background',
  'default-0',
  'default-1',
  'default-2',
  'default-3',
  'default-4',
  'default-5',
  'default-6',
  'default-7',
  'default-8',
  'default-9',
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

function normalizeAssetKey(filename: string): string {
  const base = path.posix.basename(filename).toLowerCase();
  return base.replace(/@2x(?=\.[^.]+$)/, '').replace(/\.[^.]+$/, '');
}

async function extractOskBuffer(buffer: Buffer, fallbackName: string) {
  const zip = await JSZip.loadAsync(buffer);
  let skinIniText = '';
  const candidateEntries: Array<{ entry: JSZip.JSZipObject; baseName: string; key: string; priority: number }> = [];

  for (const [entryPath, entry] of Object.entries(zip.files)) {
    if (entry.dir) continue;
    const normalizedPath = entryPath.replace(/\\/g, '/');
    if (normalizedPath.includes('..') || normalizedPath.startsWith('__MACOSX/')) continue;
    const baseName = path.posix.basename(normalizedPath);
    const lower = baseName.toLowerCase();

    if (lower === 'skin.ini' && !skinIniText) {
      skinIniText = await entry.async('string');
      continue;
    }

    const mime = mimeForExtension(baseName);
    if (!mime) continue;
    const key = normalizeAssetKey(baseName);
    const isHd = lower.includes('@2x.');
    const priority = (KNOWN_ASSET_PRIORITY.has(key) ? 0 : 10) + (isHd ? 0 : 1);
    candidateEntries.push({ entry, baseName, key, priority });
  }

  candidateEntries.sort((a, b) => a.priority - b.priority || a.baseName.localeCompare(b.baseName));

  const assets: Array<{
    filename: string;
    key: string;
    mimeType: string;
    size: number;
    isHd: boolean;
    dataUrl: string;
  }> = [];

  const seenKeys = new Set<string>();
  for (const item of candidateEntries) {
    if (assets.length >= MAX_EXTRACTED_FILES) break;
    // Prefer @2x over SD if both exist for the same key
    if (seenKeys.has(item.key) && KNOWN_ASSET_PRIORITY.has(item.key)) continue;

    const mime = mimeForExtension(item.baseName);
    if (!mime) continue;

    const bytes = await item.entry.async('nodebuffer');
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_SINGLE_ASSET_BYTES) continue;

    assets.push({
      filename: item.baseName,
      key: item.key,
      mimeType: mime,
      size: bytes.byteLength,
      isHd: item.baseName.toLowerCase().includes('@2x.'),
      dataUrl: `data:${mime};base64,${bytes.toString('base64')}`,
    });
    seenKeys.add(item.key);
  }

  return {
    type: 'archive' as const,
    name: fallbackName,
    skinIni: skinIniText,
    totalEntries: Object.keys(zip.files).length,
    assets,
  };
}

function extractPageLinks(html: string, baseUrl: string) {
  const titleMatch = html.match(/<title[^>]*>([^<]{1,180})<\/title>/i);
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : 'Skin Page';

  const downloadLinks = new Set<string>();
  const previewImages = new Set<string>();

  const hrefRegex = /href\s*=\s*["']([^"']+)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = hrefRegex.exec(html)) !== null) {
    const raw = match[1].trim();
    if (!raw || raw.startsWith('#') || raw.startsWith('javascript:') || raw.startsWith('mailto:')) continue;
    try {
      const resolved = new URL(raw, baseUrl);
      if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') continue;
      const lower = resolved.pathname.toLowerCase() + resolved.search.toLowerCase();
      if (
        lower.endsWith('.osk') ||
        lower.endsWith('.zip') ||
        lower.includes('/download') ||
        lower.includes('download=')
      ) {
        downloadLinks.add(resolved.toString());
      }
    } catch {
      // ignore invalid URL
    }
  }

  const imgRegex = /<img[^>]+src\s*=\s*["']([^"']+)["']/gi;
  while ((match = imgRegex.exec(html)) !== null) {
    const raw = match[1].trim();
    if (!raw || raw.startsWith('data:')) continue;
    try {
      const resolved = new URL(raw, baseUrl);
      if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') continue;
      if (/\.(png|jpe?g|webp)(\?|$)/i.test(resolved.pathname)) {
        previewImages.add(resolved.toString());
      }
    } catch {
      // ignore invalid URL
    }
  }

  return {
    type: 'page' as const,
    title,
    sourceUrl: baseUrl,
    downloadLinks: Array.from(downloadLinks).slice(0, 12),
    previewImages: Array.from(previewImages).slice(0, 8),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/import-skin-url', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!rawUrl) {
      res.status(400).json({ error: 'Please paste a skin download URL or website page URL.' });
      return;
    }

    try {
      const result = await safeFetchWithRedirects(rawUrl);

      if (isZipMagic(result.buffer)) {
        const dispMatch = result.contentDisposition.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i);
        const urlBase = path.posix.basename(new URL(result.finalUrl).pathname) || 'imported-skin.osk';
        const rawName = dispMatch ? decodeURIComponent(dispMatch[1]) : urlBase;
        const cleanName = rawName.replace(/\.(osk|zip)$/i, '').replace(/[^\w\s.\-()[\]]/g, '').trim() || 'Imported Skin';
        const extracted = await extractOskBuffer(result.buffer, cleanName);
        res.json(extracted);
        return;
      }

      if (result.contentType.includes('text/html') || result.buffer.subarray(0, 256).toString('utf8').toLowerCase().includes('<html')) {
        const html = result.buffer.subarray(0, 600_000).toString('utf8');
        const pageInfo = extractPageLinks(html, result.finalUrl);
        res.json(pageInfo);
        return;
      }

      res.status(422).json({
        error: 'The URL did not return an .osk/.zip archive or readable skin page. Try downloading the .osk file and dropping it into the local importer.',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to fetch remote skin URL.';
      const status = message.toLowerCase().includes('private') || message.toLowerCase().includes('local') || message.toLowerCase().includes('valid http')
        ? 400
        : 502;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/generate-theme', async (req, res) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 400) : '';
    if (!prompt) {
      res.status(400).json({ error: 'Describe a skin aesthetic or theme first.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'No Gemini API key is configured in Settings > Secrets.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You design cohesive, high-readability osu!standard skins for competitive and aesthetic players. Given a user vibe, return a balanced JSON skin recipe with clean high-contrast combo colors (avoid overly dark combo fills that vanish on dark backgrounds), matching slider track/border colors, cursor styling, hitcircle geometry, and hitsound tuning.',
        input: `Design an osu!standard skin theme for: "${prompt}".`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'Short stylish osu! skin name, 1 to 4 words.' },
              author: { type: 'string', description: 'Keep as SkinBench Studio.' },
              description: { type: 'string', description: 'One concise sentence explaining the visual mood and readability focus.' },
              hitcircleStyle: {
                type: 'string',
                enum: ['minimal-flat', 'double-ring', 'crisp-tech', 'soft-glow', 'ceramic-disk', 'neon-wire'],
              },
              cursorStyle: {
                type: 'string',
                enum: ['dot-ring', 'seoul-glow', 'crosshair', 'triangle', 'hollow-circle', 'diamond', 'dot-only'],
              },
              judgmentStyle: {
                type: 'string',
                enum: ['minimal', 'bold', 'blank-300'],
              },
              hitsoundPreset: {
                type: 'string',
                enum: ['clean-silent', 'seoul-soft', 'bubble-pop', 'feather-click', 'soft-pop', 'crisp-click', 'warm-wood', 'mechanical', 'synth-tick'],
              },
              comboColors: {
                type: 'array',
                items: { type: 'string', description: 'Hex color string like #F43F5E' },
                description: '3 to 4 readable combo colors.',
              },
              overlayColor: { type: 'string', description: 'Hex color for hitcircleoverlay ring, usually crisp white or tinted off-white.' },
              approachColor: { type: 'string', description: 'Hex color for approach circle or white.' },
              cursorColor: { type: 'string', description: 'High-visibility hex color for cursor.' },
              cursorBorderColor: { type: 'string', description: 'Hex color for cursor outline/ring.' },
              sliderTrackColor: { type: 'string', description: 'Dark muted hex color for slider track.' },
              sliderBorderColor: { type: 'string', description: 'Hex color for slider border.' },
              ringThickness: { type: 'number', description: 'Between 8 and 26 pixels.' },
              fillOpacity: { type: 'number', description: 'Between 0.15 and 0.9.' },
              cursorSize: { type: 'number', description: 'Between 0.6 and 1.35.' },
              numberScale: { type: 'number', description: 'Between 0.75 and 1.25.' },
              backdropKey: {
                type: 'string',
                enum: ['minimal-slate', 'kyoto-rain', 'sakura-dusk', 'alpine-dawn'],
              },
            },
            required: [
              'name',
              'description',
              'hitcircleStyle',
              'cursorStyle',
              'judgmentStyle',
              'hitsoundPreset',
              'comboColors',
              'overlayColor',
              'cursorColor',
              'cursorBorderColor',
              'sliderTrackColor',
              'sliderBorderColor',
              'ringThickness',
              'fillOpacity',
              'cursorSize',
              'numberScale',
              'backdropKey',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'The theme generator returned an empty response.' });
        return;
      }

      const recipe = JSON.parse(raw);
      res.json({ recipe });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Theme generation failed.';
      res.status(502).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
    decline: noop,
  };
}
export class ErrorOverlay extends HTMLElement {}
if (globalThis.customElements && !globalThis.customElements.get('vite-error-overlay')) {
  globalThis.customElements.define('vite-error-overlay', ErrorOverlay);
}
`);
    });

    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SkinBench server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
