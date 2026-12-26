import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Upload,
  Shuffle,
  Play,
  EyeOff,
  RotateCcw,
  X,
} from 'lucide-react';
import type {
  AssetSlot,
  ImportedSkinPack,
  MixerCategoryId,
  PreviewSettings,
  SkinConfig,
} from '../types/skin';
import {
  MIXER_CATEGORIES,
  buildAllRemixSources,
  countAvailableForCategory,
  countAvailableForKeys,
  type MixerCategoryDef,
  type RemixSource,
} from '../lib/mixer';
import { parseLocalOskFile } from '../lib/oskExport';
import { HITSOUND_GROUPS, playHitsoundDataUrl } from '../lib/hitsounds';
import { OsuPreviewCanvas } from './OsuPreviewCanvas';

interface MixerViewProps {
  config: SkinConfig;
  assets: Record<string, AssetSlot>;
  importedPacks: ImportedSkinPack[];
  categorySourceIds: Record<MixerCategoryId, string>;
  previewSettings: PreviewSettings;
  onChangePreviewSettings: (patch: Partial<PreviewSettings>) => void;
  onPackLoaded: (pack: ImportedSkinPack) => void;
  onRemovePack: (packId: string) => void;
  onSwapCategory: (categoryId: MixerCategoryId, source: RemixSource) => void;
  onSwapSubGroup: (categoryId: MixerCategoryId, groupLabel: string, assetKeys: string[], source: RemixSource) => void;
  onSwapSingleSubAsset: (categoryId: MixerCategoryId, assetKey: string, source: RemixSource) => void;
  onSwapAllFromSource: (source: RemixSource) => void;
  onRandomizeMix: (sources: RemixSource[]) => void;
  onBlankAsset: (key: string) => void;
  onRevertAsset: (key: string) => void;
  onUpdateConfig: (patch: Partial<SkinConfig>) => void;
  onNotify: (msg: string) => void;
}

export const MixerView: React.FC<MixerViewProps> = ({
  config,
  assets,
  importedPacks,
  categorySourceIds,
  previewSettings,
  onChangePreviewSettings,
  onPackLoaded,
  onRemovePack,
  onSwapCategory,
  onSwapSubGroup,
  onSwapSingleSubAsset,
  onSwapAllFromSource,
  onRandomizeMix,
  onBlankAsset,
  onRevertAsset,
  onUpdateConfig,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [expanded, setExpanded] = useState<Set<MixerCategoryId>>(() => new Set(['hitsounds']));
  const [expandedSoundGroups, setExpandedSoundGroups] = useState<Set<string>>(() => new Set(['normal']));
  const [baseSourceId, setBaseSourceId] = useState('');
  const [loadingPack, setLoadingPack] = useState(false);

  const toggleSoundGroup = (groupId: string) => {
    setExpandedSoundGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  };

  const sources = useMemo(() => buildAllRemixSources(importedPacks), [importedPacks]);
  const sourceById = useMemo(() => {
    const map = new Map<string, RemixSource>();
    for (const s of sources) map.set(s.id, s);
    return map;
  }, [sources]);

  const toggleExpand = (id: MixerCategoryId) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleLoadLocalOsk = async (file: File) => {
    setLoadingPack(true);
    try {
      const pack = await parseLocalOskFile(file);
      onPackLoaded(pack);
      onNotify(`Added "${pack.name}" (${pack.assets.length} files) to mixer sources.`);
    } catch {
      onNotify('Could not read that archive. Choose a valid .osk or .zip skin file.');
    } finally {
      setLoadingPack(false);
    }
  };

  const renderCategoryPreview = (cat: MixerCategoryDef) => {
    if (cat.id === 'colors') {
      return (
        <div className="flex items-center gap-1.5">
          {config.comboColors.slice(0, 6).map((hex, i) => (
            <span
              key={i}
              title={`Combo ${i + 1}: ${hex}`}
              className="w-5 h-5 rounded-full border border-white/20 shrink-0"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      );
    }

    if (cat.id === 'hitsounds') {
      const primary = assets['normal-hitnormal'];
      return (
        <button
          type="button"
          onClick={() => primary?.dataUrl && playHitsoundDataUrl(primary.dataUrl, 0.45)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-xs text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          <Play className="w-3 h-3 text-[#E11D64]" />
          Preview
        </button>
      );
    }

    const previewKeys = cat.id === 'numbers' ? ['default-1', 'default-2', 'default-3'] : cat.assetKeys.slice(0, 4);

    return (
      <div className="flex items-center gap-1.5">
        {previewKeys.map((key) => {
          const slot = assets[key];
          if (!slot || !slot.dataUrl) {
            return (
              <div
                key={key}
                className="w-8 h-8 rounded border border-dashed border-white/[0.12] bg-[#0E1015] shrink-0"
              />
            );
          }
          if (slot.source === 'blank') {
            return (
              <div
                key={key}
                title={`${slot.filename} (blank)`}
                className="w-8 h-8 rounded checker-bg border border-white/[0.08] flex items-center justify-center text-[9px] font-mono text-[#7E8799] shrink-0"
              >
                —
              </div>
            );
          }
          return (
            <div
              key={key}
              title={slot.filename}
              className={`w-8 h-8 rounded border border-white/[0.08] flex items-center justify-center overflow-hidden shrink-0 ${
                cat.id === 'background' ? 'w-14 bg-[#0E1015]' : 'checker-bg'
              }`}
            >
              <img
                src={slot.dataUrl}
                alt={slot.label}
                referrerPolicy="no-referrer"
                className={
                  cat.id === 'background'
                    ? 'w-full h-full object-cover'
                    : 'max-w-[85%] max-h-[85%] object-contain'
                }
              />
            </div>
          );
        })}
      </div>
    );
  };

  const renderQuickModifiers = (catId: MixerCategoryId) => {
    if (catId === 'hitcircles') {
      return (
        <div className="flex flex-wrap items-center gap-4 px-3 py-2 text-xs text-[#B5BCCB] border-b border-white/[0.05] bg-[#10131A]/70">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.useComboApproachColor}
              onChange={(e) => onUpdateConfig({ useComboApproachColor: e.target.checked })}
              className="accent-[#E11D64] w-3.5 h-3.5"
            />
            Tint approach circle
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.followPointsEnabled}
              onChange={(e) => onUpdateConfig({ followPointsEnabled: e.target.checked })}
              className="accent-[#E11D64] w-3.5 h-3.5"
            />
            Follow points
          </label>
        </div>
      );
    }
    if (catId === 'cursor') {
      return (
        <div className="flex flex-wrap items-center gap-4 px-3 py-2 text-xs text-[#B5BCCB] border-b border-white/[0.05] bg-[#10131A]/70">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.cursorTrailEnabled}
              onChange={(e) => onUpdateConfig({ cursorTrailEnabled: e.target.checked })}
              className="accent-[#E11D64] w-3.5 h-3.5"
            />
            Trail
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.cursorExpand}
              onChange={(e) => onUpdateConfig({ cursorExpand: e.target.checked })}
              className="accent-[#E11D64] w-3.5 h-3.5"
            />
            Expand on tap
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.cursorRotate}
              onChange={(e) => onUpdateConfig({ cursorRotate: e.target.checked })}
              className="accent-[#E11D64] w-3.5 h-3.5"
            />
            Rotate
          </label>
        </div>
      );
    }
    if (catId === 'sliders') {
      return (
        <div className="flex flex-wrap items-center gap-4 px-3 py-2 text-xs text-[#B5BCCB] border-b border-white/[0.05] bg-[#10131A]/70">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.showSliderEndCircle}
              onChange={(e) => onUpdateConfig({ showSliderEndCircle: e.target.checked })}
              className="accent-[#E11D64] w-3.5 h-3.5"
            />
            Show slider end circle
          </label>
        </div>
      );
    }
    if (catId === 'judgments') {
      return (
        <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 text-xs text-[#B5BCCB] border-b border-white/[0.05] bg-[#10131A]/70">
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.hide300}
                onChange={(e) =>
                  onUpdateConfig(
                    !e.target.checked && config.judgmentStyle === 'blank-300'
                      ? { hide300: false, judgmentStyle: 'minimal' }
                      : { hide300: e.target.checked }
                  )
                }
                className="accent-[#E11D64] w-3.5 h-3.5"
              />
              Hide hit300
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.hideGekiKatu}
                onChange={(e) => onUpdateConfig({ hideGekiKatu: e.target.checked })}
                className="accent-[#E11D64] w-3.5 h-3.5"
              />
              Hide geki/katu kanji
            </label>
          </div>
          <button
            type="button"
            onClick={() => {
              onUpdateConfig({ hide300: true });
              onBlankAsset('hit300');
            }}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.07] hover:bg-white/[0.13] text-white cursor-pointer"
          >
            <EyeOff className="w-3 h-3" />
            Blank hit300
          </button>
        </div>
      );
    }
    if (catId === 'hitsounds') {
      return (
        <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 text-xs text-[#B5BCCB] border-b border-white/[0.05] bg-[#10131A]/70">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.muteExtraHitsounds || config.hitsoundPreset === 'clean-silent'}
              onChange={(e) =>
                onUpdateConfig(
                  !e.target.checked && config.hitsoundPreset === 'clean-silent'
                    ? { muteExtraHitsounds: false, hitsoundPreset: 'seoul-soft' }
                    : { muteExtraHitsounds: e.target.checked }
                )
              }
              className="accent-[#E11D64] w-3.5 h-3.5"
            />
            Mute extra hitsounds (13 silent WAVs)
          </label>
          <span className="text-[10px] font-mono text-[#7E8799]">
            claps · finishes · whistles · slides · nightcore
          </span>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[540px_minmax(0,1fr)] gap-4 p-4 xl:h-[calc(100vh-3.5rem)]">
      {/* Left: OsuSkinMixer Category Stack */}
      <section className="flex flex-col min-h-0 bg-[#151821] border border-white/[0.08] rounded-xl overflow-hidden">
        {/* Mixer Header */}
        <div className="p-4 border-b border-white/[0.07] space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-base font-semibold tracking-tight text-white">Element Mixer</h1>
              <p className="text-xs text-[#9AA3B5] mt-0.5">
                Swap whole skin aspects from presets or imported .osk packs, or expand any row to mix individual files.
              </p>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={loadingPack}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#E11D64] hover:bg-[#BE1252] disabled:opacity-50 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              {loadingPack ? 'Loading...' : 'Add .osk'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".osk,.zip"
              multiple
              className="hidden"
              onChange={async (e) => {
                const files = Array.from(e.target.files || []);
                for (const f of files) {
                  await handleLoadLocalOsk(f);
                }
                e.target.value = '';
              }}
            />
          </div>

          {/* Bulk Base & Randomize Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Set all elements from a base skin"
              value={baseSourceId}
              onChange={(e) => {
                const id = e.target.value;
                setBaseSourceId('');
                const found = sourceById.get(id);
                if (found) onSwapAllFromSource(found);
              }}
              className="flex-1 min-w-[180px] bg-[#0E1015] border border-white/[0.09] focus:border-[#E11D64] rounded-lg px-2.5 py-1.5 text-xs text-white outline-none cursor-pointer"
            >
              <option value="">Set all elements from skin...</option>
              {importedPacks.length > 0 && (
                <optgroup label="Imported Skins">
                  {sources
                    .filter((s) => s.kind === 'imported')
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                </optgroup>
              )}
              <optgroup label="Built-in Presets">
                {sources
                  .filter((s) => s.kind === 'preset')
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
              </optgroup>
            </select>

            <button
              type="button"
              onClick={() => onRandomizeMix(sources)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-white/[0.1] bg-[#0E1015] hover:border-white/[0.22] text-[#E5E9F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Random Mix
            </button>
          </div>

          {/* Imported Sources List (Unboxed metadata style) */}
          {importedPacks.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px] text-[#9AA3B5]">
              <span className="text-[#7E8799]">Imported:</span>
              {importedPacks.map((pack) => (
                <span key={pack.id} className="inline-flex items-center gap-1 text-white/90">
                  <span className="truncate max-w-[140px]">{pack.name}</span>
                  <button
                    type="button"
                    onClick={() => onRemovePack(pack.id)}
                    aria-label={`Remove ${pack.name}`}
                    className="text-[#7E8799] hover:text-[#FDA4AF] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Scrollable Element Categories */}
        <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06]">
          {MIXER_CATEGORIES.map((cat) => {
            const isOpen = expanded.has(cat.id);
            const activeSourceId = categorySourceIds[cat.id] || 'custom';
            const canExpand = cat.assetKeys.length > 0 || cat.id === 'hitcircles' || cat.id === 'cursor' || cat.id === 'judgments';
            const activeLabel =
              activeSourceId === 'custom'
                ? 'Custom'
                : activeSourceId === 'mixed'
                  ? 'Mixed'
                  : sourceById.get(activeSourceId)?.label || 'Custom';

            return (
              <div key={cat.id} className="bg-[#151821]">
                {/* Category Header Row */}
                <div className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => canExpand && toggleExpand(cat.id)}
                      className={`flex items-start gap-2 text-left min-w-0 flex-1 ${
                        canExpand ? 'cursor-pointer group' : 'cursor-default'
                      }`}
                    >
                      {canExpand ? (
                        <span className="mt-0.5 text-[#7E8799] group-hover:text-white shrink-0">
                          {isOpen ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </span>
                      ) : (
                        <span className="w-4 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-white flex items-center gap-2">
                          <span className="truncate">{cat.label}</span>
                          <span className="text-[11px] font-normal text-[#8F98AA] whitespace-nowrap">
                            · {activeLabel}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#7E8799] mt-0.5 truncate">
                          {cat.description}
                        </div>
                      </div>
                    </button>

                    {/* Whole-Aspect Skin Dropdown */}
                    <select
                      aria-label={`Choose skin source for ${cat.label}`}
                      value={sourceById.has(activeSourceId) ? activeSourceId : ''}
                      onChange={(e) => {
                        const found = sourceById.get(e.target.value);
                        if (found) onSwapCategory(cat.id, found);
                      }}
                      className="w-[170px] shrink-0 bg-[#0E1015] border border-white/[0.09] focus:border-[#E11D64] rounded-lg px-2 py-1.5 text-xs text-white outline-none cursor-pointer"
                    >
                      <option value="" disabled>
                        {activeLabel === 'Mixed' ? 'Mixed (sub-files)' : 'Swap skin...'}
                      </option>
                      {importedPacks.length > 0 && (
                        <optgroup label="Imported Skins">
                          {sources
                            .filter((s) => s.kind === 'imported')
                            .map((s) => {
                              const stats = countAvailableForCategory(s, cat);
                              return (
                                <option
                                  key={s.id}
                                  value={s.id}
                                  disabled={stats.available === 0}
                                >
                                  {s.label} ({stats.available}/{stats.total})
                                </option>
                              );
                            })}
                        </optgroup>
                      )}
                      <optgroup label="Built-in Presets">
                        {sources
                          .filter((s) => s.kind === 'preset')
                          .map((s) => {
                            const stats = countAvailableForCategory(s, cat);
                            return (
                              <option
                                key={s.id}
                                value={s.id}
                                disabled={stats.available === 0}
                              >
                                {s.label}
                              </option>
                            );
                          })}
                      </optgroup>
                    </select>
                  </div>

                  {/* Mini Preview Row */}
                  <div className="pl-6">{renderCategoryPreview(cat)}</div>
                </div>

                {/* Expanded Sub-Elements & Quick Modifiers */}
                {isOpen && (
                  <div className="border-t border-white/[0.05] bg-[#10131A]/50">
                    {renderQuickModifiers(cat.id)}
                    {cat.id === 'hitsounds' ? (
                      <div className="divide-y divide-white/[0.05]">
                        {HITSOUND_GROUPS.map((group) => {
                          const groupOpen = expandedSoundGroups.has(group.id);
                          const groupKeys = group.items.map((it) => it.key);
                          const sourceLabels = Array.from(
                            new Set(
                              groupKeys.map((k) => {
                                const sl = assets[k];
                                if (!sl || sl.source === 'generated') return 'Generated';
                                return sl.sourceLabel || 'Imported';
                              })
                            )
                          );
                          const groupSourceText =
                            sourceLabels.length === 1
                              ? sourceLabels[0] === 'Generated'
                                ? 'Unchanged'
                                : sourceLabels[0]
                              : 'Mixed';

                          return (
                            <div key={group.id}>
                              {/* Sub-group header: Normal / Soft / Drum / Spinner / Nightcore beats */}
                              <div className="flex items-center justify-between gap-2 pl-7 pr-3.5 py-2.5 bg-[#12151E]/80">
                                <button
                                  type="button"
                                  onClick={() => toggleSoundGroup(group.id)}
                                  className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer group"
                                >
                                  <span className="text-[#7E8799] group-hover:text-white shrink-0">
                                    {groupOpen ? (
                                      <ChevronDown className="w-3.5 h-3.5" />
                                    ) : (
                                      <ChevronRight className="w-3.5 h-3.5" />
                                    )}
                                  </span>
                                  <span className="text-xs font-semibold text-white truncate">
                                    {group.label}
                                  </span>
                                  <span className="text-[11px] text-[#7E8799] whitespace-nowrap">
                                    · {group.items.length} · {groupSourceText}
                                  </span>
                                </button>

                                <select
                                  aria-label={`Swap entire ${group.label} hitsound set`}
                                  defaultValue=""
                                  onChange={(e) => {
                                    const found = sourceById.get(e.target.value);
                                    if (found) onSwapSubGroup('hitsounds', group.label, groupKeys, found);
                                    e.target.value = '';
                                  }}
                                  className="w-[154px] shrink-0 bg-[#0E1015] border border-white/[0.09] focus:border-[#E11D64] rounded-md px-2 py-1 text-[11px] text-[#E5E9F0] outline-none cursor-pointer"
                                >
                                  <option value="" disabled>
                                    Swap {group.label.toLowerCase()}...
                                  </option>
                                  {importedPacks.length > 0 && (
                                    <optgroup label="Imported Skins">
                                      {sources
                                        .filter((s) => s.kind === 'imported')
                                        .map((s) => {
                                          const st = countAvailableForKeys(s, groupKeys);
                                          return (
                                            <option key={s.id} value={s.id} disabled={st.available === 0}>
                                              {s.label} ({st.available}/{st.total})
                                            </option>
                                          );
                                        })}
                                    </optgroup>
                                  )}
                                  <optgroup label="Built-in Presets">
                                    {sources
                                      .filter((s) => s.kind === 'preset')
                                      .map((s) => {
                                        const st = countAvailableForKeys(s, groupKeys);
                                        return (
                                          <option key={s.id} value={s.id} disabled={st.available === 0}>
                                            {s.label}
                                          </option>
                                        );
                                      })}
                                  </optgroup>
                                </select>
                              </div>

                              {/* Individual samples inside sub-group */}
                              {groupOpen && (
                                <div className="divide-y divide-white/[0.04] bg-[#0D1016]/60">
                                  {group.items.map((item) => {
                                    const slot = assets[item.key];
                                    return (
                                      <div
                                        key={item.key}
                                        className="flex items-center justify-between gap-2 pl-12 pr-3.5 py-2"
                                      >
                                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                          <button
                                            type="button"
                                            onClick={() => slot?.dataUrl && playHitsoundDataUrl(slot.dataUrl, 0.45)}
                                            className="w-7 h-7 rounded bg-white/[0.06] hover:bg-white/[0.13] flex items-center justify-center shrink-0 cursor-pointer"
                                            aria-label={`Play ${group.label} ${item.label}`}
                                          >
                                            <Play className="w-3 h-3 text-[#E11D64]" />
                                          </button>
                                          <div className="min-w-0">
                                            <div className="text-xs text-white/95 truncate">{item.label}</div>
                                            <div className="text-[10px] font-mono text-[#7E8799] truncate">
                                              {item.key}.wav
                                              {slot && slot.source !== 'generated' && slot.sourceLabel
                                                ? ` · ${slot.sourceLabel}`
                                                : ''}
                                            </div>
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-1.5 shrink-0">
                                          <select
                                            aria-label={`Source for ${item.key}`}
                                            defaultValue=""
                                            onChange={(e) => {
                                              const found = sourceById.get(e.target.value);
                                              if (found) onSwapSingleSubAsset('hitsounds', item.key, found);
                                              e.target.value = '';
                                            }}
                                            className="w-[126px] bg-[#0E1015] border border-white/[0.08] focus:border-[#E11D64] rounded-md px-2 py-1 text-[11px] text-[#D1D6E2] outline-none cursor-pointer"
                                          >
                                            <option value="" disabled>
                                              Swap file...
                                            </option>
                                            {sources.map((s) => (
                                              <option key={s.id} value={s.id} disabled={!s.assets[item.key]?.dataUrl}>
                                                {s.label}
                                              </option>
                                            ))}
                                          </select>

                                          {slot &&
                                            slot.source !== 'generated' &&
                                            slot.sourceLabel !== 'Silent WAV' && (
                                            <button
                                              type="button"
                                              onClick={() => onRevertAsset(item.key)}
                                              title={`Revert ${item.key}`}
                                              aria-label={`Revert ${item.key}`}
                                              className="p-1 rounded hover:bg-[#E11D64]/20 text-[#FDA4AF] cursor-pointer"
                                            >
                                              <RotateCcw className="w-3.5 h-3.5" />
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : cat.assetKeys.length > 0 ? (
                      <div className="divide-y divide-white/[0.04]">
                        {cat.assetKeys.map((key) => {
                          const slot = assets[key];
                          return (
                            <div
                              key={key}
                              className="flex items-center justify-between gap-2 pl-9 pr-3.5 py-2"
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <div className="w-7 h-7 rounded checker-bg border border-white/[0.07] flex items-center justify-center overflow-hidden shrink-0">
                                  {slot?.dataUrl && slot.source !== 'blank' ? (
                                    <img
                                      src={slot.dataUrl}
                                      alt={key}
                                      referrerPolicy="no-referrer"
                                      className={
                                        cat.id === 'background'
                                          ? 'w-full h-full object-cover'
                                          : 'max-w-[85%] max-h-[85%] object-contain'
                                      }
                                    />
                                  ) : (
                                    <span className="text-[8px] font-mono text-[#6B7280]">—</span>
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-mono text-white/90 truncate">{key}</div>
                                  <div className="text-[10px] text-[#7E8799] truncate">
                                    {slot?.source === 'imported'
                                      ? slot.sourceLabel || 'Imported'
                                      : slot?.source === 'uploaded'
                                        ? slot.sourceLabel || 'Uploaded'
                                        : slot?.source === 'blank'
                                          ? 'Blank PNG'
                                          : 'Generated'}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <select
                                  aria-label={`Source for ${key}`}
                                  defaultValue=""
                                  onChange={(e) => {
                                    const found = sourceById.get(e.target.value);
                                    if (found) onSwapSingleSubAsset(cat.id, key, found);
                                    e.target.value = '';
                                  }}
                                  className="w-[126px] bg-[#0E1015] border border-white/[0.08] focus:border-[#E11D64] rounded-md px-2 py-1 text-[11px] text-[#D1D6E2] outline-none cursor-pointer"
                                >
                                  <option value="" disabled>
                                    Swap file...
                                  </option>
                                  {sources.map((s) => {
                                    const hasFile = Boolean(s.assets[key]?.dataUrl);
                                    return (
                                      <option key={s.id} value={s.id} disabled={!hasFile}>
                                        {s.label}
                                      </option>
                                    );
                                  })}
                                </select>

                                {cat.id !== 'background' && (
                                  <button
                                    type="button"
                                    onClick={() => onBlankAsset(key)}
                                    title={`Blank ${key}`}
                                    aria-label={`Blank ${key}`}
                                    className="p-1 rounded hover:bg-white/[0.08] text-[#7E8799] hover:text-white cursor-pointer"
                                  >
                                    <EyeOff className="w-3.5 h-3.5" />
                                  </button>
                                )}

                                {slot && slot.source !== 'generated' && (
                                  <button
                                    type="button"
                                    onClick={() => onRevertAsset(key)}
                                    title={`Revert ${key}`}
                                    aria-label={`Revert ${key}`}
                                    className="p-1 rounded hover:bg-[#E11D64]/20 text-[#FDA4AF] cursor-pointer"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Right: Live Real-Time Gameplay Preview */}
      <div className="min-h-[500px] xl:min-h-0 h-full">
        <OsuPreviewCanvas
          config={config}
          assets={assets}
          settings={previewSettings}
          onChangeSettings={onChangePreviewSettings}
        />
      </div>
    </div>
  );
};
