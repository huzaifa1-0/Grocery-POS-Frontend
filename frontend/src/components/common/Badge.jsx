import React from 'react';

export function Badge({ color = 'grey', dot = false, children, className = '' }) {
  return (
    <span className={`badge badge-${color} ${className}`}>
      {dot && <span className={`dot dot-${color === 'gold' || color === 'blue' ? 'green' : color}`} />}
      {children}
    </span>
  );
}
