import { CheckCircle2, Circle } from 'lucide-react';

interface Props {
  currentStep: 1 | 2 | 3 | 4 | 5;
}

const STEPS = [
  { id: 1, label: 'Report Filed' },
  { id: 2, label: 'AI Matched' },
  { id: 3, label: 'Ownership Verified' },
  { id: 4, label: 'Admin Approved' },
  { id: 5, label: 'Item Returned' },
];

export function RecoveryTimeline({ currentStep }: Props) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
        Recovery Timeline
      </p>
      <div className="grid grid-cols-5 gap-2">
        {STEPS.map((step) => {
          const done = step.id <= currentStep;
          return (
            <div key={step.id} className="flex flex-col items-center text-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center mb-1.5 ${
                  done ? 'bg-blue-900 text-amber-400' : 'bg-slate-100 text-slate-400'
                }`}
              >
                {done ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
              </div>
              <span
                className={`text-[11px] sm:text-xs font-medium leading-tight ${
                  done ? 'text-blue-950 font-semibold' : 'text-slate-400'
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
