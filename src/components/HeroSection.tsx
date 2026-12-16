import { ArrowRight, Film, ImageIcon, Mail } from 'lucide-react';
import type { AppearanceConfig, HeroConfig, PersonalInfo } from '../types/portfolio';

interface HeroSectionProps {
  personal: PersonalInfo;
  hero: HeroConfig;
  appearance: AppearanceConfig;
  radiusPx: number;
  visualCount: number;
  videoCount: number;
  onExploreWork: () => void;
  onExploreVideos: () => void;
  onContactMe: () => void;
}

export function HeroSection({
  personal,
  hero,
  appearance,
  radiusPx,
  visualCount,
  videoCount,
  onExploreWork,
  onExploreVideos,
  onContactMe,
}: HeroSectionProps) {
  const highlightSet = new Set(
    hero.highlightedWords
      .split(',')
      .map((w) => w.trim().toLowerCase())
      .filter(Boolean)
  );

  const renderHeadlineLine = (line: string) => {
    const tokens = line.split(' ');
    return tokens.map((word, idx) => {
      const clean = word.toLowerCase();
      const bare = clean.replace(/[.,!?;:]/g, '');
      const isHighlighted = highlightSet.has(clean) || highlightSet.has(bare);

      return (
        <span key={`${word}-${idx}`}>
          {isHighlighted ? (
            <span
              className="inline-block px-2 py-0.5 -mx-1 rounded-md text-[#202020]"
              style={{ backgroundColor: appearance.primaryYellow }}
            >
              {word}
            </span>
          ) : (
            word
          )}
          {idx < tokens.length - 1 ? ' ' : ''}
        </span>
      );
    });
  };

  const isPhotoLeft = hero.layout === 'photo-left';

  return (
    <section
      id="home"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-16 sm:pb-24"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
        {/* Primary Typographic Hero */}
        <div
          className={`lg:col-span-8 min-w-0 space-y-6 sm:space-y-8 ${
            isPhotoLeft ? 'lg:order-2' : 'lg:order-1'
          }`}
        >
          <div className="space-y-4 sm:space-y-5">
            <p className="font-mono text-[11px] sm:text-xs tracking-widest uppercase text-[#777777]">
              {hero.sectionLabel}
            </p>

            <h1
              className="font-display font-extrabold tracking-tight leading-[1.08] break-words"
              style={{
                fontSize: 'clamp(1.95rem, 5.2vw, 4.35rem)',
                textWrap: 'balance',
                color: appearance.textColor,
              }}
            >
              {hero.headlineLines.map((line, i) => (
                <span key={i} className="block">
                  {renderHeadlineLine(line)}
                </span>
              ))}
            </h1>

            <div className="pt-1 space-y-1">
              <p
                className="font-display text-base sm:text-xl font-bold break-words"
                style={{ color: appearance.textColor }}
              >
                {personal.fullName}
              </p>
              <p className="text-xs sm:text-sm font-medium text-[#777777] leading-relaxed break-words">
                {personal.professionalTitle} <span aria-hidden="true">·</span>{' '}
                {personal.professionalDescription}
              </p>
            </div>

            <p className="text-sm sm:text-lg leading-relaxed max-w-2xl opacity-85">
              {hero.supportingDescription}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onExploreWork}
              className="w-full min-[400px]:w-auto inline-flex items-center justify-center gap-2 px-5 sm:px-6 min-h-[44px] py-3 text-sm font-semibold text-[#202020] border border-[#202020]/15 shadow-xs transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]"
              style={{
                backgroundColor: appearance.primaryYellow,
                borderRadius: `${Math.min(radiusPx, 12)}px`,
              }}
            >
              <span>{hero.exploreButtonLabel}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onContactMe}
              className="w-full min-[400px]:w-auto inline-flex items-center justify-center gap-2 px-5 sm:px-6 min-h-[44px] py-3 text-sm font-semibold border border-[#202020]/25 bg-white hover:bg-[#FAFAF7] text-[#202020] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]"
              style={{
                borderRadius: `${Math.min(radiusPx, 12)}px`,
              }}
            >
              <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{hero.contactButtonLabel}</span>
            </button>
          </div>
        </div>

        {/* Right Editorial Index: Direct Routing to Separated Design vs Video Galleries */}
        <div
          className={`lg:col-span-4 min-w-0 grid grid-cols-1 min-[400px]:grid-cols-2 lg:grid-cols-1 gap-3 ${
            isPhotoLeft ? 'lg:order-1' : 'lg:order-2'
          }`}
        >
          <button
            type="button"
            onClick={onExploreWork}
            className="w-full min-h-[44px] text-left p-4 sm:p-5 bg-white border border-[#202020]/15 hover:border-[#202020]/40 transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer flex items-start justify-between gap-3 sm:gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]"
            style={{ borderRadius: `${radiusPx}px` }}
          >
            <div className="space-y-1 sm:space-y-1.5 min-w-0">
              <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-[#777777] truncate">
                01 · Visuals ({visualCount})
              </p>
              <p className="font-display text-sm sm:text-lg font-bold text-[#202020] leading-snug">
                Graphic Design & Photo Gallery
              </p>
              <p className="text-xs text-[#202020]/70 leading-relaxed min-[400px]:hidden sm:block">
                Posters, branding layouts, photo retouching, and customizable multi-slot image showcases.
              </p>
            </div>
            <div
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 border border-[#202020]/10"
              style={{ backgroundColor: appearance.primaryYellow }}
            >
              <ImageIcon className="w-4 h-4 sm:w-5 sm:h-5 text-[#202020]" aria-hidden="true" />
            </div>
          </button>

          <button
            type="button"
            onClick={onExploreVideos}
            className="w-full min-h-[44px] text-left p-4 sm:p-5 bg-[#202020] text-white border border-[#202020] hover:opacity-95 transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer flex items-start justify-between gap-3 sm:gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD43B]"
            style={{ borderRadius: `${radiusPx}px` }}
          >
            <div className="space-y-1 sm:space-y-1.5 min-w-0">
              <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-white/65 truncate">
                02 · Videos ({videoCount})
              </p>
              <p className="font-display text-sm sm:text-lg font-bold text-white leading-snug">
                Video Reels & Timeline Cuts
              </p>
              <p className="text-xs text-white/75 leading-relaxed min-[400px]:hidden sm:block">
                Short-form vertical Reels (cinematic & simple documentation) and horizontal long-form edits.
              </p>
            </div>
            <div
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 text-[#202020]"
              style={{ backgroundColor: appearance.primaryYellow }}
            >
              <Film className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            </div>
          </button>
        </div>
      </div>
    </section>
  );
}
