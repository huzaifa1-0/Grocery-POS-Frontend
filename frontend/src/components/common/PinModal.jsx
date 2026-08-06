import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { useRbacStore, verifyManagerPin } from '../../hooks/useRbac';
import { useToast } from '../../hooks/useToast';
import { logAudit } from '../../utils/auditLogger';
import { Lock, ShieldAlert } from 'lucide-react';

export function PinModal() {
  const { isOpen, actionName, onSuccess, onError, closeModal } = useRbacStore();
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const { success, error } = useToast();

  const handleDigit = async (digit) => {
    if (pin.length >= 4) return;
    const nextPin = pin + digit;
    setPin(nextPin);
    setErrorMsg('');

    if (nextPin.length === 4) {
      const manager = await verifyManagerPin(nextPin);
      if (manager) {
        logAudit('RBAC_OVERRIDE', `Authorized override for [${actionName}] by ${manager.name} (${manager.role})`, manager.name);
        success(`Authorized by ${manager.name}`);
        setPin('');
        closeModal();
        if (onSuccess) onSuccess(manager.name, nextPin);
      } else {
        logAudit('RBAC_OVERRIDE_DENIED', `Failed PIN override attempt for [${actionName}]`, 'Security');
        setErrorMsg('Invalid supervisory PIN or permissions');
        error('Authorization rejected: Invalid supervisory PIN code.');
        setPin('');
        if (onError) onError('Authorization failed');
      }
    }
  };

  const handleClear = () => {
    setPin('');
    setErrorMsg('');
  };

  useEffect(() => {
    if (!isOpen) {
      setPin('');
      setErrorMsg('');
      return;
    }
    const handleKeyDown = (e) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        setPin((prev) => prev.slice(0, -1));
        setErrorMsg('');
      } else if (e.key === 'Escape') {
        if (pin.length > 0) handleClear();
        else closeModal();
      } else if (e.key === 'c' || e.key === 'C') {
        handleClear();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, pin, actionName]);

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={closeModal}
      title="Manager Authorization Required"
    >
      <div className="vstack" style={{ alignItems: 'center', gap: 14, padding: '8px 4px' }}>
        <div className="badge badge-amber" style={{ padding: '8px 14px', fontSize: 12.5, fontWeight: 700 }}>
          <ShieldAlert size={17} style={{ marginRight: 6 }} />
          <span>Protected Action: {actionName}</span>
        </div>
        <p className="muted tac" style={{ margin: 0, maxWidth: 360, fontSize: 13, lineHeight: 1.4, fontWeight: 500 }}>
          This function is restricted under store security policy. Please enter a Store Manager or Executive PIN code to override.
        </p>

        {/* PIN Input Display Box */}
        <div
          className="pin-display-box"
          style={{
            width: '100%',
            maxWidth: 300,
            margin: '4px 0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#F8FAFC',
            border: '1.5px solid #CBD5E1',
            borderRadius: 14,
            padding: '12px 18px',
            height: 52,
            boxSizing: 'border-box',
            boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.03)',
          }}
        >
          <span style={{ fontSize: 22, fontWeight: 800, letterSpacing: '0.35em', color: '#0F172A' }}>
            {pin.length > 0 ? (
              '•'.repeat(pin.length)
            ) : (
              <span style={{ fontSize: 14.5, color: '#94A3B8', fontWeight: 600, letterSpacing: 'normal' }}>
                Enter Manager PIN...
              </span>
            )}
          </span>
          <Lock size={20} style={{ color: pin.length > 0 ? 'var(--af-red)' : '#94A3B8', transition: 'color 0.2s' }} />
        </div>

        {errorMsg && (
          <div style={{ color: 'var(--af-red)', fontWeight: 700, fontSize: 12.5, textAlign: 'center', animation: 'fadeIn 0.2s' }}>
            {errorMsg}
          </div>
        )}

        {/* 3x4 Grid Keypad */}
        <div
          className="pin-pad-light"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 10,
            width: '100%',
            maxWidth: 300,
            margin: '2px 0',
          }}
        >
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '←'].map((key, idx) => (
            <button
              key={idx}
              type="button"
              className="pin-key-light"
              style={{
                background: key === 'C' ? '#FEF2F2' : key === '←' ? '#F1F5F9' : '#FFFFFF',
                color: key === 'C' ? '#DC2626' : '#0F172A',
                border: '1.5px solid #E2E8F0',
                padding: '12px',
                borderRadius: 12,
                fontSize: 18,
                fontWeight: 800,
                cursor: 'pointer',
                height: 52,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 5px rgba(15, 23, 42, 0.05)',
                transition: 'all 0.15s ease',
              }}
              onClick={() => {
                if (key === 'C') handleClear();
                else if (key === '←') {
                  setPin(pin.slice(0, -1));
                  setErrorMsg('');
                } else handleDigit(String(key));
              }}
            >
              {key}
            </button>
          ))}
        </div>

        <div className="help-hint" style={{ marginTop: 6, fontSize: 12, color: '#64748B', textAlign: 'center', maxWidth: 300 }}>
          Enter the active <b style={{ color: '#0F172A' }}>Store Manager</b> or <b style={{ color: '#0F172A' }}>Owner</b> PIN registered for this branch.
        </div>
      </div>
    </Modal>
  );
}
