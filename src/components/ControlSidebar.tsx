import React, { useState } from 'react';
import { Shuffle, Plus, Trash2, Play, Upload, Wand2, Loader2 } from 'lucide-react';
import type {
  BackdropKey,
  CursorStyle,
  HitcircleStyle,
  HitsoundPreset,
  JudgmentStyle,
  SkinConfig,
} from '../types/skin';
import { BACKDROP_ASSETS, SKIN_PRESETS } from '../lib/presets';
import { playHitsoundDataUrl } from '../lib/hitsounds';

interface ControlSidebarProps {
  config: SkinConfig;
  hitnormalDataUrl?: string;
  onUpdate: (patch: Partial<SkinConfig>) => void;
  onApplyPreset: (presetId: string) => void;
  onRandomize: () => void;
  onUploadBackdrop: (file: File) => void;
}

const HITCIRCLE_STYLES: Array<{ id: HitcircleStyle; label: string }> = [
  { id: 'minimal-flat', label: 'Flat' },
  { id: 'double-ring', label: 'Double' },
  { id: 'crisp-tech', label: 'Tech' },
  { id: 'soft-glow', label: 'Glow' },
  { id: 'ceramic-disk', label: 'Ceramic' },
  { id: 'neon-wire', label: 'Wire' },
];

const CURSOR_STYLES: Array<{ id: CursorStyle; label: string }> = [
  { id: 'dot-ring', label: 'Dot + Ring' },
  { id: 'seoul-glow', label: 'Seoul Glow' },
  { id: 'crosshair', label: 'Crosshair' },
  { id: 'triangle', label: 'Triangle' },
  { id: 'hollow-circle', label: 'Hollow' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'dot-only', label: 'Dot Only' },
];

const SEOUL_VARIANTS: Array<{ label: string; core: string; ring: string; trail: string }> = [
  { label: 'Blue', core: '#FFFFFF', ring: '#38BDF8', trail: '#38BDF8' },
  { label: 'Yellow', core: '#FFFFFF', ring: '#FACC15', trail: '#FACC15' },
  { label: 'Red', core: '#FFFFFF', ring: '#F43F5E', trail: '#F43F5E' },
  { label: 'White', core: '#FFFFFF', ring: '#E2E8F0', trail: '#CBD5E1' },
];

const HITSOUND_PRESETS: Array<{ id: HitsoundPreset; label: string; hint: string }> = [
  { id: 'clean-silent', label: 'Clean Minimal', hint: 'Silent extras' },
  { id: 'seoul-soft', label: 'Seoul Soft', hint: 'Warm tap' },
  { id: 'bubble-pop', label: 'Bubble Pop', hint: 'Stream pop' },
  { id: 'feather-click', label: 'Feather Click', hint: 'Ultra-short' },
  { id: 'soft-pop', label: 'Soft Pop', hint: 'Balanced' },
  { id: 'crisp-click', label: 'Crisp Click', hint: 'Snappy' },
  { id: 'warm-wood', label: 'Warm Wood', hint: 'Organic' },
  { id: 'mechanical', label: 'Mechanical', hint: 'Tactile' },
  { id: 'synth-tick', label: 'Synth Tick', hint: 'Bright' },
  { id: 'custom', label: 'Custom Synth', hint: 'Generator' },
];

export const ControlSidebar: React.FC<ControlSidebarProps> = ({
  config,
  hitnormalDataUrl,
  onUpdate,
  onApplyPreset,
  onRandomize,
  onUploadBackdrop,
}) => {
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [section, setSection] = useState<'style' | 'cursor' | 'audio'>('style');

  const handleAiGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = aiPrompt.trim();
    if (!trimmed) return;
    setAiLoading(true);
    setAiMessage(null);
    try {
      const res = await fetch('/api/generate-theme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiMessage({ type: 'err', text: data?.error || 'Could not generate theme.' });
        return;
      }
      const r = data.recipe;
      if (r) {
        onUpdate({
          name: r.name || config.name,
          author: 'SkinBench Studio',
          hitcircleStyle: r.hitcircleStyle || config.hitcircleStyle,
          cursorStyle: r.cursorStyle || config.cursorStyle,
          judgmentStyle: r.judgmentStyle || config.judgmentStyle,
          hitsoundPreset: r.hitsoundPreset || config.hitsoundPreset,
          comboColors: Array.isArray(r.comboColors) && r.comboColors.length >= 2 ? r.comboColors.slice(0, 6) : config.comboColors,
          overlayColor: r.overlayColor || config.overlayColor,
          approachColor: r.approachColor || config.approachColor,
          cursorColor: r.cursorColor || config.cursorColor,
          cursorBorderColor: r.cursorBorderColor || config.cursorBorderColor,
          cursorTrailColor: r.cursorColor || config.cursorTrailColor,
          sliderTrackColor: r.sliderTrackColor || config.sliderTrackColor,
          sliderBorderColor: r.sliderBorderColor || config.sliderBorderColor,
          followCircleColor: (Array.isArray(r.comboColors) && r.comboColors[0]) || config.followCircleColor,
          ringThickness: typeof r.ringThickness === 'number' ? Math.max(8, Math.min(26, Math.round(r.ringThickness))) : config.ringThickness,
          fillOpacity: typeof r.fillOpacity === 'number' ? Math.max(0.15, Math.min(0.9, r.fillOpacity)) : config.fillOpacity,
          cursorSize: typeof r.cursorSize === 'number' ? Math.max(0.6, Math.min(1.35, r.cursorSize)) : config.cursorSize,
          numberScale: typeof r.numberScale === 'number' ? Math.max(0.75, Math.min(1.25, r.numberScale)) : config.numberScale,
          backdropKey: (r.backdropKey as BackdropKey) || config.backdropKey,
        });
        setAiMessage({ type: 'ok', text: r.description || `Applied ${r.name}.` });
      }
    } catch {
      setAiMessage({ type: 'err', text: 'Network error while generating theme.' });
    } finally {
      setAiLoading(false);
    }
  };

  const updateCombo = (index: number, hex: string) => {
    const next = [...config.comboColors];
    next[index] = hex;
    onUpdate({ comboColors: next });
  };

  const addCombo = () => {
    if (config.comboColors.length >= 8) return;
    onUpdate({ comboColors: [...config.comboColors, '#38BDF8'] });
  };

  const removeCombo = (index: number) => {
    if (config.comboColors.length <= 1) return;
    onUpdate({ comboColors: config.comboColors.filter((_, i) => i !== index) });
  };

  return (
    <aside className="flex flex-col h-full min-h-0 bg-[#151821] border border-white/[0.08] rounded-xl overflow-hidden">
      {/* Skin Identity & Quick Shuffle */}
      <div className="p-4 border-b border-white/[0.07] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <input
            type="text"
            value={config.name}
            onChange={(e) => onUpdate({ name: e.target.value })}
            aria-label="Skin name"
            className="flex-1 min-w-0 bg-transparent text-base font-semibold text-white tracking-tight outline-none border-b border-transparent focus:border-[#E11D64] pb-0.5 truncate"
          />
          <button
            type="button"
            onClick={onRandomize}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#D1D6E2] bg-white/[0.06] hover:bg-white/[0.1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Randomize palette and geometry"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Shuffle
          </button>
        </div>

        {/* AI Theme Prompt */}
        <form onSubmit={handleAiGenerate} className="space-y-2">
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Describe a vibe (e.g. foggy Tokyo aim skin)"
              className="flex-1 min-w-0 bg-[#0E1015] border border-white/[0.08] focus:border-[#E11D64] rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-[#667085] outline-none"
            />
            <button
              type="submit"
              disabled={aiLoading || !aiPrompt.trim()}
              className="flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-[#E11D64] hover:bg-[#BE1252] disabled:opacity-40 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
              Generate
            </button>
          </div>
          {aiMessage && (
            <p className={`text-[11px] leading-snug ${aiMessage.type === 'err' ? 'text-[#FDA4AF]' : 'text-[#86EFAC]'}`}>
              {aiMessage.text}
            </p>
          )}
        </form>

        {/* Sub-section Tabs */}
        <div className="grid grid-cols-3 gap-1 p-0.5 bg-[#0E1015] border border-white/[0.07] rounded-lg">
          {([
            { id: 'style', label: 'Circles' },
            { id: 'cursor', label: 'Cursor' },
            { id: 'audio', label: 'Sound & BG' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                section === tab.id
                  ? 'bg-white/[0.11] text-white'
                  : 'text-[#8F98AA] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {section === 'style' && (
          <>
            {/* Presets */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#9AA3B5]">Starter Presets</div>
              <div className="grid grid-cols-2 gap-1.5">
                {SKIN_PRESETS.map((preset) => {
                  const active = config.name === preset.config.name;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onApplyPreset(preset.id)}
                      className={`text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'border-[#E11D64] bg-[#E11D64]/10'
                          : 'border-white/[0.07] bg-[#0E1015] hover:border-white/[0.16]'
                      }`}
                    >
                      <div className="text-xs font-medium text-white truncate">{preset.label}</div>
                      <div className="flex items-center gap-1 mt-1.5">
                        {preset.config.comboColors.slice(0, 4).map((c, idx) => (
                          <span
                            key={idx}
                            className="w-2.5 h-2.5 rounded-full border border-white/15"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                        <span className="text-[10px] text-[#7E8799] ml-auto truncate">{preset.category}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hitcircle Geometry */}
            <div className="space-y-2 pt-3 border-t border-white/[0.06]">
              <div className="text-xs font-medium text-[#9AA3B5]">Hitcircle Style</div>
              <div className="grid grid-cols-3 gap-1.5">
                {HITCIRCLE_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onUpdate({ hitcircleStyle: st.id })}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      config.hitcircleStyle === st.id
                        ? 'border-[#E11D64] bg-[#E11D64]/15 text-white'
                        : 'border-white/[0.07] bg-[#0E1015] text-[#9AA3B5] hover:text-white'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sliders for Geometry */}
            <div className="space-y-3">
              <label className="block space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[#9AA3B5]">Ring Thickness</span>
                  <span className="font-mono tabular-nums text-white">{config.ringThickness}px</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={26}
                  step={1}
                  value={config.ringThickness}
                  onChange={(e) => onUpdate({ ringThickness: parseInt(e.target.value, 10) })}
                  className="studio-slider w-full"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[#9AA3B5]">Inner Fill Opacity</span>
                  <span className="font-mono tabular-nums text-white">{Math.round(config.fillOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={0.95}
                  step={0.02}
                  value={config.fillOpacity}
                  onChange={(e) => onUpdate({ fillOpacity: parseFloat(e.target.value) })}
                  className="studio-slider w-full"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[#9AA3B5]">Number Scale</span>
                  <span className="font-mono tabular-nums text-white">{Math.round(config.numberScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.3}
                  step={0.02}
                  value={config.numberScale}
                  onChange={(e) => onUpdate({ numberScale: parseFloat(e.target.value) })}
                  className="studio-slider w-full"
                />
              </label>
            </div>

            {/* Combo Colors */}
            <div className="space-y-2.5 pt-3 border-t border-white/[0.06]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#9AA3B5]">Combo Colors ({config.comboColors.length}/8)</span>
                <button
                  type="button"
                  onClick={addCombo}
                  disabled={config.comboColors.length >= 8}
                  className="flex items-center gap-1 text-xs text-[#E11D64] hover:text-[#FB7185] disabled:opacity-35 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
              <div className="space-y-1.5">
                {config.comboColors.map((hex, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="color"
                      value={hex}
                      onChange={(e) => updateCombo(i, e.target.value.toUpperCase())}
                      className="w-7 h-7 rounded bg-transparent border border-white/[0.14] cursor-pointer p-0"
                    />
                    <span className="text-xs text-[#9AA3B5] w-16">Combo {i + 1}</span>
                    <input
                      type="text"
                      value={hex}
                      onChange={(e) => updateCombo(i, e.target.value)}
                      className="flex-1 min-w-0 bg-[#0E1015] border border-white/[0.07] rounded px-2 py-1 text-xs font-mono text-white outline-none focus:border-[#E11D64]"
                    />
                    <button
                      type="button"
                      onClick={() => removeCombo(i)}
                      disabled={config.comboColors.length <= 1}
                      className="p-1 text-[#6B7280] hover:text-[#FDA4AF] disabled:opacity-25 cursor-pointer"
                      aria-label={`Remove combo ${i + 1}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Overlay & Slider Colors */}
            <div className="space-y-2.5 pt-3 border-t border-white/[0.06]">
              <div className="text-xs font-medium text-[#9AA3B5]">Overlay & Sliders</div>
              <div className="grid grid-cols-2 gap-2.5">
                {([
                  { key: 'overlayColor', label: 'Overlay Ring' },
                  { key: 'approachColor', label: 'Approach' },
                  { key: 'sliderTrackColor', label: 'Slider Track' },
                  { key: 'sliderBorderColor', label: 'Slider Border' },
                  { key: 'sliderBallColor', label: 'Slider Ball' },
                  { key: 'followCircleColor', label: 'Follow Ring' },
                ] as const).map((field) => (
                  <label key={field.key} className="flex items-center gap-2 text-xs text-[#B5BCCB]">
                    <input
                      type="color"
                      value={config[field.key]}
                      onChange={(e) => onUpdate({ [field.key]: e.target.value.toUpperCase() })}
                      className="w-6 h-6 rounded border border-white/[0.14] bg-transparent cursor-pointer shrink-0"
                    />
                    <span className="truncate">{field.label}</span>
                  </label>
                ))}
              </div>

              <label className="flex items-center justify-between text-xs text-[#B5BCCB] pt-1 cursor-pointer">
                <span>Tint approach circle with combo color</span>
                <input
                  type="checkbox"
                  checked={config.useComboApproachColor}
                  onChange={(e) => onUpdate({ useComboApproachColor: e.target.checked })}
                  className="accent-[#E11D64] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-[#B5BCCB] cursor-pointer">
                <span>Show follow points</span>
                <input
                  type="checkbox"
                  checked={config.followPointsEnabled}
                  onChange={(e) => onUpdate({ followPointsEnabled: e.target.checked })}
                  className="accent-[#E11D64] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-[#B5BCCB] cursor-pointer">
                <span>Show slider end circle</span>
                <input
                  type="checkbox"
                  checked={config.showSliderEndCircle}
                  onChange={(e) => onUpdate({ showSliderEndCircle: e.target.checked })}
                  className="accent-[#E11D64] w-4 h-4"
                />
              </label>
            </div>

            {/* Clean Gameplay & Kiai Hiding */}
            <div className="space-y-2.5 pt-3 border-t border-white/[0.06]">
              <div className="text-xs font-medium text-[#9AA3B5]">Clean Gameplay Export</div>

              <label className="flex items-center justify-between text-xs text-[#B5BCCB] cursor-pointer">
                <span>Hide kiai stars & particles</span>
                <input
                  type="checkbox"
                  checked={config.hideKiaiEffects}
                  onChange={(e) => onUpdate({ hideKiaiEffects: e.target.checked })}
                  className="accent-[#E11D64] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-[#B5BCCB] cursor-pointer">
                <span>Hide hit300 (only 100 / 50 / miss)</span>
                <input
                  type="checkbox"
                  checked={config.hide300}
                  onChange={(e) =>
                    onUpdate(
                      !e.target.checked && config.judgmentStyle === 'blank-300'
                        ? { hide300: false, judgmentStyle: 'minimal' }
                        : { hide300: e.target.checked }
                    )
                  }
                  className="accent-[#E11D64] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-[#B5BCCB] cursor-pointer">
                <span>Hide geki/katu kanji (300g/k, 100k)</span>
                <input
                  type="checkbox"
                  checked={config.hideGekiKatu}
                  onChange={(e) => onUpdate({ hideGekiKatu: e.target.checked })}
                  className="accent-[#E11D64] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-[#B5BCCB] cursor-pointer">
                <span>Hide combo burst graphics</span>
                <input
                  type="checkbox"
                  checked={config.hideComboBurst}
                  onChange={(e) => onUpdate({ hideComboBurst: e.target.checked })}
                  className="accent-[#E11D64] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-[#B5BCCB] cursor-pointer">
                <span>Minimal health bar & key overlay</span>
                <input
                  type="checkbox"
                  checked={config.cleanHud}
                  onChange={(e) => onUpdate({ cleanHud: e.target.checked })}
                  className="accent-[#E11D64] w-4 h-4"
                />
              </label>
            </div>
          </>
        )}

        {section === 'cursor' && (
          <>
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#9AA3B5]">Cursor Shape</div>
              <div className="grid grid-cols-2 gap-1.5">
                {CURSOR_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onUpdate({ cursorStyle: st.id })}
                    className={`py-2 px-2.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      config.cursorStyle === st.id
                        ? 'border-[#E11D64] bg-[#E11D64]/15 text-white'
                        : 'border-white/[0.07] bg-[#0E1015] text-[#9AA3B5] hover:text-white'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              {config.cursorStyle === 'seoul-glow' && (
                <div className="pt-1.5 space-y-1.5">
                  <div className="text-[11px] text-[#7E8799]">Seoul Variants</div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {SEOUL_VARIANTS.map((v) => {
                      const active =
                        config.cursorBorderColor.toUpperCase() === v.ring &&
                        config.cursorColor.toUpperCase() === v.core;
                      return (
                        <button
                          key={v.label}
                          type="button"
                          onClick={() =>
                            onUpdate({
                              cursorColor: v.core,
                              cursorBorderColor: v.ring,
                              cursorTrailColor: v.trail,
                              cursorTrailEnabled: true,
                              cursorExpand: false,
                            })
                          }
                          className={`flex items-center justify-center gap-1.5 py-1.5 px-2 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                            active
                              ? 'border-[#E11D64] bg-[#E11D64]/12 text-white'
                              : 'border-white/[0.07] bg-[#0E1015] text-[#9AA3B5] hover:text-white'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white/25 shrink-0"
                            style={{ backgroundColor: v.ring }}
                          />
                          {v.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3 pt-3 border-t border-white/[0.06]">
              <label className="block space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[#9AA3B5]">Cursor Size</span>
                  <span className="font-mono tabular-nums text-white">{config.cursorSize.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1.5}
                  step={0.05}
                  value={config.cursorSize}
                  onChange={(e) => onUpdate({ cursorSize: parseFloat(e.target.value) })}
                  className="studio-slider w-full"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[#9AA3B5]">Trail Length</span>
                  <span className="font-mono tabular-nums text-white">{config.cursorTrailLength}</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={28}
                  step={1}
                  value={config.cursorTrailLength}
                  onChange={(e) => onUpdate({ cursorTrailLength: parseInt(e.target.value, 10) })}
                  className="studio-slider w-full"
                />
              </label>

              <div className="grid grid-cols-1 gap-2 pt-1">
                {([
                  { key: 'cursorColor', label: 'Core Fill' },
                  { key: 'cursorBorderColor', label: 'Outer Ring / Stroke' },
                  { key: 'cursorTrailColor', label: 'Trail Glow' },
                ] as const).map((field) => (
                  <label key={field.key} className="flex items-center justify-between text-xs text-[#B5BCCB]">
                    <span>{field.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-[#8F98AA]">{config[field.key]}</span>
                      <input
                        type="color"
                        value={config[field.key]}
                        onChange={(e) => onUpdate({ [field.key]: e.target.value.toUpperCase() })}
                        className="w-6 h-6 rounded border border-white/[0.14] bg-transparent cursor-pointer"
                      />
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-white/[0.06]">
              <label className="flex items-center justify-between text-xs text-[#B5BCCB] cursor-pointer">
                <span>Enable cursor trail</span>
                <input
                  type="checkbox"
                  checked={config.cursorTrailEnabled}
                  onChange={(e) => onUpdate({ cursorTrailEnabled: e.target.checked })}
                  className="accent-[#E11D64] w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-[#B5BCCB] cursor-pointer">
                <span>Expand cursor on tap</span>
                <input
                  type="checkbox"
                  checked={config.cursorExpand}
                  onChange={(e) => onUpdate({ cursorExpand: e.target.checked })}
                  className="accent-[#E11D64] w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-[#B5BCCB] cursor-pointer">
                <span>Rotate cursor continuously</span>
                <input
                  type="checkbox"
                  checked={config.cursorRotate}
                  onChange={(e) => onUpdate({ cursorRotate: e.target.checked })}
                  className="accent-[#E11D64] w-4 h-4"
                />
              </label>
            </div>

            {/* Judgment & Digits */}
            <div className="space-y-2.5 pt-3 border-t border-white/[0.06]">
              <div className="text-xs font-medium text-[#9AA3B5]">Hit Judgments</div>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { id: 'minimal', label: 'Minimal' },
                  { id: 'bold', label: 'Bold' },
                  { id: 'blank-300', label: 'Blank 300' },
                ] as Array<{ id: JudgmentStyle; label: string }>).map((j) => (
                  <button
                    key={j.id}
                    type="button"
                    onClick={() =>
                      onUpdate(
                        j.id === 'blank-300'
                          ? { judgmentStyle: j.id, hide300: true }
                          : { judgmentStyle: j.id }
                      )
                    }
                    className={`py-1.5 px-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      config.judgmentStyle === j.id
                        ? 'border-[#E11D64] bg-[#E11D64]/15 text-white'
                        : 'border-white/[0.07] bg-[#0E1015] text-[#9AA3B5] hover:text-white'
                    }`}
                  >
                    {j.label}
                  </button>
                ))}
              </div>
              <label className="flex items-center justify-between text-xs text-[#B5BCCB] pt-1 cursor-pointer">
                <span>Hide hit300 (clean gameplay)</span>
                <input
                  type="checkbox"
                  checked={config.hide300}
                  onChange={(e) =>
                    onUpdate(
                      !e.target.checked && config.judgmentStyle === 'blank-300'
                        ? { hide300: false, judgmentStyle: 'minimal' }
                        : { hide300: e.target.checked }
                    )
                  }
                  className="accent-[#E11D64] w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-[#B5BCCB] cursor-pointer">
                <span>Outline stroke on combo digits</span>
                <input
                  type="checkbox"
                  checked={config.numberStroke}
                  onChange={(e) => onUpdate({ numberStroke: e.target.checked })}
                  className="accent-[#E11D64] w-4 h-4"
                />
              </label>
            </div>
          </>
        )}

        {section === 'audio' && (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#9AA3B5]">Synthesized Hitsounds</span>
                {hitnormalDataUrl && (
                  <button
                    type="button"
                    onClick={() => playHitsoundDataUrl(hitnormalDataUrl, 0.4)}
                    className="flex items-center gap-1 text-xs text-[#E11D64] hover:text-[#FB7185] cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    Test
                  </button>
                )}
              </div>
              <div className="space-y-1.5">
                {HITSOUND_PRESETS.map((hs) => (
                  <button
                    key={hs.id}
                    type="button"
                    onClick={() =>
                      onUpdate(
                        hs.id === 'clean-silent'
                          ? { hitsoundPreset: hs.id, muteExtraHitsounds: true }
                          : { hitsoundPreset: hs.id }
                      )
                    }
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      config.hitsoundPreset === hs.id
                        ? 'border-[#E11D64] bg-[#E11D64]/12 text-white'
                        : 'border-white/[0.07] bg-[#0E1015] text-[#9AA3B5] hover:text-white'
                    }`}
                  >
                    <span>{hs.label}</span>
                    <span className="font-mono text-[10px] text-[#7E8799]">{hs.hint}</span>
                  </button>
                ))}
              </div>
              <label className="flex items-start justify-between gap-3 text-xs text-[#B5BCCB] pt-2 cursor-pointer">
                <span>
                  Mute extra hitsounds
                  <span className="block text-[10px] text-[#7E8799] mt-0.5 leading-snug">
                    Silences normal claps/finishes/whistles, normal &amp; soft slider slides/ticks/whistles, and nightcore beats (13 silent WAVs).
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={config.muteExtraHitsounds || config.hitsoundPreset === 'clean-silent'}
                  onChange={(e) =>
                    onUpdate(
                      !e.target.checked && config.hitsoundPreset === 'clean-silent'
                        ? { muteExtraHitsounds: false, hitsoundPreset: 'seoul-soft' }
                        : { muteExtraHitsounds: e.target.checked }
                    )
                  }
                  className="accent-[#E11D64] w-4 h-4 shrink-0 mt-0.5"
                />
              </label>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-white/[0.06]">
              <div className="text-xs font-medium text-[#9AA3B5]">Menu & Stage Backdrop</div>
              <div className="grid grid-cols-2 gap-2">
                {(Object.entries(BACKDROP_ASSETS) as Array<[Exclude<BackdropKey, 'solid-dark' | 'custom'>, { label: string; url: string; subtitle: string }]>).map(([key, item]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onUpdate({ backdropKey: key })}
                    className={`group relative overflow-hidden rounded-lg border text-left transition-colors cursor-pointer ${
                      config.backdropKey === key
                        ? 'border-[#E11D64]'
                        : 'border-white/[0.08] hover:border-white/[0.2]'
                    }`}
                  >
                    <div className="aspect-video bg-[#0E1015] overflow-hidden">
                      <img
                        src={item.url}
                        alt={item.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
                      />
                    </div>
                    <div className="px-2 py-1.5 bg-[#0E1015]">
                      <div className="text-[11px] font-medium text-white truncate">{item.label}</div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onUpdate({ backdropKey: 'solid-dark' })}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    config.backdropKey === 'solid-dark'
                      ? 'border-[#E11D64] bg-[#E11D64]/15 text-white'
                      : 'border-white/[0.08] bg-[#0E1015] text-[#9AA3B5] hover:text-white'
                  }`}
                >
                  Solid Dark
                </button>
                <label className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-lg border border-white/[0.08] bg-[#0E1015] text-[#D1D6E2] hover:border-white/[0.2] cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onUploadBackdrop(f);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
