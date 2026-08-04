import React from 'react';
import { useToastStore } from '../../hooks/useToast';
import { CheckCircle, AlertTriangle, XCircle, Info } from 'lucide-react';

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  if (toasts.length === 0) return null;

  const getIcon = (type) => {
    switch (type) {
      case 'success':
        return <CheckCircle size={18} style={{ color: 'var(--af-green)' }} />;
      case 'error':
        return <XCircle size={18} style={{ color: 'var(--af-red)' }} />;
      case 'warn':
        return <AlertTriangle size={18} style={{ color: 'var(--af-amber)' }} />;
      default:
        return <Info size={18} style={{ color: 'var(--af-gold)' }} />;
    }
  };

  return (
    <div className="toasts-wrapper">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast ${t.type}`}
          onClick={() => removeToast(t.id)}
          style={{ cursor: 'pointer' }}
        >
          {getIcon(t.type)}
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
