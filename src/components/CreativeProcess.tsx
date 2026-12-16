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
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24 space-y-12"
    >
      <div className="space-y-2 border-b border-[#202020]/10 pb-6">
        <p className="font-mono text-xs uppercase tracking-widest text-[#777777]">
          Workflow
        </p>
        <h2
          className="font-display text-3xl sm:text-4xl font-bold tracking-tight"
          style={{ color: appearance.textColor }}
        >
          From Idea to Visual Impact
        </h2>
      </div>

      {/* Horizontal timeline on desktop, vertical timeline on mobile */}
      <div className="relative grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Desktop Connector Rule */}
        <div
          aria-hidden="true"
          className="hidden lg:block absolute top-11 left-8 right-8 h-px bg-[#202020]/15 pointer-events-none"
        />

        {steps.map((step, idx) => {
          const Icon = STEP_ICONS[idx % STEP_ICONS.length];
          return (
            <div
              key={step.id}
              className="relative p-6 border border-[#202020]/12 bg-white space-y-4"
              style={{ borderRadius: `${radiusPx}px` }}
            >
              <div className="flex items-center justify-between">
                <div
                  className="relative z-10 w-11 h-11 rounded-xl border border-[#202020]/15 flex items-center justify-center"
                  style={{ backgroundColor: appearance.primaryYellow }}
                >
                  <Icon className="w-5 h-5 text-[#202020]" aria-hidden="true" />
                </div>
                <span className="font-mono text-sm font-semibold text-[#777777]">
                  {step.number}
                </span>
              </div>

              <div className="space-y-2 pt-1">
                <h3 className="font-display text-lg font-bold tracking-tight text-[#202020]">
                  {step.title}
                </h3>
                <p className="text-sm text-[#202020]/75 leading-relaxed">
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
