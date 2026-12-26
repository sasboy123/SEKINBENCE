import React, { useMemo, useState } from 'react';
import { Download, RotateCcw, Upload, Play, EyeOff } from 'lucide-react';
import type { AssetSlot } from '../types/skin';
import { downloadSingleAsset } from '../lib/oskExport';
import { playHitsoundDataUrl } from '../lib/hitsounds';

interface AssetsViewProps {
  assets: Record<string, AssetSlot>;
  overrideKeys: Set<string>;
  onReplaceAsset: (key: string, file: File) => void;
  onBlankAsset: (key: string) => void;
  onRevertAsset: (key: string) => void;
}

const CATEGORIES: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'All Files' },
  { id: 'gameplay', label: 'Gameplay' },
  { id: 'cursor', label: 'Cursor' },
  { id: 'numbers', label: 'Digits' },
  { id: 'judgments', label: 'Judgments' },
  { id: 'effects', label: 'Effects & HUD' },
  { id: 'ranking', label: 'Ranking' },
  { id: 'audio', label: 'Hitsounds' },
  { id: 'background', label: 'Background' },
];

export const AssetsView: React.FC<AssetsViewProps> = ({
  assets,
  overrideKeys,
  onReplaceAsset,
  onBlankAsset,
  onRevertAsset,
}) => {
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(assets).filter((slot) => {
      if (category !== 'all' && slot.category !== category) return false;
      if (q && !slot.filename.toLowerCase().includes(q) && !slot.label.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [assets, category, query]);

  const customCount = overrideKeys.size;
  const totalCount = Object.keys(assets).length;

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-6 space-y-6">
      {/* Header & Summary */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">Skin Assets</h1>
          <p className="text-sm text-[#9AA3B5] mt-1">
            {totalCount} files ready for export · {customCount} custom or imported overrides · HD @2x generated automatically
          </p>
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter filename..."
          className="w-full md:w-64 bg-[#151821] border border-white/[0.09] focus:border-[#E11D64] rounded-lg px-3 py-2 text-sm text-white placeholder:text-[#667085] outline-none"
        />
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#151821] border border-white/[0.07] rounded-lg w-fit max-w-full overflow-x-auto">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              category === cat.id
                ? 'bg-[#E11D64] text-white'
                : 'text-[#9AA3B5] hover:text-white'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Asset Grid */}
      {list.length === 0 ? (
        <div className="py-16 text-center border border-white/[0.07] rounded-xl bg-[#151821]">
          <p className="text-sm text-[#9AA3B5]">No skin files match that filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {list.map((slot) => {
            const isOverridden = overrideKeys.has(slot.key);
            const isAudio = slot.category === 'audio';
            const isBlank = slot.source === 'blank';

            return (
              <div
                key={slot.key}
                className="flex flex-col bg-[#151821] border border-white/[0.08] rounded-xl overflow-hidden"
              >
                {/* Preview Surface */}
                <div
                  className={`relative h-36 flex items-center justify-center overflow-hidden ${
                    isAudio ? 'bg-[#10131A]' : 'checker-bg'
                  }`}
                >
                  {isAudio ? (
                    <button
                      type="button"
                      onClick={() => playHitsoundDataUrl(slot.dataUrl, 0.45)}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-white text-xs font-medium transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 text-[#E11D64]" />
                      Play WAV
                    </button>
                  ) : isBlank ? (
                    <span className="text-xs font-mono text-[#7E8799]">Transparent (blank)</span>
                  ) : (
                    <img
                      src={slot.dataUrl}
                      alt={slot.label}
                      referrerPolicy="no-referrer"
                      className={
                        slot.category === 'background'
                          ? 'w-full h-full object-cover'
                          : 'max-h-[82%] max-w-[82%] object-contain'
                      }
                    />
                  )}
                </div>

                {/* Metadata & Actions */}
                <div className="flex-1 flex flex-col justify-between p-3.5 gap-3 border-t border-white/[0.06]">
                  <div>
                    <div className="text-sm font-medium text-white truncate">{slot.label}</div>
                    <div className="text-[11px] font-mono text-[#8F98AA] truncate mt-0.5">
                      {slot.filename}
                    </div>
                    <div className="text-[11px] text-[#7E8799] mt-1 tabular-nums">
                      {isAudio
                        ? 'PCM 44.1kHz'
                        : `${slot.width}×${slot.height}`}
                      <span aria-hidden="true"> · </span>
                      <span className={isOverridden ? 'text-[#FDA4AF]' : ''}>
                        {slot.source === 'imported'
                          ? slot.sourceLabel || 'Imported'
                          : slot.source === 'uploaded'
                            ? 'Uploaded'
                            : slot.source === 'blank'
                              ? 'Blank'
                              : 'Generated'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pt-2 border-t border-white/[0.05]">
                    <label className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 text-xs font-medium rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-[#E5E9F0] cursor-pointer transition-colors whitespace-nowrap">
                      <Upload className="w-3 h-3" />
                      Replace
                      <input
                        type="file"
                        accept={isAudio ? 'audio/*' : 'image/png,image/jpeg,image/webp'}
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) onReplaceAsset(slot.key, f);
                          e.target.value = '';
                        }}
                      />
                    </label>

                    {!isAudio && slot.category !== 'background' && (
                      <button
                        type="button"
                        onClick={() => onBlankAsset(slot.key)}
                        className="p-1.5 rounded-md bg-white/[0.05] hover:bg-white/[0.11] text-[#9AA3B5] hover:text-white transition-colors cursor-pointer"
                        title="Set blank transparent PNG"
                        aria-label={`Blank ${slot.label}`}
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {isOverridden && (
                      <button
                        type="button"
                        onClick={() => onRevertAsset(slot.key)}
                        className="p-1.5 rounded-md bg-[#E11D64]/15 hover:bg-[#E11D64]/25 text-[#FDA4AF] transition-colors cursor-pointer"
                        title="Revert to generated asset"
                        aria-label={`Revert ${slot.label}`}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => downloadSingleAsset(slot)}
                      className="p-1.5 rounded-md bg-white/[0.05] hover:bg-white/[0.11] text-[#9AA3B5] hover:text-white transition-colors cursor-pointer"
                      title={`Download ${slot.filename}`}
                      aria-label={`Download ${slot.filename}`}
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
