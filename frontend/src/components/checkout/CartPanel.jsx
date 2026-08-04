import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from '../../store/useCartStore';
import { useToast } from '../../hooks/useToast';
import { CartLine } from './CartLine';
import { TotalsBox } from './TotalsBox';
import { CustomerAttachModal } from './CustomerAttachModal';
import { DiscountModal, CouponModal } from './DiscountModal';
import { HoldRecallModal } from './HoldRecallModal';
import {
  User,
  UserCheck,
  Tag,
  Gift,
  Bookmark,
  RefreshCw,
  Trash2,
  ArrowRight,
  ShoppingCart,
  Plus
} from 'lucide-react';

export function CartPanel() {
  const { lines, customer, removeCustomer, clearCart, heldOrders } = useCartStore();
  const { info, error } = useToast();
  const navigate = useNavigate();

  const [showCustModal, setShowCustModal] = useState(false);
  const [showDiscountModal, setShowDiscountModal] = useState(false);
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [holdMode, setHoldMode] = useState(null); // 'hold' | 'recall' | null

  const handleClear = () => {
    if (lines.length === 0 && !customer) return;
    clearCart();
    info('Cleared active transaction screen');
  };

  const handlePay = () => {
    if (lines.length === 0) {
      error('Please scan at least one item before proceeding to payment');
      return;
    }
    navigate('/payment');
  };

  return (
    <div className="cart-panel-card">
      
      {/* CART CARD HEADER & TRASH BUTTON */}
      <div>
        <div className="cart-card-header" style={{ marginBottom: 16 }}>
          <h3>
            <div style={{ width: 38, height: 38, borderRadius: 12, background: 'rgba(200,16,46,0.08)', color: 'var(--af-red)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShoppingCart size={20} strokeWidth={2.5} />
            </div>
            <span>Cart</span>
            {lines.length > 0 && (
              <span style={{ background: '#0F172A', color: '#FFFFFF', fontSize: 13, padding: '2px 9px', borderRadius: 99, marginLeft: 4 }}>
                {lines.length}
              </span>
            )}
          </h3>
          <button
            type="button"
            className="cart-trash-icon"
            onClick={handleClear}
            title="Clear all active cart items and reset transaction"
          >
            <Trash2 size={18} strokeWidth={2.2} />
          </button>
        </div>

        {/* CUSTOMER ATTACHMENT STRIP (VIP LOYALTY) */}
        <div
          className="cart-customer-strip"
          onClick={() => !customer && setShowCustModal(true)}
          style={{ background: customer ? '#FEF2F2' : '#F8FAFC', borderColor: customer ? 'var(--af-red)' : '#E2E8F0' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            {customer ? (
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--af-gold)', color: '#2b210a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <UserCheck size={19} strokeWidth={2.5} />
              </div>
            ) : (
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#E2E8F0', color: '#64748B', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <User size={19} strokeWidth={2.2} />
              </div>
            )}
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: 14, color: customer ? 'var(--af-red-dark)' : '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {customer ? customer.name : 'Guest Shopper'}
              </div>
              <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600 }}>
                {customer ? `${customer.tier} Tier &middot; ${customer.loyalty} Pts` : 'Click to attach VIP loyalty account'}
              </div>
            </div>
          </div>
          {customer ? (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); removeCustomer(); }}
              style={{ background: '#FFFFFF', border: '1px solid #CBD5E1', padding: '5px 12px', borderRadius: 10, fontSize: 12, fontWeight: 800, color: '#64748B', cursor: 'pointer' }}
            >
              Detach
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowCustModal(true)}
              style={{ background: 'var(--af-red)', color: '#FFFFFF', border: 'none', padding: '6px 12px', borderRadius: 10, fontSize: 12, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', boxShadow: '0 2px 8px rgba(200,16,46,0.25)' }}
            >
              <Plus size={14} />
              <span>VIP</span>
            </button>
          )}
        </div>
      </div>

      {/* LINE ITEMS SCROLL AREA */}
      <div className="cart-lines-wrap" style={{ marginTop: 4 }}>
        {lines.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center', color: '#94A3B8' }}>
            <ShoppingCart size={46} style={{ opacity: 0.2, margin: '0 auto 12px' }} />
            <div style={{ fontWeight: 800, fontSize: 16, color: '#334155' }}>Cart is Currently Empty</div>
            <div style={{ fontSize: 12.5, marginTop: 4, color: '#64748B' }}>
              Scan barcode, enter PLU, or select items from catalog to start billing.
            </div>
          </div>
        ) : (
          lines.map((item, idx) => <CartLine key={`${item.sku}-${idx}`} item={item} index={idx} />)
        )}
      </div>

      {/* FOOTER TOTALS, ACTIONS & PAYMENT TRIGGER */}
      <div>
        {/* QUICK POS SHORTCUTS (HOLD / RECALL / DISCOUNT / COUPON) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 14 }}>
          <button type="button" onClick={() => setHoldMode('hold')} title="Park current order in hold queue" style={{ background: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: 12, padding: '8px 4px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 800, color: '#334155', cursor: 'pointer', transition: '0.15s' }}>
            <Bookmark size={16} style={{ color: '#F59E0B' }} />
            <span>Hold</span>
          </button>
          <button type="button" onClick={() => setHoldMode('recall')} title="Recall suspended carts" style={{ background: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: 12, padding: '8px 4px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 800, color: '#334155', cursor: 'pointer', transition: '0.15s', position: 'relative' }}>
            <RefreshCw size={16} style={{ color: '#0EA5E9' }} />
            <span>Recall ({heldOrders.length})</span>
          </button>
          <button type="button" onClick={() => setShowDiscountModal(true)} title="Apply percentage or rupee discount" style={{ background: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: 12, padding: '8px 4px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 800, color: '#334155', cursor: 'pointer', transition: '0.15s' }}>
            <Tag size={16} style={{ color: 'var(--af-red)' }} />
            <span>Discount</span>
          </button>
          <button type="button" onClick={() => setShowCouponModal(true)} title="Enter Eid promo code or voucher" style={{ background: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: 12, padding: '8px 4px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 800, color: '#334155', cursor: 'pointer', transition: '0.15s' }}>
            <Gift size={16} style={{ color: '#10B981' }} />
            <span>Voucher</span>
          </button>
        </div>

        {/* BILLING BREAKDOWN SECTION */}
        <div className="cart-totals-section">
          <TotalsBox />
          <button
            type="button"
            className="btn-proceed-payment"
            onClick={handlePay}
            style={{ marginTop: 12 }}
          >
            <span>Complete Purchase / Proceed</span>
            <ArrowRight size={20} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* MODAL DIALOGS */}
      <CustomerAttachModal isOpen={showCustModal} onClose={() => setShowCustModal(false)} />
      <DiscountModal isOpen={showDiscountModal} onClose={() => setShowDiscountModal(false)} />
      <CouponModal isOpen={showCouponModal} onClose={() => setShowCouponModal(false)} />
      <HoldRecallModal isOpen={Boolean(holdMode)} mode={holdMode} onClose={() => setHoldMode(null)} />
    </div>
  );
}
