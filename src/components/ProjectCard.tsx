import { ArrowUpRight, Film, ImageIcon } from 'lucide-react';
import type { PortfolioProject } from '../types/portfolio';
import { useResolvedMedia } from '../hooks/useResolvedMedia';

interface ProjectCardProps {
  project: PortfolioProject;
  primaryYellow: string;
  radiusPx: number;
  isFeaturedLayout?: boolean;
  onSelect: (project: PortfolioProject) => void;
}

export function ProjectCard({
  project,
  primaryYellow,
  radiusPx,
  isFeaturedLayout = false,
  onSelect,
}: ProjectCardProps) {
  const { src } = useResolvedMedia(project.coverMediaRef);
  const accent = project.colorPalette[0] || primaryYellow;

  return (
    <button
      type="button"
      onClick={() => onSelect(project)}
      className={`group relative w-full min-w-0 flex flex-col overflow-hidden border border-[#202020]/15 bg-white text-left transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202020] cursor-pointer ${
        isFeaturedLayout ? 'md:col-span-2' : 'col-span-1'
      }`}
      style={{ borderRadius: `${radiusPx}px` }}
    >
      {/* Visual Cover Container — adapts to uploaded image proportions without cropping */}
      <div
        className={`relative w-full overflow-hidden ${
          src ? 'bg-[#FAFAF7]' : 'min-h-[116px] sm:min-h-[240px] bg-[#FAFAF7] flex'
        }`}
      >
        {src ? (
          <img
            src={src}
            alt={project.title}
            referrerPolicy="no-referrer"
            className="w-full h-auto max-h-[260px] sm:max-h-[560px] object-contain block mx-auto transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full flex-1 min-h-[116px] sm:min-h-[240px] relative flex flex-col justify-between p-3 sm:p-6 select-none bg-[#FAFAF7]">
            {/* Swiss Geometric Placeholder Motif */}
            <svg
              viewBox="0 0 400 260"
              className="absolute inset-0 w-full h-full pointer-events-none opacity-30 sm:opacity-100"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
            >
              <rect width="400" height="260" fill="#FAFAF7" />
              <line x1="0" y1="130" x2="400" y2="130" stroke="#202020" strokeOpacity="0.06" />
              <line x1="260" y1="0" x2="260" y2="260" stroke="#202020" strokeOpacity="0.06" />
              <circle
                cx="335"
                cy="185"
                r="58"
                fill={accent}
                fillOpacity={accent.toLowerCase() === '#202020' ? 0.14 : 0.85}
              />
              <rect x="292" y="42" width="66" height="40" fill="#202020" fillOpacity="0.06" />
            </svg>

            <div className="relative z-10 flex items-center justify-between text-[9px] sm:text-[11px] font-mono text-[#202020]/75 gap-1">
              <span className="truncate">{project.category.toUpperCase()}</span>
              <span className="hidden sm:inline-flex items-center gap-1 shrink-0">
                {project.category === 'Video Editing' ? (
                  <Film className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{project.contextLabel}</span>
              </span>
            </div>

            <div className="relative z-10 my-auto py-1 sm:py-4 pr-2 sm:pr-16">
              <span
                className="inline-block px-1.5 py-0.5 sm:px-2.5 sm:py-1 text-[9px] sm:text-[11px] font-mono font-semibold text-[#202020] rounded"
                style={{ backgroundColor: primaryYellow }}
              >
                YOUR PROJECT HERE
              </span>
              <p className="font-display text-xs sm:text-xl font-bold text-[#202020] mt-1.5 sm:mt-2.5 max-w-[22ch] leading-snug line-clamp-2">
                {project.title}
              </p>
            </div>
          </div>
        )}

        {/* Hover View Project Indicator (Desktop enhancement; arrow icon below stays always visible for touch) */}
        <div className="hidden sm:block absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
          <span
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#202020] border border-[#202020]/15 shadow-sm"
            style={{ backgroundColor: primaryYellow }}
          >
            <span>View Project</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        </div>
      </div>

      {/* Clean Unboxed Card Footer */}
      <div className="p-3 sm:p-5 border-t border-[#202020]/10 bg-white space-y-1 sm:space-y-2 w-full min-w-0">
        <p className="text-[10px] sm:text-xs text-[#777777] truncate">
          {project.category}
          <span className="hidden sm:inline">
            {' '}
            <span aria-hidden="true">·</span> {project.contextLabel}
          </span>
          {project.category !== 'Video Editing' && (
            <>
              {' '}
              <span aria-hidden="true">·</span> {1 + project.additionalMediaRefs.length}{' '}
              {1 + project.additionalMediaRefs.length === 1 ? 'slot' : 'slots'}
            </>
          )}
        </p>

        <div className="flex items-start justify-between gap-1.5 sm:gap-3">
          <h3 className="font-display text-xs sm:text-lg font-bold text-[#202020] leading-snug line-clamp-2 break-words">
            {project.title}
          </h3>
          <ArrowUpRight
            className="w-4 h-4 text-[#202020]/60 shrink-0 mt-0.5 sm:mt-1 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </div>

        <p className="text-[11px] sm:text-sm text-[#202020]/75 line-clamp-2 leading-snug sm:leading-relaxed">
          {project.shortDescription}
        </p>

        <p className="hidden sm:block text-xs font-mono text-[#777777] pt-1 truncate">
          {project.toolsUsed}
        </p>
      </div>
    </button>
  );
}
