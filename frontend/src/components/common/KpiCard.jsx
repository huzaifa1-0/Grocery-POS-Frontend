import React from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

export function KpiCard({ label, value, delta, deltaUp = true, subText }) {
  return (
    <div className="kpi">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      {(delta || subText) && (
        <div className={`delta ${deltaUp ? 'up' : 'down'} hstack gap-4`}>
          {delta && (
            <>
              {deltaUp ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
              <span>{delta}</span>
            </>
          )}
          {subText && <span className="muted" style={{ fontWeight: 'normal', marginLeft: 4 }}>{subText}</span>}
        </div>
      )}
    </div>
  );
}
