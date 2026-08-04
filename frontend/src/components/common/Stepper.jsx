import React from 'react';
import { Check } from 'lucide-react';

export function Stepper({ steps, currentStep }) {
  const currentIndex = steps.findIndex((s) => s.id === currentStep);

  return (
    <div className="stepper">
      {steps.map((step, idx) => {
        let statusClass = '';
        if (idx < currentIndex) statusClass = 'done';
        else if (idx === currentIndex) statusClass = 'current';

        return (
          <div key={step.id} className={`st ${statusClass}`}>
            <div className="sdot">
              {idx < currentIndex ? <Check size={12} strokeWidth={3} /> : idx + 1}
            </div>
            <div className="slabel">{step.label}</div>
          </div>
        );
      })}
    </div>
  );
}
