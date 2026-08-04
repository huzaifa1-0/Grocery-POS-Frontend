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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div className="totals-row">
        <span>Subtotal ({itemCount} {itemCount === 1 ? 'item' : 'items'})</span>
        <span style={{ color: '#0F172A', fontWeight: 800 }}>{fmt2(subtotal)}</span>
      </div>

      {discount && (
        <div className="totals-row" style={{ color: '#10B981', fontWeight: 800 }}>
          <span>Discount ({discount.type === 'pct' ? `${discount.val}% off` : `Rs ${discount.val} fixed`})</span>
          <span>- {fmt2(discountAmount)}</span>
        </div>
      )}

      {coupon && (
        <div className="totals-row" style={{ color: '#0EA5E9', fontWeight: 800 }}>
          <span>Promo Voucher Applied</span>
          <span>[{coupon}]</span>
        </div>
      )}

      <div className="totals-row">
        <span title="FBR Tier-1 Standard GST Rate (18%)">FBR VAT Standard (18%)</span>
        <span style={{ color: '#0F172A', fontWeight: 700 }}>{fmt2(stdTax)}</span>
      </div>

      {redTax > 0 && (
        <div className="totals-row">
          <span title="FBR Reduced GST Rate (5% - Bakery/Dairy/Baby)">FBR VAT Reduced (5%)</span>
          <span style={{ color: '#0F172A', fontWeight: 700 }}>{fmt2(redTax)}</span>
        </div>
      )}

      <div className="totals-row">
        <span>Handling &amp; Packaging</span>
        <span style={{ color: '#0F172A', fontWeight: 700 }}>Rs 0.00</span>
      </div>

      <div className="totals-row grand" style={{ borderTop: '1.5px dashed #CBD5E1', paddingTop: 12, marginTop: 4 }}>
        <span>Grand Total</span>
        <span style={{ color: 'var(--af-red)', fontWeight: 900 }}>{fmt(grandTotal)}</span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 4, fontSize: 11, color: '#10B981', fontWeight: 800 }}>
        <ShieldCheck size={14} />
        <span>✔ FBR Fiscal Compliant Tax Calculation</span>
      </div>
    </div>
  );
}
