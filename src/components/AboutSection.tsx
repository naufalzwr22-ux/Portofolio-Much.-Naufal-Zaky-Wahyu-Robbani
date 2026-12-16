import { GraduationCap, Pencil } from 'lucide-react';
import type { AppearanceConfig, PersonalInfo, ProfilePhotoConfig } from '../types/portfolio';
import { ProfilePhoto } from './ProfilePhoto';

interface AboutSectionProps {
  personal: PersonalInfo;
  profilePhoto: ProfilePhotoConfig;
  appearance: AppearanceConfig;
  radiusPx: number;
  canEdit?: boolean;
  onEditAbout: () => void;
}

export function AboutSection({
  personal,
  profilePhoto,
  appearance,
  radiusPx,
  canEdit = false,
  onEditAbout,
}: AboutSectionProps) {
  const paragraphs = personal.aboutBody
    .split('\n\n')
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <section
      id="about"
      className="border-y border-[#202020]/10 bg-white/80 py-14 sm:py-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 border-b border-[#202020]/10 pb-5 sm:pb-6">
          <div className="space-y-1.5 sm:space-y-2 min-w-0">
            <p className="font-mono text-xs uppercase tracking-widest text-[#777777]">
              About Me
            </p>
            <h2
              className="font-display text-2xl sm:text-4xl font-bold tracking-tight break-words"
              style={{ color: appearance.textColor }}
            >
              {personal.aboutTitle}
            </h2>
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={onEditAbout}
              className="inline-flex items-center gap-1.5 min-h-[40px] py-2 -my-1 text-xs font-semibold text-[#202020] underline underline-offset-4 hover:opacity-75 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit About Text</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Optional Compact Portrait */}
          {personal.showPhotoInAbout && (
            <div className="lg:col-span-4 max-w-[260px] sm:max-w-xs w-full mx-auto lg:mx-0">
              <ProfilePhoto
                photo={profilePhoto}
                primaryYellow={appearance.primaryYellow}
                radiusPx={radiusPx}
                compact
                onEditPhoto={canEdit ? onEditAbout : undefined}
              />
            </div>
          )}

          {/* Editorial Bio + Education + Interests */}
          <div
            className={`${
              personal.showPhotoInAbout ? 'lg:col-span-8' : 'lg:col-span-12'
            } min-w-0 space-y-6 sm:space-y-8`}
          >
            <div className="space-y-4 text-[15px] sm:text-lg leading-relaxed max-w-prose">
              {paragraphs.map((para, i) => (
                <p key={i} className="text-[#202020]/90 break-words">
                  {para}
                </p>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 pt-4 border-t border-[#202020]/10">
              <div
                className="p-4 sm:p-5 border border-[#202020]/10 bg-[#FAFAF7] min-w-0"
                style={{ borderRadius: `${radiusPx}px` }}
              >
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#777777]">
                  <GraduationCap className="w-4 h-4 text-[#202020] shrink-0" aria-hidden="true" />
                  <span>Educational Background</span>
                </div>
                <p className="font-display text-base sm:text-lg font-bold text-[#202020] mt-2 break-words">
                  {personal.education}
                </p>
              </div>

              <div
                className="p-4 sm:p-5 border border-[#202020]/10 bg-[#FAFAF7] min-w-0"
                style={{ borderRadius: `${radiusPx}px` }}
              >
                <p className="text-xs font-mono uppercase tracking-wider text-[#777777]">
                  Creative Focus & Interests
                </p>
                <p className="text-sm font-medium text-[#202020] mt-2 leading-relaxed break-words">
                  {personal.creativeInterests.join(' · ')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
