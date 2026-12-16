import { useMemo, useState } from 'react';
import { Layers, Plus, Search, X } from 'lucide-react';
import type { AppearanceConfig, PortfolioProject } from '../types/portfolio';
import { filterVisualProjects, type VisualCategory } from '../utils/portfolioLogic';
import { ProjectCard } from './ProjectCard';

interface PortfolioGalleryProps {
  projects: PortfolioProject[];
  appearance: AppearanceConfig;
  radiusPx: number;
  canEdit?: boolean;
  onSelectProject: (project: PortfolioProject) => void;
  onAddGraphicProject: () => void;
  onOpenProjectsManager: () => void;
}

const VISUAL_CATEGORIES: ('All Visuals' | VisualCategory)[] = [
  'All Visuals',
  'Graphic Design',
  'Photo Editing',
  'Photography',
  'Social Media Content',
];

export function PortfolioGallery({
  projects,
  appearance,
  radiusPx,
  canEdit = false,
  onSelectProject,
  onAddGraphicProject,
  onOpenProjectsManager,
}: PortfolioGalleryProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<'All Visuals' | VisualCategory>('All Visuals');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(
    () => filterVisualProjects(projects, selectedCategory, searchQuery),
    [projects, selectedCategory, searchQuery]
  );

  return (
    <section
      id="portfolio"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-24 space-y-5 sm:space-y-10"
    >
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6 border-b border-[#202020]/10 pb-5 sm:pb-8">
        <div className="space-y-2 sm:space-y-3 max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-widest text-[#777777]">
            Visual & Graphic Design Gallery
          </p>
          <h2
            className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight"
            style={{ color: appearance.textColor }}
          >
            Design & Image Works
          </h2>
          <p className="text-sm sm:text-base text-[#202020]/75 leading-relaxed">
            {canEdit
              ? 'Dedicated showcase for graphic design, photo editing, photography, and visual social content. Click any card to add or remove multiple image slots.'
              : 'Dedicated showcase for graphic design, photo editing, photography, and visual social content. Select any project to view full details and gallery frames.'}
          </p>
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 self-start lg:self-auto w-full sm:w-auto">
            <button
              type="button"
              onClick={onOpenProjectsManager}
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 min-h-[44px] py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm font-semibold text-[#202020] bg-white border border-[#202020]/20 hover:bg-[#FAFAF7] whitespace-nowrap shrink-0 cursor-pointer"
              style={{ borderRadius: `${Math.min(radiusPx, 12)}px` }}
            >
              <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              <span>Manage Image Slots</span>
            </button>

            <button
              type="button"
              onClick={onAddGraphicProject}
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 min-h-[44px] py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm font-semibold text-[#202020] border border-[#202020]/15 whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90"
              style={{
                backgroundColor: appearance.primaryYellow,
                borderRadius: `${Math.min(radiusPx, 12)}px`,
              }}
            >
              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              <span>Add Graphic Design</span>
            </button>
          </div>
        )}
      </div>

      {/* Category Filter Tabs + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        <div
          role="tablist"
          aria-label="Filter visual and graphic design projects"
          className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-white border border-[#202020]/10 max-w-full"
        >
          {VISUAL_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`min-h-[40px] sm:min-h-[42px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-[#202020] font-semibold' : 'text-[#777777] hover:text-[#202020]'
                }`}
                style={{
                  backgroundColor: active ? appearance.primaryYellow : 'transparent',
                }}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-64 min-w-0">
          <Search
            className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search design works..."
            aria-label="Search visual and graphic design projects"
            className="w-full min-h-[44px] pl-9 pr-10 py-2 rounded-lg border border-[#202020]/15 bg-white text-base sm:text-sm text-[#202020] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#202020]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear visual project search"
              className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-md text-[#777777] hover:text-[#202020] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 1-Column on narrow phones (<360px), Compact 2-Column Mobile Grid (360px+), Bento Grid on Desktop */}
      {filtered.length === 0 ? (
        <div
          className="border border-[#202020]/15 bg-white p-8 sm:p-12 text-center space-y-4"
          style={{ borderRadius: `${radiusPx}px` }}
        >
          <p className="font-display text-xl font-bold text-[#202020]">
            No visual works match this filter
          </p>
          <p className="text-sm text-[#777777]">
            {canEdit
              ? 'Try selecting another category or click Add Graphic Design to create a new project slot.'
              : 'Try selecting another category or clearing your search query.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All Visuals');
              setSearchQuery('');
            }}
            className="px-4 min-h-[44px] py-2 rounded-lg text-xs font-semibold bg-[#202020] text-white cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div
          data-testid="visual-works-grid"
          className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 items-start"
        >
          {filtered.map((project, idx) => {
            const useFeaturedSpan =
              selectedCategory === 'All Visuals' && project.featured && idx < 4;
            return (
              <ProjectCard
                key={project.id}
                project={project}
                primaryYellow={appearance.primaryYellow}
                radiusPx={radiusPx}
                isFeaturedLayout={useFeaturedSpan}
                onSelect={onSelectProject}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
