import React, { useRef, useState } from 'react';
import {
  Upload,
  Globe,
  ExternalLink,
  Loader2,
  Check,
  Play,
  Palette,
  Layers,
  Copy,
} from 'lucide-react';
import type {
  ImportedSkinAsset,
  ImportedSkinPack,
  RemoteArchiveResult,
  RemotePageResult,
} from '../types/skin';
import { EXTERNAL_SKIN_DIRECTORIES } from '../lib/presets';
import { parseLocalOskFile } from '../lib/oskExport';
import { parseSkinIni } from '../lib/skinIni';
import { playHitsoundDataUrl } from '../lib/hitsounds';

interface ImportViewProps {
  activeKeys: Set<string>;
  importedPacks: ImportedSkinPack[];
  onPackLoaded: (pack: ImportedSkinPack) => void;
  onApplySingleAsset: (packName: string, asset: ImportedSkinAsset) => void;
  onApplyAllMatching: (pack: ImportedSkinPack) => number;
  onApplyPackConfig: (pack: ImportedSkinPack) => void;
  onOpenMixer?: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const ImportView: React.FC<ImportViewProps> = ({
  activeKeys,
  importedPacks,
  onPackLoaded,
  onApplySingleAsset,
  onApplyAllMatching,
  onApplyPackConfig,
  onOpenMixer,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [pageResult, setPageResult] = useState<RemotePageResult | null>(null);
  const [selectedPackId, setSelectedPackId] = useState<string | null>(importedPacks[0]?.id ?? null);
  const [showOnlyMatching, setShowOnlyMatching] = useState(true);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const selectedPack =
    importedPacks.find((p) => p.id === selectedPackId) || importedPacks[0] || null;

  const handleLocalFile = async (file: File) => {
    setLoading(true);
    setStatus(null);
    setPageResult(null);
    try {
      const pack = await parseLocalOskFile(file);
      onPackLoaded(pack);
      setSelectedPackId(pack.id);
      setStatus({
        type: 'ok',
        text: `Loaded "${pack.name}" with ${pack.assets.length} extracted assets. Pick individual elements below or apply matching assets all at once.`,
      });
    } catch {
      setStatus({
        type: 'err',
        text: 'Could not read that file. Make sure it is a valid .osk or .zip osu! skin archive.',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchRemoteUrl = async (targetUrl: string) => {
    const clean = targetUrl.trim();
    if (!clean) return;
    setLoading(true);
    setStatus(null);
    setPageResult(null);

    try {
      const res = await fetch('/api/import-skin-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: clean }),
      });
      const data = (await res.json()) as RemoteArchiveResult | RemotePageResult | { error: string };

      if (!res.ok || 'error' in data) {
        setStatus({
          type: 'err',
          text: ('error' in data && data.error) || 'Failed to fetch remote skin URL.',
        });
        return;
      }

      if (data.type === 'archive') {
        const parsedConfig = data.skinIni ? parseSkinIni(data.skinIni) : {};
        const pack: ImportedSkinPack = {
          id: `remote-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: parsedConfig.name || data.name,
          author: parsedConfig.author,
          sourceLabel: new URL(clean).hostname,
          skinIni: data.skinIni,
          assets: data.assets,
          parsedConfig,
        };
        onPackLoaded(pack);
        setSelectedPackId(pack.id);
        setStatus({
          type: 'ok',
          text: `Imported "${pack.name}" from ${pack.sourceLabel} (${pack.assets.length} extracted files).`,
        });
      } else {
        setPageResult(data);
        setStatus({
          type: 'info',
          text:
            data.downloadLinks.length > 0
              ? `Found ${data.downloadLinks.length} download link${data.downloadLinks.length === 1 ? '' : 's'} on "${data.title}". Click Import on a link or download the .osk and drop it here.`
              : `No direct .osk link was found on "${data.title}". Many sites serve downloads after a click — open the site, download the .osk, and drop it into the box above.`,
        });
      }
    } catch {
      setStatus({
        type: 'err',
        text: 'Network error while contacting the import service.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (url: string) => {
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 1600);
  };

  const visibleAssets = selectedPack
    ? selectedPack.assets.filter((a) => !showOnlyMatching || activeKeys.has(a.key))
    : [];

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-6 space-y-8">
      {/* Intro */}
      <div className="pb-5 border-b border-white/[0.08]">
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          Import & Remix Skin Assets
        </h1>
        <p className="text-sm text-[#9AA3B5] mt-1 max-w-2xl">
          Extract hitcircles, cursors, combo colors, and hitsounds from any <span className="font-mono text-white/85">.osk</span> pack downloaded from skins.osuck.net, osuskins.net, or other community archives, then cherry-pick elements straight into your live skin.
        </p>
      </div>

      {/* Importer Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Local .osk Drop Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) handleLocalFile(f);
          }}
          className={`flex flex-col items-center justify-center text-center p-8 rounded-xl border border-dashed transition-colors ${
            dragging
              ? 'border-[#E11D64] bg-[#E11D64]/10'
              : 'border-white/[0.16] bg-[#151821] hover:border-white/[0.28]'
          }`}
        >
          <div className="w-11 h-11 rounded-lg bg-white/[0.06] flex items-center justify-center mb-3">
            <Upload className="w-5 h-5 text-[#E11D64]" />
          </div>
          <h2 className="text-base font-semibold text-white">Drop an .osk or .zip file</h2>
          <p className="text-xs text-[#9AA3B5] mt-1 max-w-sm">
            Parsed directly in your browser with no file-size limit. Works with full packs from any osu! skin site.
          </p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
            className="mt-4 px-4 py-2 text-xs font-medium rounded-lg bg-[#E11D64] hover:bg-[#BE1252] text-white transition-colors disabled:opacity-50 cursor-pointer"
          >
            Choose .osk / .zip File
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".osk,.zip"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleLocalFile(f);
              e.target.value = '';
            }}
          />
        </div>

        {/* Remote URL Importer */}
        <div className="flex flex-col justify-between p-6 rounded-xl border border-white/[0.08] bg-[#151821]">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-white font-semibold text-base">
              <Globe className="w-4 h-4 text-[#E11D64]" />
              Fetch from URL or Skin Page
            </div>
            <p className="text-xs text-[#9AA3B5] leading-relaxed">
              Paste a direct <span className="font-mono text-white/80">.osk</span> / <span className="font-mono text-white/80">.zip</span> link (up to 28 MB) or a skin page URL from <span className="font-mono text-white/80">skins.osuck.net</span> or <span className="font-mono text-white/80">osuskins.net</span> to scan for downloadable packs.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchRemoteUrl(urlInput);
            }}
            className="mt-5 flex flex-col sm:flex-row gap-2"
          >
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://skins.osuck.net/..."
              className="flex-1 min-w-0 bg-[#0E1015] border border-white/[0.1] focus:border-[#E11D64] rounded-lg px-3 py-2 text-sm text-white placeholder:text-[#667085] outline-none"
            />
            <button
              type="submit"
              disabled={loading || !urlInput.trim()}
              className="flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-white text-[#0E1015] hover:bg-white/90 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              Fetch Skin
            </button>
          </form>

          {status && (
            <p
              className={`mt-3 text-xs leading-relaxed ${
                status.type === 'err'
                  ? 'text-[#FDA4AF]'
                  : status.type === 'ok'
                    ? 'text-[#86EFAC]'
                    : 'text-[#CBD5E1]'
              }`}
            >
              {status.text}
            </p>
          )}
        </div>
      </div>

      {/* Discovered Download Links from Scanned HTML Page */}
      {pageResult && (
        <section className="p-5 rounded-xl border border-white/[0.08] bg-[#151821] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white">{pageResult.title}</h2>
              <div className="text-xs text-[#8F98AA] font-mono truncate max-w-2xl mt-0.5">
                {pageResult.sourceUrl}
              </div>
            </div>
            <a
              href={pageResult.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-white/[0.1] text-[#E5E9F0] hover:bg-white/[0.06] whitespace-nowrap shrink-0"
            >
              Open Page
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {pageResult.downloadLinks.length > 0 ? (
            <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
              {pageResult.downloadLinks.map((link) => (
                <div
                  key={link}
                  className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                >
                  <span className="text-xs font-mono text-[#CBD5E1] truncate max-w-[70%]">
                    {link}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => fetchRemoteUrl(link)}
                      className="px-3 py-1 text-xs font-medium rounded-md bg-[#E11D64] hover:bg-[#BE1252] text-white cursor-pointer"
                    >
                      Import
                    </button>
                    <a
                      href={link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 text-xs text-[#9AA3B5] hover:text-white border border-white/[0.08] rounded-md"
                    >
                      Download
                    </a>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#9AA3B5] border-t border-white/[0.06] pt-3">
              No direct archive link detected in static HTML. Download the skin directly from the website and drop the <span className="font-mono">.osk</span> file into the drop zone above.
            </p>
          )}
        </section>
      )}

      {/* Extracted Asset Mixer */}
      {selectedPack && (
        <section className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-white/[0.08]">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-white">{selectedPack.name}</h2>
                {importedPacks.length > 1 && (
                  <select
                    value={selectedPack.id}
                    onChange={(e) => setSelectedPackId(e.target.value)}
                    className="bg-[#151821] border border-white/[0.1] rounded-md px-2 py-1 text-xs text-white"
                  >
                    {importedPacks.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div className="text-xs text-[#8F98AA]">
                Source: {selectedPack.sourceLabel}
                {selectedPack.author ? ` · Author: ${selectedPack.author}` : ''}
                {` · ${selectedPack.assets.length} extracted assets`}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowOnlyMatching((v) => !v)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  showOnlyMatching
                    ? 'border-[#E11D64] bg-[#E11D64]/12 text-[#FDA4AF]'
                    : 'border-white/[0.1] text-[#9AA3B5] hover:text-white'
                }`}
              >
                {showOnlyMatching ? 'Showing Compatible Slots' : 'Showing All Files'}
              </button>

              {selectedPack.parsedConfig?.comboColors?.length ? (
                <button
                  type="button"
                  onClick={() => {
                    onApplyPackConfig(selectedPack);
                    setStatus({
                      type: 'ok',
                      text: `Applied combo colors and skin.ini metadata from "${selectedPack.name}".`,
                    });
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-white whitespace-nowrap cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5" />
                  Copy Colors & INI
                </button>
              ) : null}

              {onOpenMixer && (
                <button
                  type="button"
                  onClick={onOpenMixer}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-white/[0.12] bg-[#0E1015] hover:border-white/[0.24] text-white whitespace-nowrap cursor-pointer"
                >
                  Open in Mixer
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const n = onApplyAllMatching(selectedPack);
                  setStatus({
                    type: 'ok',
                    text: `Imported ${n} matching assets from "${selectedPack.name}" into your active skin.`,
                  });
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#E11D64] hover:bg-[#BE1252] text-white whitespace-nowrap cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                Apply All Matching
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {visibleAssets.map((asset) => {
              const compatible = activeKeys.has(asset.key);
              const isAudio = asset.mimeType.startsWith('audio/');
              return (
                <div
                  key={`${selectedPack.id}-${asset.filename}`}
                  className="flex flex-col bg-[#151821] border border-white/[0.08] rounded-xl overflow-hidden"
                >
                  <div
                    className={`h-24 flex items-center justify-center overflow-hidden ${
                      isAudio ? 'bg-[#10131A]' : 'checker-bg'
                    }`}
                  >
                    {isAudio ? (
                      <button
                        type="button"
                        onClick={() => playHitsoundDataUrl(asset.dataUrl, 0.45)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/[0.08] hover:bg-white/[0.14] text-xs text-white cursor-pointer"
                      >
                        <Play className="w-3 h-3 text-[#E11D64]" />
                        Play
                      </button>
                    ) : (
                      <img
                        src={asset.dataUrl}
                        alt={asset.filename}
                        referrerPolicy="no-referrer"
                        className="max-h-[78%] max-w-[82%] object-contain"
                      />
                    )}
                  </div>
                  <div className="p-2.5 flex-1 flex flex-col justify-between gap-2 border-t border-white/[0.06]">
                    <div>
                      <div className="text-[11px] font-mono text-white truncate">{asset.filename}</div>
                      <div className="text-[10px] text-[#7E8799] tabular-nums mt-0.5">
                        {formatBytes(asset.size)}
                        {asset.isHd ? ' · @2x' : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!compatible}
                      onClick={() => {
                        onApplySingleAsset(selectedPack.name, asset);
                        setStatus({
                          type: 'ok',
                          text: `Replaced "${asset.key}" with ${asset.filename} from ${selectedPack.name}.`,
                        });
                      }}
                      className="w-full py-1.5 text-[11px] font-medium rounded-md bg-white/[0.08] hover:bg-[#E11D64] text-white disabled:opacity-35 disabled:hover:bg-white/[0.08] transition-colors cursor-pointer"
                    >
                      {compatible ? 'Use in Skin' : 'Unmapped File'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Curated External Skin Websites */}
      <section className="space-y-4 pt-2">
        <div className="pb-3 border-b border-white/[0.08]">
          <h2 className="text-lg font-semibold text-white">Skin Websites to Source Assets</h2>
          <p className="text-xs text-[#9AA3B5] mt-1">
            Download any <span className="font-mono">.osk</span> skin from these community archives, then drop it above or paste its URL to extract individual elements.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {EXTERNAL_SKIN_DIRECTORIES.map((site) => (
            <div
              key={site.id}
              className="flex flex-col justify-between p-5 rounded-xl bg-[#151821] border border-white/[0.08] gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-white">{site.name}</h3>
                  <span className="text-xs font-mono text-[#8F98AA]">{site.domain}</span>
                </div>
                <p className="text-sm text-[#9AA3B5] mt-2 leading-relaxed">{site.description}</p>
                <div className="text-xs text-[#7E8799] mt-2">Best for: {site.bestFor}</div>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-white/[0.06]">
                <a
                  href={site.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-white transition-colors whitespace-nowrap"
                >
                  Browse Site
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(site.url)}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-white/[0.08] text-[#9AA3B5] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copiedUrl === site.url ? <Check className="w-3.5 h-3.5 text-[#86EFAC]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedUrl === site.url ? 'Copied' : 'Copy URL'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
