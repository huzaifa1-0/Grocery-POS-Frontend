import React from 'react';

export function Chip({ label, active, onClick, icon, count }) {
  return (
    <div className={`chip ${active ? 'active' : ''}`} onClick={onClick}>
      <span className="hstack gap-6">
        {icon && <span>{icon}</span>}
        <span>{label}</span>
        {typeof count !== 'undefined' && (
          <span
            style={{
              fontSize: 10,
              padding: '1px 6px',
              borderRadius: 99,
              background: active ? 'var(--af-gold)' : 'var(--af-line-2)',
              color: active ? '#2b210a' : 'var(--af-text)',
            }}
          >
            {count}
          </span>
        )}
      </span>
    </div>
  );
}
