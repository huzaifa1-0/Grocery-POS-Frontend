import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { fmt, fmt2 } from '../../utils/currency';
import { Scale, RefreshCw } from 'lucide-react';

export function ScaleModal({ isOpen, product, onClose, onConfirm }) {
  const [weightKg, setWeightKg] = useState('1.250');
  const [reading, setReading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      // Simulate hardware reading from COM3 serial scale
      setReading(true);
      const randomWeight = (0.5 + Math.random() * 2.5).toFixed(3);
      const timer = setTimeout(() => {
        setWeightKg(randomWeight);
        setReading(false);
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen || !product) return null;

  const w = parseFloat(weightKg) || 0;
  const totalPrice = Math.round(w * product.price);

  const reReadScale = () => {
    setReading(true);
    setTimeout(() => {
      setWeightKg((0.2 + Math.random() * 3.0).toFixed(3));
      setReading(false);
    }, 300);
  };

  const handleAdd = () => {
    if (w <= 0) return;
    onConfirm(product, w);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Weighing Scale (PLU #${product.plu || '4011'})`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleAdd} disabled={w <= 0 || reading}>
            Add to Cart &middot; {fmt(totalPrice)}
          </Button>
        </>
      }
    >
      <div className="vstack gap-14" style={{ padding: '10px 0' }}>
        <div className="hstack flex-between">
          <div className="hstack gap-10">
            <span style={{ fontSize: 36 }}>{product.icon}</span>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800 }}>{product.name}</div>
              <div className="muted" style={{ fontSize: 13 }}>Unit Price: {fmt2(product.price)} per kg</div>
            </div>
          </div>
          <Button variant="default" size="sm" icon={RefreshCw} onClick={reReadScale}>
            Read COM3 Scale
          </Button>
        </div>

        <div
          style={{
            background: 'var(--af-ink)',
            color: 'var(--af-green)',
            padding: '24px 20px',
            borderRadius: 'var(--radius-lg)',
            textAlign: 'center',
            border: '2px solid #28303C',
          }}
        >
          <div className="mono" style={{ fontSize: 44, fontWeight: 800 }}>
            {reading ? 'READING...' : `${weightKg} kg`}
          </div>
          <div style={{ fontSize: 12, color: '#9AA0AE', marginTop: 4, fontWeight: 600 }}>
            CERTIFIED FISCAL RETAIL SCALE &middot; STABLE WEIGHT
          </div>
        </div>

        <div className="field">
          <label className="field-label">Manual Override Weight (kg)</label>
          <input
            type="number"
            step="0.005"
            min="0.01"
            className="input mono"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            style={{ fontSize: 16, fontWeight: 700 }}
          />
        </div>
      </div>
    </Modal>
  );
}
