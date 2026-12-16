import { Pencil, Wrench } from 'lucide-react';
import type { AppearanceConfig, SkillGroup, SoftwareItem } from '../types/portfolio';

interface SkillsSectionProps {
  skillGroups: SkillGroup[];
  softwareTools: SoftwareItem[];
  appearance: AppearanceConfig;
  radiusPx: number;
  onEditSkills: () => void;
}

export function SkillsSection({
  skillGroups,
  softwareTools,
  appearance,
  radiusPx,
  onEditSkills,
}: SkillsSectionProps) {
  return (
    <section
      id="skills"
      className="border-y border-[#202020]/10 bg-white/80 py-20 sm:py-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#202020]/10 pb-6">
          <div className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-widest text-[#777777]">
              Capabilities
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight"
              style={{ color: appearance.textColor }}
            >
              My Creative Toolkit
            </h2>
          </div>

          <button
            type="button"
            onClick={onEditSkills}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#202020] underline underline-offset-4 hover:opacity-75 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Edit Skills & Software</span>
          </button>
        </div>

        {/* 4 Skill Category Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {skillGroups.map((group) => (
            <div
              key={group.id}
              className="p-6 sm:p-7 border border-[#202020]/12 bg-[#FAFAF7] space-y-5"
              style={{ borderRadius: `${radiusPx}px` }}
            >
              <div className="flex items-center justify-between border-b border-[#202020]/10 pb-3">
                <h3 className="font-display text-lg font-bold tracking-tight text-[#202020]">
                  {group.category}
                </h3>
                <span className="font-mono text-xs text-[#777777]">
                  {group.items.length} skills
                </span>
              </div>

              <ul className="space-y-3.5">
                {group.items.map((skill) => (
                  <li key={skill.id} className="space-y-0.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-medium text-sm sm:text-base text-[#202020]">
                        {skill.name}
                      </span>
                      {skill.proficiencyLabel && (
                        <span className="font-mono text-xs text-[#777777] shrink-0">
                          {skill.proficiencyLabel}
                        </span>
                      )}
                    </div>
                    {skill.description && (
                      <p className="text-xs sm:text-sm text-[#777777] leading-relaxed">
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
        <div className="space-y-6 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[#202020]" aria-hidden="true" />
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[#202020]">
                Software & Creative Tools
              </h3>
            </div>
            <p className="text-xs text-[#777777]">
              Add only tools you personally use via Edit Portfolio Mode.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {softwareTools.map((sw) => (
              <div
                key={sw.id}
                className="p-5 border border-[#202020]/15 bg-white space-y-2"
                style={{ borderRadius: `${radiusPx}px` }}
              >
                <p className="font-mono text-xs uppercase text-[#777777]">{sw.domain}</p>
                <p className="font-display text-lg font-bold text-[#202020]">{sw.name}</p>
                {sw.note && <p className="text-xs text-[#777777] leading-relaxed">{sw.note}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
