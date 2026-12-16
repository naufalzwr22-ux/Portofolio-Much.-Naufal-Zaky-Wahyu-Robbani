import { Compass, Layers, PenTool, Send } from 'lucide-react';
import type { AppearanceConfig, ProcessStep } from '../types/portfolio';

interface CreativeProcessProps {
  steps: ProcessStep[];
  appearance: AppearanceConfig;
  radiusPx: number;
}

const STEP_ICONS = [Compass, Layers, PenTool, Send];

export function CreativeProcess({
  steps,
  appearance,
  radiusPx,
}: CreativeProcessProps) {
  return (
    <section
      id="process"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-24 space-y-8 sm:space-y-12"
    >
      <div className="space-y-1.5 sm:space-y-2 border-b border-[#202020]/10 pb-5 sm:pb-6">
        <p className="font-mono text-xs uppercase tracking-widest text-[#777777]">
          Workflow
        </p>
        <h2
          className="font-display text-2xl sm:text-4xl font-bold tracking-tight break-words"
          style={{ color: appearance.textColor }}
        >
          From Idea to Visual Impact
        </h2>
      </div>

      {/* Horizontal timeline on desktop (lg+), clean vertical connected timeline on mobile & tablet */}
      <div className="relative flex flex-col lg:grid lg:grid-cols-4 gap-5 lg:gap-6">
        {/* Desktop Horizontal Connector Rule */}
        <div
          aria-hidden="true"
          className="hidden lg:block absolute top-11 left-8 right-8 h-px bg-[#202020]/15 pointer-events-none"
        />

        {steps.map((step, idx) => {
          const Icon = STEP_ICONS[idx % STEP_ICONS.length];
          const isLast = idx === steps.length - 1;
          return (
            <div
              key={step.id}
              className="relative flex items-start gap-3.5 sm:gap-4 lg:block lg:p-6 lg:border lg:border-[#202020]/12 lg:bg-white lg:space-y-4 min-w-0"
              style={{ borderRadius: `${radiusPx}px` }}
            >
              {!isLast && (
                <div
                  aria-hidden="true"
                  className="lg:hidden absolute left-[22px] top-12 -bottom-6 w-px bg-[#202020]/20 pointer-events-none"
                />
              )}

              <div className="relative z-10 flex items-center lg:justify-between shrink-0 pt-1 lg:pt-0">
                <div
                  className="w-11 h-11 rounded-xl border border-[#202020]/15 flex items-center justify-center shadow-xs"
                  style={{ backgroundColor: appearance.primaryYellow }}
                >
                  <Icon className="w-5 h-5 text-[#202020]" aria-hidden="true" />
                </div>
                <span className="hidden lg:inline font-mono text-sm font-semibold text-[#777777]">
                  {step.number}
                </span>
              </div>

              <div
                className="flex-1 min-w-0 p-4 border border-[#202020]/12 bg-white space-y-1.5 lg:p-0 lg:border-0 lg:bg-transparent lg:pt-1"
                style={{ borderRadius: `${radiusPx}px` }}
              >
                <div className="flex items-center justify-between gap-2 lg:block">
                  <h3 className="font-display text-base sm:text-lg font-bold tracking-tight text-[#202020] break-words">
                    {step.title}
                  </h3>
                  <span className="lg:hidden font-mono text-xs font-semibold text-[#777777] shrink-0">
                    {step.number}
                  </span>
                </div>
                <p className="text-sm text-[#202020]/75 leading-relaxed break-words">
                  {step.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
