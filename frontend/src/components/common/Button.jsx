import React from 'react';

export function Button({
  children,
  variant = 'default',
  size = 'md',
  block = false,
  className = '',
  disabled = false,
  onClick,
  type = 'button',
  icon: Icon,
  ...props
}) {
  let btnClass = 'btn ';
  if (variant !== 'default') btnClass += `btn-${variant} `;
  if (size === 'sm') btnClass += 'btn-sm ';
  if (size === 'lg') btnClass += 'btn-lg ';
  if (size === 'icon') btnClass += 'btn-icon ';
  if (block) btnClass += 'btn-block ';
  btnClass += className;

  return (
    <button
      type={type}
      className={btnClass.trim()}
      disabled={disabled}
      onClick={onClick}
      {...props}
    >
      {Icon && <Icon size={size === 'sm' ? 14 : 18} />}
      {children}
    </button>
  );
}
