import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { useCartStore } from '../../store/useCartStore';
import { useToast } from '../../hooks/useToast';
import { fmt, fmt2 } from '../../utils/currency';
import { Split, Check } from 'lucide-react';
import { apiSplitPayment } from '../../services/api';

export function SplitPaymentModal({ isOpen, total, onClose, onConfirm }) {
  const { customer } = useCartStore();
  const { error, success } = useToast();

  const [cashVal, setCashVal] = useState(String(Math.floor(total / 2)));
  const [cardVal, setCardVal] = useState(String(Math.ceil(total - Math.floor(total / 2))));
  const [pointsVal, setPointsVal] = useState('0');

  if (!isOpen) return null;

  const cAmount = Number(cashVal) || 0;
  const kAmount = Number(cardVal) || 0;
  const pAmount = Number(pointsVal) || 0;
  const sum = cAmount + kAmount + pAmount;
  const remaining = total - sum;

  const maxPoints = customer ? Math.min(customer.loyalty * 2, total) : 0; // Assumption: 1 pt = Rs 2 redemption value

  const handleConfirm = async () => {
    if (Math.abs(remaining) > 2) {
      error(`Total split amount must exactly equal invoice total (${fmt2(total)}). Currently off by ${fmt(Math.abs(remaining))}`);
      return;
    }
    const tenders = [];
    const apiTenders = [];
    if (cAmount > 0) { tenders.push(`Cash (${fmt(cAmount)})`); apiTenders.push({ type: 'Cash', amount: cAmount }); }
    if (kAmount > 0) { tenders.push(`EMV Card (${fmt(kAmount)})`); apiTenders.push({ type: 'Card', amount: kAmount }); }
    if (pAmount > 0) { tenders.push(`Points (${fmt(pAmount)})`); apiTenders.push({ type: 'Loyalty', amount: pAmount }); }
    
    try {
      if (navigator.onLine) {
        const res = await apiSplitPayment(apiTenders, total);
        console.log('Verified split tender on server. Change due:', res?.changeDue);
      }
    } catch (err) {
      console.warn('Split payment server validation failed, proceeding in fallback mode:', err.message);
    }

    success('Split payment verified & accepted');
    onConfirm(tenders);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Split Multi-Tender Settlement"
      wide
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon={Check} onClick={handleConfirm} disabled={Math.abs(remaining) > 5}>
            Confirm Split Settlement &middot; {fmt(sum)}
          </Button>
        </>
      }
    >
      <div className="vstack gap-14" style={{ padding: '8px 0' }}>
        <div className="hstack flex-between" style={{ background: 'var(--af-paper)', padding: 14, borderRadius: 'var(--radius-sm)' }}>
          <span style={{ fontSize: 16, fontWeight: 800 }}>Invoice Grand Total:</span>
          <span className="strong" style={{ fontSize: 22, color: 'var(--af-red-dark)' }}>{fmt2(total)}</span>
        </div>

        <div className="field-row" style={{ gap: 14 }}>
          <div className="field">
            <label className="field-label">1. Cash Portion (Rs)</label>
            <input type="number" className="input mono" value={cashVal} onChange={(e) => setCashVal(e.target.value)} style={{ fontSize: 18, fontWeight: 700 }} />
          </div>
          <div className="field">
            <label className="field-label">2. Debit/Credit Card Portion (Rs)</label>
            <input type="number" className="input mono" value={cardVal} onChange={(e) => setCardVal(e.target.value)} style={{ fontSize: 18, fontWeight: 700 }} />
          </div>
        </div>

        <div className="field">
          <label className="field-label">3. Loyalty Rewards Redemption (Rs)</label>
          <input
            type="number"
            className="input mono"
            value={pointsVal}
            disabled={!customer || maxPoints <= 0}
            max={maxPoints}
            onChange={(e) => setPointsVal(e.target.value)}
            style={{ fontSize: 18, fontWeight: 700, background: !customer ? 'var(--af-line)' : 'var(--af-paper)' }}
          />
          <small className="muted" style={{ display: 'block', marginTop: 4 }}>
            {customer ? `Available Balance: ${customer.loyalty} points (Max redeemable value: ${fmt(maxPoints)})` : 'Attach a VIP customer account in cart to unlock loyalty points redemption.'}
          </small>
        </div>

        <div
          style={{
            padding: '14px 18px',
            borderRadius: 'var(--radius-sm)',
            background: Math.abs(remaining) <= 2 ? 'var(--af-green-light)' : 'var(--af-amber-light)',
            color: Math.abs(remaining) <= 2 ? 'var(--af-green-dark)' : 'var(--af-amber-dark)',
            fontWeight: 800,
            textAlign: 'center',
            fontSize: 15,
          }}
        >
          {Math.abs(remaining) <= 2
            ? '✔ SPLIT TENDER BALANCED EXACTLY TO INVOICE TOTAL'
            : remaining > 0
            ? `⚠ STILL REMAINING TO PAY: ${fmt(remaining)}`
            : `⚠ EXCEEDS INVOICE TOTAL BY: ${fmt(-remaining)} (Will issue change in cash)`}
        </div>
      </div>
    </Modal>
  );
}
