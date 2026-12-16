import { useState } from 'react';
import type { AppearanceConfig, RadiusPreset, TypographyPreset } from '../types/portfolio';
import { ensureAccessibleAppearance, getContrastRatio } from '../utils/portfolioLogic';
import { DEFAULT_PORTFOLIO } from '../data/defaultPortfolio';

interface ThemeEditorProps {
  appearance: AppearanceConfig;
  onChange: (next: AppearanceConfig) => void;
}

const BG_PRESETS = [
  { label: 'Cream (Default)', hex: '#FFF9E8' },
  { label: 'Off-White', hex: '#FAFAF7' },
  { label: 'Pure White', hex: '#FFFFFF' },
  { label: 'Soft Yellow', hex: '#FFF2BF' },
];

const YELLOW_PRESETS = [
  { label: 'Signature Yellow', hex: '#FFD43B' },
  { label: 'Warm Gold', hex: '#F5C542' },
  { label: 'Sunburst', hex: '#FACC15' },
];

export function ThemeEditor({ appearance, onChange }: ThemeEditorProps) {
  const [contrastNotice, setContrastNotice] = useState('');

  const updateSafe = (partial: Partial<AppearanceConfig>) => {
    const candidate = { ...appearance, ...partial };
    const checked = ensureAccessibleAppearance(
      candidate,
      DEFAULT_PORTFOLIO.appearance
    );
    setContrastNotice(checked.adjusted && checked.reason ? checked.reason : '');
    onChange(checked.appearance);
  };

  const ratio = getContrastRatio(appearance.backgroundColor, appearance.textColor);

  return (
    <div className="space-y-6">
      {/* Yellow Signature Palette */}
      <div className="p-4 rounded-xl border border-[#202020]/12 bg-white space-y-4">
        <p className="text-xs font-semibold text-[#202020]">
          Yellow Brand Accent & Palette
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {YELLOW_PRESETS.map((p) => (
            <button
              key={p.hex}
              type="button"
              onClick={() => updateSafe({ primaryYellow: p.hex })}
              className={`inline-flex items-center gap-2 px-3 min-h-[40px] py-1.5 rounded-lg text-xs border cursor-pointer ${
                appearance.primaryYellow.toUpperCase() === p.hex
                  ? 'border-[#202020] font-semibold'
                  : 'border-[#202020]/15'
              }`}
            >
              <span
                className="w-3.5 h-3.5 rounded-full border border-[#202020]/20 shrink-0"
                style={{ backgroundColor: p.hex }}
              />
              <span>{p.label}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <label className="space-y-1 text-xs min-w-0">
            <span className="block text-[#777777]">Primary Yellow</span>
            <input
              type="color"
              value={appearance.primaryYellow}
              onChange={(e) => updateSafe({ primaryYellow: e.target.value })}
              className="w-full h-11 rounded border border-[#202020]/15 cursor-pointer"
            />
          </label>
          <label className="space-y-1 text-xs min-w-0">
            <span className="block text-[#777777]">Secondary Yellow</span>
            <input
              type="color"
              value={appearance.secondaryYellow}
              onChange={(e) => updateSafe({ secondaryYellow: e.target.value })}
              className="w-full h-11 rounded border border-[#202020]/15 cursor-pointer"
            />
          </label>
          <label className="space-y-1 text-xs min-w-0">
            <span className="block text-[#777777]">Background</span>
            <input
              type="color"
              value={appearance.backgroundColor}
              onChange={(e) => updateSafe({ backgroundColor: e.target.value })}
              className="w-full h-11 rounded border border-[#202020]/15 cursor-pointer"
            />
          </label>
          <label className="space-y-1 text-xs min-w-0">
            <span className="block text-[#777777]">Text Color</span>
            <input
              type="color"
              value={appearance.textColor}
              onChange={(e) => updateSafe({ textColor: e.target.value })}
              className="w-full h-11 rounded border border-[#202020]/15 cursor-pointer"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] text-[#777777] w-full sm:w-auto">Quick Background:</span>
          {BG_PRESETS.map((bg) => (
            <button
              key={bg.hex}
              type="button"
              onClick={() => updateSafe({ backgroundColor: bg.hex })}
              className="px-3 min-h-[38px] py-1.5 rounded border border-[#202020]/15 text-xs font-medium cursor-pointer"
              style={{ backgroundColor: bg.hex, color: '#202020' }}
            >
              {bg.label}
            </button>
          ))}
        </div>

        <p className="text-[11px] font-mono text-[#777777]">
          Contrast Ratio: {ratio.toFixed(1)}:1 (WCAG AA requires 4.5:1+)
        </p>

        {contrastNotice && (
          <p className="text-xs font-medium text-amber-800 bg-[#FFF2BF] p-2.5 rounded-lg" role="status">
            {contrastNotice}
          </p>
        )}
      </div>

      {/* Typography & Border Radius */}
      <div className="p-4 rounded-xl border border-[#202020]/12 bg-white space-y-4">
        <div>
          <label
            htmlFor="theme-typography"
            className="block text-xs font-semibold text-[#202020] mb-1.5"
          >
            Typography Pairing
          </label>
          <select
            id="theme-typography"
            value={appearance.typography}
            onChange={(e) =>
              updateSafe({ typography: e.target.value as TypographyPreset })
            }
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#202020]/15 bg-[#FAFAF7] text-base sm:text-xs text-[#202020]"
          >
            <option value="editorial-bricolage">
              Bricolage Grotesque + DM Sans (Editorial Default)
            </option>
            <option value="modern-manrope">
              Manrope + DM Sans (Clean Geometric Studio)
            </option>
            <option value="studio-jakarta">
              Plus Jakarta Sans (Contemporary Minimal)
            </option>
          </select>
        </div>

        <div>
          <span className="block text-xs font-semibold text-[#202020] mb-2">
            Border Radius Style
          </span>
          <div className="grid grid-cols-1 min-[400px]:grid-cols-3 gap-2">
            {(
              [
                { id: 'sharp', label: 'Sharp (6px)' },
                { id: 'editorial', label: 'Editorial (16px)' },
                { id: 'soft', label: 'Soft (24px)' },
              ] as { id: RadiusPreset; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateSafe({ radius: opt.id })}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs border cursor-pointer ${
                  appearance.radius === opt.id
                    ? 'border-[#202020] bg-[#FFD43B] font-semibold text-[#202020]'
                    : 'border-[#202020]/15 bg-[#FAFAF7] text-[#202020]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
