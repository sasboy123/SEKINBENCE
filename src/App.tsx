import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import type {
  AppTab,
  AssetSlot,
  CursorStyle,
  HitcircleStyle,
  HitsoundPreset,
  ImportedSkinAsset,
  ImportedSkinPack,
  MixerCategoryId,
  PreviewSettings,
  SkinConfig,
} from './types/skin';
import { SKIN_PRESETS } from './lib/presets';
import { createBlankPng, generateAllSkinAssets } from './lib/assetGenerator';
import { exportOskArchive } from './lib/oskExport';
import {
  MIXER_CATEGORIES,
  countAvailableForCategory,
  extractCategoryConfigPatch,
  type RemixSource,
} from './lib/mixer';
import { OsuPreviewCanvas } from './components/OsuPreviewCanvas';
import { ControlSidebar } from './components/ControlSidebar';
import { MixerView } from './components/MixerView';
import { HitsoundGeneratorView } from './components/HitsoundGeneratorView';
import { AssetsView } from './components/AssetsView';
import { ImportView } from './components/ImportView';
import { SkinIniView } from './components/SkinIniView';

const STORAGE_KEY = 'skinbench_config_v1';

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = s / 100;
  const lig = l / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r = 0,
    g = 0,
    b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function loadInitialConfig(): SkinConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SkinConfig>;
      return { ...SKIN_PRESETS[0].config, ...parsed };
    }
  } catch {
    // ignore storage errors
  }
  return { ...SKIN_PRESETS[0].config };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

function getImageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = dataUrl;
  });
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'studio', label: 'Studio' },
  { id: 'mixer', label: 'Mixer' },
  { id: 'hitsounds', label: 'Hitsounds' },
  { id: 'assets', label: 'Assets' },
  { id: 'import', label: 'Import' },
  { id: 'ini', label: 'skin.ini' },
];

const INITIAL_CATEGORY_SOURCES: Record<MixerCategoryId, string> = {
  hitcircles: `preset:${SKIN_PRESETS[0].id}`,
  colors: `preset:${SKIN_PRESETS[0].id}`,
  numbers: `preset:${SKIN_PRESETS[0].id}`,
  cursor: `preset:${SKIN_PRESETS[0].id}`,
  sliders: `preset:${SKIN_PRESETS[0].id}`,
  judgments: `preset:${SKIN_PRESETS[0].id}`,
  hitsounds: `preset:${SKIN_PRESETS[0].id}`,
  ranking: `preset:${SKIN_PRESETS[0].id}`,
  background: `preset:${SKIN_PRESETS[0].id}`,
};

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('studio');
  const [config, setConfig] = useState<SkinConfig>(loadInitialConfig);
  const [overrides, setOverrides] = useState<Record<string, AssetSlot>>({});
  const [importedPacks, setImportedPacks] = useState<ImportedSkinPack[]>([]);
  const [categorySourceIds, setCategorySourceIds] = useState<Record<MixerCategoryId, string>>(
    INITIAL_CATEGORY_SOURCES
  );
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [previewSettings, setPreviewSettings] = useState<PreviewSettings>({
    mode: 'auto',
    ar: 9.2,
    cs: 4.0,
    bpm: 170,
    dim: 55,
    hidden: false,
    soundEnabled: false,
    stageBg: 'backdrop',
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist config safely
  useEffect(() => {
    try {
      const toStore = { ...config };
      if (toStore.customBackdropUrl && toStore.customBackdropUrl.length > 500_000) {
        delete toStore.customBackdropUrl;
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
    } catch {
      // ignore quota errors
    }
  }, [config]);

  // Real-time procedural asset generation
  const generatedAssets = useMemo(() => generateAllSkinAssets(config), [config]);

  // Merged asset map (overrides take precedence over generated assets)
  const mergedAssets = useMemo(() => {
    const out: Record<string, AssetSlot> = { ...generatedAssets };
    for (const [k, slot] of Object.entries(overrides)) {
      if (out[k]) {
        out[k] = slot;
      }
    }
    return out;
  }, [generatedAssets, overrides]);

  const overrideKeys = useMemo(() => new Set(Object.keys(overrides)), [overrides]);
  const activeKeys = useMemo(() => new Set(Object.keys(generatedAssets)), [generatedAssets]);

  const handleUpdateConfig = useCallback((patch: Partial<SkinConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleApplyPreset = useCallback(
    (presetId: string) => {
      const found = SKIN_PRESETS.find((p) => p.id === presetId);
      if (!found) return;
      setConfig({ ...found.config });
      setOverrides({});
      const srcId = `preset:${presetId}`;
      setCategorySourceIds({
        hitcircles: srcId,
        colors: srcId,
        numbers: srcId,
        cursor: srcId,
        sliders: srcId,
        judgments: srcId,
        hitsounds: srcId,
        ranking: srcId,
        background: srcId,
      });
      showToast(`Loaded preset "${found.label}".`);
    },
    [showToast]
  );

  const handleRandomize = useCallback(() => {
    const baseHue = Math.floor(Math.random() * 360);
    const styles: HitcircleStyle[] = ['minimal-flat', 'double-ring', 'crisp-tech', 'soft-glow', 'ceramic-disk', 'neon-wire'];
    const cursors: CursorStyle[] = ['dot-ring', 'seoul-glow', 'crosshair', 'triangle', 'hollow-circle', 'diamond', 'dot-only'];
    const sounds: HitsoundPreset[] = [
      'clean-silent',
      'seoul-soft',
      'bubble-pop',
      'feather-click',
      'soft-pop',
      'crisp-click',
      'warm-wood',
      'mechanical',
      'synth-tick',
    ];
    const c1 = hslToHex(baseHue, 74, 60);
    const c2 = hslToHex(baseHue + 135, 68, 66);
    const c3 = hslToHex(baseHue + 225, 58, 72);
    const cur = hslToHex(baseHue + 50, 88, 72);
    setConfig((prev) => ({
      ...prev,
      hitcircleStyle: styles[Math.floor(Math.random() * styles.length)],
      cursorStyle: cursors[Math.floor(Math.random() * cursors.length)],
      hitsoundPreset: sounds[Math.floor(Math.random() * sounds.length)],
      comboColors: [c1, c2, c3, '#F8FAFC'],
      cursorColor: cur,
      cursorTrailColor: cur,
      followCircleColor: c1,
      sliderTrackColor: hslToHex(baseHue, 22, 9),
      sliderBorderColor: hslToHex(baseHue, 20, 78),
      ringThickness: 12 + Math.floor(Math.random() * 9),
      fillOpacity: Math.round((0.28 + Math.random() * 0.34) * 100) / 100,
    }));
    showToast('Randomized palette and circle geometry.');
  }, [showToast]);

  const handleUploadBackdrop = useCallback(
    async (file: File) => {
      try {
        const dataUrl = await readFileAsDataUrl(file);
        setConfig((prev) => ({
          ...prev,
          backdropKey: 'custom',
          customBackdropUrl: dataUrl,
        }));
        setPreviewSettings((prev) => ({ ...prev, stageBg: 'backdrop' }));
        showToast(`Applied backdrop "${file.name}".`);
      } catch {
        showToast('Could not read uploaded backdrop image.');
      }
    },
    [showToast]
  );

  const handleReplaceAsset = useCallback(
    async (key: string, file: File) => {
      const base = generatedAssets[key];
      if (!base) return;
      try {
        const dataUrl = await readFileAsDataUrl(file);
        const dims = file.type.startsWith('audio/')
          ? { width: 0, height: 0 }
          : await getImageDimensions(dataUrl);
        setOverrides((prev) => ({
          ...prev,
          [key]: {
            ...base,
            dataUrl,
            width: dims.width || base.width,
            height: dims.height || base.height,
            mimeType: file.type || base.mimeType,
            source: 'uploaded',
            sourceLabel: file.name,
          },
        }));
        showToast(`Replaced ${base.filename} with ${file.name}.`);
      } catch {
        showToast(`Failed to read ${file.name}.`);
      }
    },
    [generatedAssets, showToast]
  );

  const handleBlankAsset = useCallback(
    (key: string) => {
      const base = generatedAssets[key];
      if (!base || base.category === 'audio') return;
      setOverrides((prev) => ({
        ...prev,
        [key]: {
          ...base,
          dataUrl: createBlankPng(),
          width: 2,
          height: 2,
          mimeType: 'image/png',
          source: 'blank',
          sourceLabel: 'Blank',
        },
      }));
      showToast(`Set ${base.label} to transparent blank PNG.`);
    },
    [generatedAssets, showToast]
  );

  const handleRevertAsset = useCallback(
    (key: string) => {
      setOverrides((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      showToast('Reverted slot to generated asset.');
    },
    [showToast]
  );

  const handlePackLoaded = useCallback((pack: ImportedSkinPack) => {
    setImportedPacks((prev) => [pack, ...prev.filter((p) => p.id !== pack.id)]);
  }, []);

  const handleRemovePack = useCallback(
    (packId: string) => {
      setImportedPacks((prev) => prev.filter((p) => p.id !== packId));
      showToast('Removed imported skin from mixer sources.');
    },
    [showToast]
  );

  const handleSwapCategory = useCallback(
    (categoryId: MixerCategoryId, source: RemixSource) => {
      const cat = MIXER_CATEGORIES.find((c) => c.id === categoryId);
      if (!cat) return;

      const patch = extractCategoryConfigPatch(categoryId, source);
      if (Object.keys(patch).length > 0) {
        setConfig((prev) => ({ ...prev, ...patch }));
      }

      if (source.kind === 'preset') {
        // Clear file overrides for this category so the preset's freshly generated assets show cleanly
        setOverrides((prev) => {
          const next = { ...prev };
          for (const key of cat.assetKeys) {
            delete next[key];
          }
          return next;
        });
      } else {
        // Apply all matching files from the imported .osk pack for this entire aspect
        const additions: Record<string, AssetSlot> = {};
        for (const key of cat.assetKeys) {
          const srcAsset = source.assets[key];
          const base = generatedAssets[key];
          if (!srcAsset?.dataUrl || !base) continue;
          additions[key] = {
            ...base,
            dataUrl: srcAsset.dataUrl,
            mimeType: srcAsset.mimeType,
            source: 'imported',
            sourceLabel: source.label,
          };
        }
        if (Object.keys(additions).length > 0) {
          setOverrides((prev) => ({ ...prev, ...additions }));
        }
      }

      setCategorySourceIds((prev) => ({ ...prev, [categoryId]: source.id }));
      showToast(`Swapped ${cat.label} to "${source.label}".`);
    },
    [generatedAssets, showToast]
  );

  const handleSwapSubGroup = useCallback(
    (categoryId: MixerCategoryId, groupLabel: string, assetKeys: string[], source: RemixSource) => {
      const additions: Record<string, AssetSlot> = {};
      for (const key of assetKeys) {
        const srcAsset = source.assets[key];
        const base = generatedAssets[key];
        if (!srcAsset?.dataUrl || !base) continue;
        additions[key] = {
          ...base,
          dataUrl: srcAsset.dataUrl,
          mimeType: srcAsset.mimeType,
          source: 'imported',
          sourceLabel: source.label,
        };
      }
      const count = Object.keys(additions).length;
      if (count === 0) {
        showToast(`"${source.label}" does not contain ${groupLabel} files.`);
        return;
      }
      setOverrides((prev) => ({ ...prev, ...additions }));
      setCategorySourceIds((prev) => ({ ...prev, [categoryId]: 'mixed' }));
      showToast(`Swapped ${groupLabel} (${count} files) to "${source.label}".`);
    },
    [generatedAssets, showToast]
  );

  const handleSwapSingleSubAsset = useCallback(
    (categoryId: MixerCategoryId, assetKey: string, source: RemixSource) => {
      const srcAsset = source.assets[assetKey];
      const base = generatedAssets[assetKey];
      if (!srcAsset?.dataUrl || !base) return;
      setOverrides((prev) => ({
        ...prev,
        [assetKey]: {
          ...base,
          dataUrl: srcAsset.dataUrl,
          mimeType: srcAsset.mimeType,
          source: 'imported',
          sourceLabel: source.label,
        },
      }));
      setCategorySourceIds((prev) => ({ ...prev, [categoryId]: 'mixed' }));
      showToast(`Swapped ${assetKey} to "${source.label}".`);
    },
    [generatedAssets, showToast]
  );

  const handleSwapAllFromSource = useCallback(
    (source: RemixSource) => {
      if (source.kind === 'preset' && source.configPatch) {
        setConfig((prev) => ({ ...prev, ...source.configPatch }));
        setOverrides({});
        const nextSources = {} as Record<MixerCategoryId, string>;
        for (const cat of MIXER_CATEGORIES) nextSources[cat.id] = source.id;
        setCategorySourceIds(nextSources);
        showToast(`Set all elements from "${source.label}".`);
        return;
      }

      // Imported pack: apply INI settings + all compatible assets
      if (source.configPatch && Object.keys(source.configPatch).length > 0) {
        setConfig((prev) => ({ ...prev, ...source.configPatch }));
      }
      const additions: Record<string, AssetSlot> = {};
      const nextSources: Record<MixerCategoryId, string> = { ...categorySourceIds };
      for (const cat of MIXER_CATEGORIES) {
        const stats = countAvailableForCategory(source, cat);
        if (stats.available > 0) {
          nextSources[cat.id] = source.id;
        }
        for (const key of cat.assetKeys) {
          const srcAsset = source.assets[key];
          const base = generatedAssets[key];
          if (!srcAsset?.dataUrl || !base) continue;
          additions[key] = {
            ...base,
            dataUrl: srcAsset.dataUrl,
            mimeType: srcAsset.mimeType,
            source: 'imported',
            sourceLabel: source.label,
          };
        }
      }
      setOverrides((prev) => ({ ...prev, ...additions }));
      setCategorySourceIds(nextSources);
      showToast(`Set ${Object.keys(additions).length} elements from "${source.label}".`);
    },
    [categorySourceIds, generatedAssets, showToast]
  );

  const handleRandomizeMix = useCallback(
    (sources: RemixSource[]) => {
      if (!sources.length) return;
      const nextOverrides: Record<string, AssetSlot> = {};
      const nextSources: Record<MixerCategoryId, string> = { ...categorySourceIds };
      let nextConfig: SkinConfig = { ...config };

      for (const cat of MIXER_CATEGORIES) {
        const eligible = sources.filter((s) => countAvailableForCategory(s, cat).available > 0);
        if (eligible.length === 0) continue;
        const pick = eligible[Math.floor(Math.random() * eligible.length)];
        nextSources[cat.id] = pick.id;
        nextConfig = { ...nextConfig, ...extractCategoryConfigPatch(cat.id, pick) };

        if (pick.kind === 'imported') {
          for (const key of cat.assetKeys) {
            const srcAsset = pick.assets[key];
            const base = generatedAssets[key];
            if (!srcAsset?.dataUrl || !base) continue;
            nextOverrides[key] = {
              ...base,
              dataUrl: srcAsset.dataUrl,
              mimeType: srcAsset.mimeType,
              source: 'imported',
              sourceLabel: pick.label,
            };
          }
        }
      }

      setConfig(nextConfig);
      setOverrides(nextOverrides);
      setCategorySourceIds(nextSources);
      showToast('Created a random mix across your loaded skins.');
    },
    [categorySourceIds, config, generatedAssets, showToast]
  );

  const handleApplySingleImported = useCallback(
    async (packName: string, asset: ImportedSkinAsset) => {
      const base = generatedAssets[asset.key];
      if (!base) return;
      const dims = asset.mimeType.startsWith('audio/')
        ? { width: 0, height: 0 }
        : await getImageDimensions(asset.dataUrl);
      setOverrides((prev) => ({
        ...prev,
        [asset.key]: {
          ...base,
          dataUrl: asset.dataUrl,
          width: dims.width || base.width,
          height: dims.height || base.height,
          mimeType: asset.mimeType,
          source: 'imported',
          sourceLabel: packName,
        },
      }));
      showToast(`Imported ${asset.filename} from ${packName}.`);
    },
    [generatedAssets, showToast]
  );

  const handleApplyAllMatching = useCallback(
    (pack: ImportedSkinPack): number => {
      const additions: Record<string, AssetSlot> = {};
      for (const asset of pack.assets) {
        const base = generatedAssets[asset.key];
        if (!base) continue;
        additions[asset.key] = {
          ...base,
          dataUrl: asset.dataUrl,
          mimeType: asset.mimeType,
          source: 'imported',
          sourceLabel: pack.name,
        };
      }
      setOverrides((prev) => ({ ...prev, ...additions }));
      const count = Object.keys(additions).length;
      showToast(`Applied ${count} matching assets from "${pack.name}".`);
      return count;
    },
    [generatedAssets, showToast]
  );

  const handleApplyPackConfig = useCallback(
    (pack: ImportedSkinPack) => {
      if (!pack.parsedConfig) return;
      setConfig((prev) => ({
        ...prev,
        ...pack.parsedConfig,
      }));
      showToast(`Copied skin.ini colors and settings from "${pack.name}".`);
    },
    [showToast]
  );

  const handleExport = useCallback(async () => {
    setExporting(true);
    try {
      const { filename, fileCount } = await exportOskArchive(config, mergedAssets, true);
      showToast(`Exported ${filename} (${fileCount} files including HD & SD).`);
    } catch {
      showToast('Export failed while building the .osk archive.');
    } finally {
      setExporting(false);
    }
  }, [config, mergedAssets, showToast]);

  return (
    <div className="min-h-screen flex flex-col bg-[#0E1015] text-[#F1F3F7]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-8 px-6 h-14 border-b border-white/[0.08] bg-[#0E1015]/95 backdrop-blur-md">
        <button
          type="button"
          onClick={() => setActiveTab('studio')}
          className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          SkinBench
        </button>

        <nav className="flex items-center gap-5 sm:gap-7 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative h-14 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-white' : 'text-[#8F98AA] hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#E11D64]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#E11D64] hover:bg-[#BE1252] disabled:opacity-60 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            Export .osk
          </button>
        </div>
      </header>

      {/* Main Viewport */}
      <main className="flex-1 min-h-0">
        {activeTab === 'studio' && (
          <div className="grid grid-cols-1 lg:grid-cols-[336px_minmax(0,1fr)] gap-4 p-4 lg:h-[calc(100vh-3.5rem)]">
            <ControlSidebar
              config={config}
              hitnormalDataUrl={mergedAssets['normal-hitnormal']?.dataUrl}
              onUpdate={handleUpdateConfig}
              onApplyPreset={handleApplyPreset}
              onRandomize={handleRandomize}
              onUploadBackdrop={handleUploadBackdrop}
            />
            <OsuPreviewCanvas
              config={config}
              assets={mergedAssets}
              settings={previewSettings}
              onChangeSettings={(patch) =>
                setPreviewSettings((prev) => ({ ...prev, ...patch }))
              }
            />
          </div>
        )}

        {activeTab === 'mixer' && (
          <MixerView
            config={config}
            assets={mergedAssets}
            importedPacks={importedPacks}
            categorySourceIds={categorySourceIds}
            previewSettings={previewSettings}
            onChangePreviewSettings={(patch) =>
              setPreviewSettings((prev) => ({ ...prev, ...patch }))
            }
            onPackLoaded={handlePackLoaded}
            onRemovePack={handleRemovePack}
            onSwapCategory={handleSwapCategory}
            onSwapSubGroup={handleSwapSubGroup}
            onSwapSingleSubAsset={handleSwapSingleSubAsset}
            onSwapAllFromSource={handleSwapAllFromSource}
            onRandomizeMix={handleRandomizeMix}
            onBlankAsset={handleBlankAsset}
            onRevertAsset={handleRevertAsset}
            onUpdateConfig={handleUpdateConfig}
            onNotify={showToast}
          />
        )}

        {activeTab === 'hitsounds' && (
          <HitsoundGeneratorView
            config={config}
            assets={mergedAssets}
            onUpdateConfig={handleUpdateConfig}
            onNotify={showToast}
          />
        )}

        {activeTab === 'assets' && (
          <AssetsView
            assets={mergedAssets}
            overrideKeys={overrideKeys}
            onReplaceAsset={handleReplaceAsset}
            onBlankAsset={handleBlankAsset}
            onRevertAsset={handleRevertAsset}
          />
        )}

        {activeTab === 'import' && (
          <ImportView
            activeKeys={activeKeys}
            importedPacks={importedPacks}
            onPackLoaded={handlePackLoaded}
            onApplySingleAsset={handleApplySingleImported}
            onApplyAllMatching={handleApplyAllMatching}
            onApplyPackConfig={handleApplyPackConfig}
            onOpenMixer={() => setActiveTab('mixer')}
          />
        )}

        {activeTab === 'ini' && (
          <SkinIniView
            config={config}
            onApplyParsedIni={(partial) => {
              handleUpdateConfig(partial);
              showToast('Updated skin settings from skin.ini.');
            }}
          />
        )}
      </main>

      {/* Transient Feedback Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-40 max-w-sm px-4 py-2.5 rounded-lg bg-[#1C202B] border border-white/[0.14] text-xs font-medium text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
