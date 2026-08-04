import React from 'react';

export function Seg({ options, value, onChange, className = '' }) {
  return (
    <div className={`seg ${className}`}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          className={value === opt.value ? 'active' : ''}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
