import { CheckCircle2, Circle } from 'lucide-react';

interface Props {
  currentStep: 1 | 2 | 3 | 4 | 5;
}

const STEPS = [
  { id: 1, label: 'Report Filed' },
  { id: 2, label: 'AI Matched' },
  { id: 3, label: 'Verified' },
  { id: 4, label: 'Approved' },
  { id: 5, label: 'Returned' },
];

export function RecoveryTimeline({ currentStep }: Props) {
  return (
    <div className="bg-surface-container-lowest rounded-[16px] border border-outline-variant/60 p-4 sm:p-5 shadow-card">
      <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-3.5">
        Recovery Timeline
      </p>
      <div className="grid grid-cols-5 gap-2 relative">
        {STEPS.map((step) => {
          const done = step.id <= currentStep;
          return (
            <div key={step.id} className="flex flex-col items-center text-center relative z-10">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center mb-1.5 transition-colors ${
                  done
                    ? 'bg-primary text-accent shadow-sm'
                    : 'bg-surface-container text-outline border border-outline-variant/60'
                }`}
              >
                {done ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-4 h-4" />}
              </div>
              <span
                className={`text-[11px] sm:text-xs font-medium leading-tight ${
                  done ? 'text-on-surface font-semibold' : 'text-on-surface-variant'
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
