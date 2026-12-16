import { Pencil, Wrench } from 'lucide-react';
import type { AppearanceConfig, SkillGroup, SoftwareItem } from '../types/portfolio';

interface SkillsSectionProps {
  skillGroups: SkillGroup[];
  softwareTools: SoftwareItem[];
  appearance: AppearanceConfig;
  radiusPx: number;
  canEdit?: boolean;
  onEditSkills: () => void;
}

export function SkillsSection({
  skillGroups,
  softwareTools,
  appearance,
  radiusPx,
  canEdit = false,
  onEditSkills,
}: SkillsSectionProps) {
  return (
    <section
      id="skills"
      className="border-y border-[#202020]/10 bg-white/80 py-14 sm:py-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-14">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 border-b border-[#202020]/10 pb-5 sm:pb-6">
          <div className="space-y-1.5 sm:space-y-2 min-w-0">
            <p className="font-mono text-xs uppercase tracking-widest text-[#777777]">
              Capabilities
            </p>
            <h2
              className="font-display text-2xl sm:text-4xl font-bold tracking-tight break-words"
              style={{ color: appearance.textColor }}
            >
              My Creative Toolkit
            </h2>
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={onEditSkills}
              className="inline-flex items-center gap-1.5 min-h-[40px] py-2 -my-1 text-xs font-semibold text-[#202020] underline underline-offset-4 hover:opacity-75 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit Skills & Software</span>
            </button>
          )}
        </div>

        {/* 4 Skill Category Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {skillGroups.map((group) => (
            <div
              key={group.id}
              className="p-4 sm:p-7 border border-[#202020]/12 bg-[#FAFAF7] space-y-4 sm:space-y-5 min-w-0"
              style={{ borderRadius: `${radiusPx}px` }}
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#202020]/10 pb-3">
                <h3 className="font-display text-base sm:text-lg font-bold tracking-tight text-[#202020] break-words min-w-0">
                  {group.category}
                </h3>
                <span className="font-mono text-xs text-[#777777] shrink-0">
                  {group.items.length} skills
                </span>
              </div>

              <ul className="space-y-3 sm:space-y-3.5">
                {group.items.map((skill) => (
                  <li key={skill.id} className="space-y-0.5 min-w-0">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-medium text-sm sm:text-base text-[#202020] break-words min-w-0">
                        {skill.name}
                      </span>
                      {skill.proficiencyLabel && (
                        <span className="font-mono text-xs text-[#777777] shrink-0">
                          {skill.proficiencyLabel}
                        </span>
                      )}
                    </div>
                    {skill.description && (
                      <p className="text-xs sm:text-sm text-[#777777] leading-relaxed break-words">
                        {skill.description}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Separate Software & Tools Section */}
        <div className="space-y-5 sm:space-y-6 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Wrench className="w-4 h-4 text-[#202020] shrink-0" aria-hidden="true" />
              <h3 className="font-display text-lg sm:text-2xl font-bold text-[#202020] break-words">
                Software & Creative Tools
              </h3>
            </div>
            {canEdit && (
              <p className="text-xs text-[#777777]">
                Add only tools you personally use via Edit Portfolio Mode.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {softwareTools.map((sw) => {
              const hideEditorPrompt = !canEdit && sw.isPlaceholder;
              const displayName = hideEditorPrompt
                ? `${sw.domain} Workflow`
                : sw.name;
              const displayNote =
                !canEdit && sw.note.toLowerCase().includes('edit portfolio')
                  ? 'Creative production & post-processing stack.'
                  : sw.note;
              return (
                <div
                  key={sw.id}
                  className="p-4 sm:p-5 border border-[#202020]/15 bg-white space-y-1.5 sm:space-y-2 min-w-0"
                  style={{ borderRadius: `${radiusPx}px` }}
                >
                  <p className="font-mono text-xs uppercase text-[#777777] break-words">
                    {sw.domain}
                  </p>
                  <p className="font-display text-base sm:text-lg font-bold text-[#202020] break-words">
                    {displayName}
                  </p>
                  {displayNote && (
                    <p className="text-xs text-[#777777] leading-relaxed break-words">
                      {displayNote}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
