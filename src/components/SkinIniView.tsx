import React, { useEffect, useState } from 'react';
import { Copy, Check, Download, RefreshCw } from 'lucide-react';
import type { SkinConfig } from '../types/skin';
import { generateSkinIni, parseSkinIni } from '../lib/skinIni';
import { downloadTextFile } from '../lib/oskExport';

interface SkinIniViewProps {
  config: SkinConfig;
  onApplyParsedIni: (partial: Partial<SkinConfig>) => void;
}

export const SkinIniView: React.FC<SkinIniViewProps> = ({ config, onApplyParsedIni }) => {
  const generated = generateSkinIni(config);
  const [draft, setDraft] = useState(generated);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setDraft(generated);
  }, [generated]);

  const handleApply = () => {
    const partial = parseSkinIni(draft);
    const keys = Object.keys(partial);
    if (keys.length === 0) {
      setFeedback('No recognized [General], [Colours], or [Fonts] keys found.');
      return;
    }
    onApplyParsedIni(partial);
    setFeedback(`Applied ${keys.length} settings from skin.ini to the live preview.`);
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(draft).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="max-w-[1100px] mx-auto px-6 py-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">skin.ini</h1>
          <p className="text-sm text-[#9AA3B5] mt-1">
            Live osu! configuration generated from your project. Paste values from another skin’s <span className="font-mono text-white/85">skin.ini</span> and apply them instantly.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleApply}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#E11D64] hover:bg-[#BE1252] text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Apply to Preview
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-white/[0.07] hover:bg-white/[0.12] text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#86EFAC]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={() => downloadTextFile(draft, 'skin.ini')}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-white/[0.1] text-[#D1D6E2] hover:bg-white/[0.06] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download
          </button>
        </div>
      </div>

      {feedback && <p className="text-xs text-[#86EFAC]">{feedback}</p>}

      <div className="rounded-xl border border-white/[0.08] bg-[#13161E] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2 border-b border-white/[0.06] bg-[#151821] text-xs font-mono text-[#8F98AA]">
          <span>skin.ini · Version {config.version}</span>
          <span>{draft.split(/\r?\n/).length} lines</span>
        </div>
        <textarea
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setFeedback(null);
          }}
          spellCheck={false}
          aria-label="skin.ini editor"
          className="w-full min-h-[480px] p-4 bg-[#0E1015] text-[13px] leading-relaxed font-mono text-[#E2E8F0] outline-none resize-y"
        />
      </div>
    </div>
  );
};
