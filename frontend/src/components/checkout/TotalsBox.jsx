import React from 'react';
import { useCartTotals } from '../../hooks/useCartTotals';
import { useCartStore } from '../../store/useCartStore';
import { fmt, fmt2 } from '../../utils/currency';
import { ShieldCheck } from 'lucide-react';

export function TotalsBox() {
  const {
    subtotal,
    discountAmount,
    stdTax,
    redTax,
    totalTax,
    grandTotal,
    itemCount,
  } = useCartTotals();
  const { discount, coupon } = useCartStore();

  const Row = ({ label, value, style = {} }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, fontWeight: 600, color: '#64748B', ...style }}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <Row
        label={`Subtotal (${itemCount} ${itemCount === 1 ? 'item' : 'items'})`}
        value={<span style={{ color: '#0F172A', fontWeight: 800 }}>{fmt2(subtotal)}</span>}
      />

      {discount && (
        <Row
          label={`Discount (${discount.type === 'pct' ? `${discount.val}% off` : `Rs ${discount.val} fixed`})`}
          value={<span style={{ color: '#10B981', fontWeight: 800 }}>- {fmt2(discountAmount)}</span>}
          style={{ color: '#10B981' }}
        />
      )}

      {coupon && (
        <Row
          label="Promo Voucher Applied"
          value={<span style={{ color: '#0EA5E9', fontWeight: 800 }}>[{coupon}]</span>}
        />
      )}

      <Row
        label={<span title="FBR Tier-1 Standard GST Rate (18%)">FBR VAT Standard (18%)</span>}
        value={<span style={{ color: '#0F172A', fontWeight: 700 }}>{fmt2(stdTax)}</span>}
      />

      {redTax > 0 && (
        <Row
          label={<span title="FBR Reduced GST Rate (5%)">FBR VAT Reduced (5%)</span>}
          value={<span style={{ color: '#0F172A', fontWeight: 700 }}>{fmt2(redTax)}</span>}
        />
      )}

      <Row
        label="Handling & Packaging"
        value={<span style={{ color: '#0F172A', fontWeight: 700 }}>Rs 0.00</span>}
      />

      {/* Grand Total */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1.5px dashed #CBD5E1', paddingTop: 8, marginTop: 2 }}>
        <span style={{ fontSize: 13.5, fontWeight: 900, color: '#0F172A' }}>Grand Total</span>
        <span style={{ fontSize: 15, fontWeight: 900, color: 'var(--af-red)' }}>{fmt(grandTotal)}</span>
      </div>

      {/* FBR badge */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 2, fontSize: 10, color: '#10B981', fontWeight: 800 }}>
        <ShieldCheck size={12} />
        <span>FBR Fiscal Compliant Tax Calculation</span>
      </div>
    </div>
  );
}
