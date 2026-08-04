import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Seg } from '../common/Seg';
import { useCartStore } from '../../store/useCartStore';
import { useRbac } from '../../hooks/useRbac';
import { useToast } from '../../hooks/useToast';
import { Tag, ShieldAlert } from 'lucide-react';

export function DiscountModal({ isOpen, onClose }) {
  const { discount, applyDiscount } = useCartStore();
  const { requireApproval } = useRbac();
  const { success, info } = useToast();

  const [type, setType] = useState(discount?.type || 'pct');
  const [val, setVal] = useState(discount?.val || '10');
  const [reason, setReason] = useState('Staff Courtesy / Manager Promo');

  if (!isOpen) return null;

  const handleApply = () => {
    const numeric = parseFloat(val);
    if (isNaN(numeric) || numeric <= 0) return;

    // Any manual bill discount over 5% or over Rs 500 requires Manager Authorization PIN
    const needsAuth = (type === 'pct' && numeric > 5) || (type === 'fixed' && numeric > 500);

    const doApply = (authBy) => {
      applyDiscount({ type, val: numeric, reason });
      success(`Applied ${type === 'pct' ? `${numeric}%` : `Rs ${numeric}`} discount (${authBy})`);
      onClose();
    };

    if (needsAuth) {
      requireApproval(`Order Discount (${type === 'pct' ? `${numeric}%` : `Rs ${numeric}`})`, (mgr) => doApply(mgr));
    } else {
      doApply('Cashier Authority');
    }
  };

  const handleClear = () => {
    applyDiscount(null);
    info('Removed active order discount');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Apply Order Discount"
      footer={
        <>
          {discount && <Button variant="danger" onClick={handleClear}>Remove Discount</Button>}
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon={Tag} onClick={handleApply}>Apply Discount</Button>
        </>
      }
    >
      <div className="vstack gap-14" style={{ padding: '6px 0' }}>
        <div className="hstack flex-between">
          <label className="field-label" style={{ margin: 0 }}>Discount Type</label>
          <Seg
            options={[
              { value: 'pct', label: 'Percentage (%)' },
              { value: 'fixed', label: 'Fixed Rupee (Rs)' },
            ]}
            value={type}
            onChange={(v) => setType(v)}
          />
        </div>

        <div className="field">
          <label className="field-label">{type === 'pct' ? 'Percentage Off (%)' : 'Amount Reduction (Rs)'}</label>
          <input
            type="number"
            className="input"
            min="1"
            max={type === 'pct' ? '100' : '50000'}
            value={val}
            onChange={(e) => setVal(e.target.value)}
            style={{ fontSize: 18, fontWeight: 800 }}
          />
        </div>

        <div className="field">
          <label className="field-label">Reason / Promotional Ref</label>
          <input
            type="text"
            className="input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>

        <div className="warning-box">
          <ShieldAlert size={20} style={{ flexShrink: 0 }} />
          <span><b>Policy Rule:</b> Discounts exceeding 5% or Rs 500 will prompt for Store Manager PIN authorization upon applying.</span>
        </div>
      </div>
    </Modal>
  );
}

export function CouponModal({ isOpen, onClose }) {
  const { coupon, applyCoupon } = useCartStore();
  const { success } = useToast();
  const [code, setCode] = useState(coupon || 'EID-MUBARAK-25');

  if (!isOpen) return null;

  const handleApply = () => {
    if (!code.trim()) return;
    applyCoupon(code.trim().toUpperCase());
    success(`Promo voucher "${code.toUpperCase()}" registered on order`);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Apply Promotional Coupon Code"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleApply}>Verify & Apply Code</Button>
        </>
      }
    >
      <div className="vstack gap-12" style={{ padding: '10px 0' }}>
        <div className="field">
          <label className="field-label">Voucher / Coupon Code</label>
          <input
            type="text"
            className="input mono"
            placeholder="e.g. RAMADAN500"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            style={{ textTransform: 'uppercase', fontSize: 16, fontWeight: 700 }}
          />
        </div>
        <div className="help-hint">
          Active Store Promo Campaigns: <b>EID-MUBARAK-25</b> (Apparel 25% Off), <b>BOGO-CHIPS</b> (Buy 1 Get 1 Lays).
        </div>
      </div>
    </Modal>
  );
}
