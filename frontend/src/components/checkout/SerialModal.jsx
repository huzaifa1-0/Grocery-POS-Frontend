import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { fmt } from '../../utils/currency';
import { ShieldCheck, Hash } from 'lucide-react';
import { apiGetProductSerials } from '../../services/api';

export function SerialModal({ isOpen, product, onClose, onConfirm }) {
  const [selectedSerial, setSelectedSerial] = useState('');
  const [customInput, setCustomInput] = useState('');
  const [serials, setSerials] = useState([]);

  useEffect(() => {
    if (isOpen && product) {
      setSelectedSerial('');
      setCustomInput('');
      setSerials(product.serials || ['SN-982130', 'SN-982131', 'SN-982132']);
      if (product.id && navigator.onLine) {
        apiGetProductSerials(product.id)
          .then((data) => {
            if (Array.isArray(data) && data.length > 0) {
              setSerials(data.map(s => typeof s === 'string' ? s : s.serialNumber || s.serial || JSON.stringify(s)));
            }
          })
          .catch((err) => console.warn('Could not fetch real-time serials from backend:', err.message));
      }
    }
  }, [isOpen, product]);

  if (!isOpen || !product) return null;

  const handleConfirm = () => {
    const chosen = customInput.trim() !== '' ? customInput.trim() : selectedSerial;
    if (!chosen) return;
    onConfirm(product, 1, null, chosen);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="High-Value IMEI / Serial Number Registration"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleConfirm} disabled={!selectedSerial && !customInput.trim()}>
            Attach IMEI & Add &middot; {fmt(product.price)}
          </Button>
        </>
      }
    >
      <div className="vstack gap-14" style={{ padding: '8px 0' }}>
        <div className="hstack gap-12">
          <span style={{ fontSize: 36 }}>{product.icon}</span>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800 }}>{product.name}</div>
            <div className="hstack gap-6" style={{ marginTop: 4 }}>
              <ShieldCheck size={16} style={{ color: 'var(--af-green)' }} />
              <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--af-green)' }}>
                {product.warrantyMonths || 12}-Month Official So-Sweet Warranty Included
              </span>
            </div>
          </div>
        </div>

        <div className="field">
          <label className="field-label">Select from Available Store Inventory Serials</label>
          <div className="chip-row" style={{ maxHeight: 120, overflowY: 'auto', padding: 4 }}>
            {serials.map((sn) => (
              <div
                key={sn}
                className={`chip mono ${selectedSerial === sn && !customInput ? 'active' : ''}`}
                onClick={() => {
                  setSelectedSerial(sn);
                  setCustomInput('');
                }}
                style={{ padding: '8px 14px', fontSize: 13 }}
              >
                <Hash size={14} style={{ marginRight: 4 }} />
                <span>{sn}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="divider" style={{ margin: '8px 0' }} />

        <div className="field" style={{ marginBottom: 0 }}>
          <label className="field-label">Or Scan / Type Box IMEI Barcode Directly</label>
          <input
            type="text"
            className="input mono"
            placeholder="e.g. IMEI35012409876549"
            value={customInput}
            onChange={(e) => {
              setCustomInput(e.target.value);
              if (e.target.value) setSelectedSerial('');
            }}
          />
        </div>

        <div className="help-hint">
          Mandatory under FR4: High-value electronics must be linked to an exact serial or IMEI to register warranty claims in FBR invoice logs.
        </div>
      </div>
    </Modal>
  );
}
