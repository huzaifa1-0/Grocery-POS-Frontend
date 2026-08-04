import React from 'react';
import { useCartStore } from '../../store/useCartStore';
import { useRbac } from '../../hooks/useRbac';
import { useToast } from '../../hooks/useToast';
import { fmt } from '../../utils/currency';
import { Trash2, Plus, Minus } from 'lucide-react';

export function CartLine({ item, index }) {
  const { updateQty, removeLine } = useCartStore();
  const { requireApproval } = useRbac();
  const { info } = useToast();

  const handleRemove = () => {
    // Under Al-Fatah store policy, voiding lines in an active sale requires manager PIN approval if cashier has void restriction
    requireApproval(
      `Void Cart Item: ${item.name}`,
      (managerName) => {
        removeLine(index);
        info(`Removed "${item.name}" (Authorized by ${managerName})`);
      },
      (err) => {}
    );
  };

  const lineTotal = item.price * item.qty;

  return (
    <div className="cart-line-row">
      
      {/* LEFT PRODUCT THUMBNAIL ICON BOX */}
      <div className="li-thumb-icon">
        <span>{item.icon || '📦'}</span>
      </div>

      {/* CENTER PRODUCT DETAILS & META */}
      <div className="li-info">
        <div className="li-name">{item.name}</div>
        <div className="li-meta">
          {fmt(item.price)} {item.unit ? `per ${item.unit}` : ''}
          {item.variant && <span style={{ color: '#0EA5E9', fontWeight: 800 }}> &middot; {item.variant}</span>}
          {item.serial && <span className="mono" style={{ color: '#F59E0B', fontWeight: 800 }}> &middot; IMEI: {item.serial}</span>}
        </div>
      </div>

      {/* RIGHT SIDE TOTAL & QUANTITY STEPPER PILL (FASTCART STYLE) */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
        <div className="li-price-val">{fmt(lineTotal)}</div>
        
        {item.kind !== 'serial' ? (
          <div className="qty-stepper-pills">
            <button
              type="button"
              className="qty-stepper-btn"
              onClick={() => {
                if (item.qty <= (item.kind === 'weighed' ? 0.25 : 1)) {
                  handleRemove();
                } else {
                  updateQty(index, item.kind === 'weighed' ? -0.25 : -1);
                }
              }}
              title="Decrease quantity or remove item"
            >
              <Minus size={13} strokeWidth={2.5} />
            </button>
            <span style={{ fontSize: 13, fontWeight: 800, color: '#0F172A', minWidth: 22, textAlign: 'center', padding: '0 4px' }}>
              {item.kind === 'weighed' ? `${item.qty.toFixed(2)}kg` : item.qty}
            </span>
            <button
              type="button"
              className="qty-stepper-btn"
              onClick={() => updateQty(index, item.kind === 'weighed' ? 0.25 : 1)}
              title="Increase item quantity"
            >
              <Plus size={13} strokeWidth={2.5} />
            </button>
          </div>
        ) : (
          <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--af-amber)', padding: '2px 8px', background: '#FEF3C7', borderRadius: 8 }}>
            Qty 1 (IMEI Locked)
          </span>
        )}
      </div>

    </div>
  );
}
