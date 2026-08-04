import React, { useState } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { useRbacStore, verifyManagerPin } from '../../hooks/useRbac';
import { useToast } from '../../hooks/useToast';
import { logAudit } from '../../utils/auditLogger';
import { Lock, ShieldAlert } from 'lucide-react';

export function PinModal() {
  const { isOpen, actionName, onSuccess, onError, closeModal } = useRbacStore();
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const { success, error } = useToast();

  if (!isOpen) return null;

  const handleDigit = (digit) => {
    if (pin.length >= 4) return;
    const nextPin = pin + digit;
    setPin(nextPin);
    setErrorMsg('');

    if (nextPin.length === 4) {
      const manager = verifyManagerPin(nextPin);
      if (manager) {
        logAudit('RBAC_OVERRIDE', `Authorized override for [${actionName}] by ${manager.name} (${manager.role})`, manager.name);
        success(`Authorized by ${manager.name}`);
        setPin('');
        closeModal();
        if (onSuccess) onSuccess(manager.name);
      } else {
        logAudit('RBAC_OVERRIDE_DENIED', `Failed PIN override attempt for [${actionName}]`, 'Security');
        setErrorMsg('Invalid Manager PIN or insufficient authority');
        error('Authorization rejected: Requires Manager PIN (Try: 9999 or 7777)');
        setPin('');
        if (onError) onError('Authorization failed');
      }
    }
  };

  const handleClear = () => {
    setPin('');
    setErrorMsg('');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={closeModal}
      title="Manager Authorization Required"
    >
      <div className="vstack gap-12" style={{ alignItems: 'center', padding: '10px 0' }}>
        <div className="badge badge-amber" style={{ padding: '8px 14px', fontSize: 12 }}>
          <ShieldAlert size={16} style={{ marginRight: 6 }} />
          <span>Protected Action: {actionName}</span>
        </div>
        <p className="muted tac" style={{ margin: 0, maxWidth: 360, fontSize: 13 }}>
          This function is restricted under store security policy. Please enter a Store Manager or Executive PIN code to override.
        </p>

        <div className="pin-dots" style={{ margin: '14px 0' }}>
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`pin-dot ${i < pin.length ? 'filled' : ''}`}
              style={{ borderColor: 'var(--af-ink)', background: i < pin.length ? 'var(--af-red)' : 'transparent' }}
            />
          ))}
        </div>

        {errorMsg && <div style={{ color: 'var(--af-red)', fontWeight: 700, fontSize: 12 }}>{errorMsg}</div>}

        <div className="pin-pad" style={{ width: '100%', maxWidth: 280 }}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '←'].map((key, idx) => (
            <button
              key={idx}
              type="button"
              className="pin-key"
              style={{ background: 'var(--af-paper)', color: 'var(--af-text)', border: '1.5px solid var(--af-line-2)' }}
              onClick={() => {
                if (key === 'C') handleClear();
                else if (key === '←') setPin(pin.slice(0, -1));
                else handleDigit(String(key));
              }}
            >
              {key}
            </button>
          ))}
        </div>

        <div className="help-hint" style={{ marginTop: 10 }}>
          Tip for Testing: Store Manager PIN is <b>9999</b> (Usman Tariq) or Owner PIN <b>7777</b>
        </div>
      </div>
    </Modal>
  );
}
