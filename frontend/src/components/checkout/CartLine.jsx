import React from 'react';
import { useCartStore } from '../../store/useCartStore';
import { useToast } from '../../hooks/useToast';
import { fmt } from '../../utils/currency';
import { Trash2, Plus, Minus } from 'lucide-react';

export function CartLine({ item, index }) {
  const { updateQty, removeLine } = useCartStore();
  const { info } = useToast();

  const handleRemove = () => {
    removeLine(index);
    info(`Removed "${item.name}"`);
  };

  const lineTotal = item.price * item.qty;

  return (
    <div style={{
      padding: '10px 12px',
      background: '#FFFFFF',
      border: '1.5px solid #E2E8F0',
      borderRadius: 16,
      marginBottom: 8,
      boxShadow: '0 2px 6px rgba(15,23,42,0.01)',
    }}>

      {/* TOP ROW: name + price + delete */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>

        {/* Icon + Name */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: '#F8FAFC', border: '1px solid #E2E8F0',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18, flexShrink: 0
          }}>
            {item.icon || '📦'}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{
              fontSize: 13, fontWeight: 800, color: '#0F172A', lineHeight: 1.25,
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 130
            }}>
              {item.name}
            </div>
            <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600, marginTop: 1 }}>
              {fmt(item.price)}{item.unit ? ` per ${item.unit}` : ''}
              {item.variant && <span style={{ color: '#0EA5E9', fontWeight: 800 }}> · {item.variant}</span>}
              {item.serial && <span style={{ color: '#F59E0B', fontWeight: 800 }}> · IMEI: {item.serial}</span>}
            </div>
          </div>
        </div>

        {/* Price + Delete */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 900, color: '#0F172A' }}>
            {fmt(lineTotal)}
          </div>
          <button
            type="button"
            onClick={handleRemove}
            title="Remove item"
            style={{
              width: 30, height: 30,
              background: '#FEF2F2',
              border: '1px solid #FECACA',
              borderRadius: 8,
              cursor: 'pointer',
              color: '#DC2626',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = '#DC2626';
              e.currentTarget.style.color = '#FFFFFF';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = '#FEF2F2';
              e.currentTarget.style.color = '#DC2626';
            }}
          >
            <Trash2 size={13} strokeWidth={2.2} />
          </button>
        </div>
      </div>

      {/* BOTTOM ROW: qty stepper */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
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
              title="Decrease quantity"
            >
              <Minus size={13} strokeWidth={2.5} />
            </button>
            <span style={{
              fontSize: 13, fontWeight: 800, color: '#0F172A',
              minWidth: 22, textAlign: 'center', padding: '0 4px'
            }}>
              {item.kind === 'weighed' ? `${item.qty.toFixed(2)}kg` : item.qty}
            </span>
            <button
              type="button"
              className="qty-stepper-btn"
              onClick={() => updateQty(index, item.kind === 'weighed' ? 0.25 : 1)}
              title="Increase quantity"
            >
              <Plus size={13} strokeWidth={2.5} />
            </button>
          </div>
        ) : (
          <span style={{
            fontSize: 11, fontWeight: 800, color: 'var(--af-amber)',
            padding: '2px 8px', background: '#FEF3C7', borderRadius: 8
          }}>
            Qty 1 (IMEI Locked)
          </span>
        )}
      </div>

    </div>
  );
}