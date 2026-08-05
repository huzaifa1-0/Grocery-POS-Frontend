import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from '../../store/useCartStore';
import { useCatalogStore } from '../../store/useCatalogStore';
import { useSessionStore } from '../../store/useSessionStore';
import { useCartTotals } from '../../hooks/useCartTotals';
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
  Plus,
  Truck,
  Store,
  ShoppingBag,
  Banknote,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

export function CartPanel() {
  const { lines, customer, fulfillment, setFulfillment, paymentOnDelivery, setPaymentOnDelivery, removeCustomer, clearCart, heldOrders } = useCartStore();
  const { addOrder, adjustStock } = useCatalogStore();
  const { grandTotal } = useCartTotals();
  const { branch, employee } = useSessionStore();
  const { info, error, success } = useToast();
  const navigate = useNavigate();

  const [showCustModal, setShowCustModal] = useState(false);
  const [showDiscountModal, setShowDiscountModal] = useState(false);
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [holdMode, setHoldMode] = useState(null); // 'hold' | 'recall' | null
  const [showFulfillment, setShowFulfillment] = useState(false);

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

  // COD: place order directly without going to payment screen
  const handleCodOrder = () => {
    if (lines.length === 0) {
      error('Please scan at least one item before placing an order');
      return;
    }
    // Adjust stock
    lines.forEach((l) => {
      if (l.sku) adjustStock(l.sku, -(l.kind === 'weighed' ? 1 : l.qty), 'COD Delivery Order');
    });
    // Create order in Orders View
    const orderId = 'COD-' + Math.random().toString(36).slice(2, 7).toUpperCase();
    addOrder({
      id: orderId,
      channel: 'delivery',
      paymentMethod: 'Cash on Delivery (COD)',
      customer: customer?.name || 'Walk-in Customer',
      phone: customer?.phone || '',
      address: customer?.address || '',
      branch: branch?.id || 'BR-VAL',
      status: 'placed',
      items: lines.map((l) => ({ name: l.name, qty: l.qty, variant: l.variant || undefined })),
      total: grandTotal,
      placedAt: Date.now(),
    });
    clearCart();
    success(`COD Order ${orderId} placed — rider will collect payment at delivery`);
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

      {/* FULFILLMENT + PAYMENT — collapsible */}
      {(() => {
        const METHODS = [
          { key: 'delivery', label: 'Delivery', Icon: Truck,       color: '#0EA5E9', bg: '#EFF6FF' },
          { key: 'pickup',   label: 'Pickup',   Icon: Store,       color: '#10B981', bg: '#ECFDF5' },
          { key: 'collect',  label: 'Collect',  Icon: ShoppingBag, color: '#F59E0B', bg: '#FFFBEB' },
        ];
        const active = METHODS.find((m) => m.key === fulfillment) || METHODS[1];
        const ActiveIcon = active.Icon;

        return (
          <div style={{ padding: '6px 0 2px' }}>

            {/* COLLAPSED PILL — always visible */}
            <button
              type="button"
              onClick={() => setShowFulfillment((v) => !v)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '7px 10px',
                borderRadius: 10,
                border: `1.5px solid ${showFulfillment ? active.color : '#E2E8F0'}`,
                background: showFulfillment ? active.bg : '#F8FAFC',
                cursor: 'pointer',
                transition: 'all 0.15s',
              }}
            >
              {/* Active method icon */}
              <div style={{
                width: 24, height: 24, borderRadius: 7,
                background: active.color,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                <ActiveIcon size={13} strokeWidth={2.3} color="#FFFFFF" />
              </div>

              {/* Label */}
              <span style={{ fontSize: 12, fontWeight: 800, color: active.color, flex: 1, textAlign: 'left' }}>
                {active.label}
                {fulfillment === 'delivery' && paymentOnDelivery && (
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#16A34A', marginLeft: 6 }}>· COD</span>
                )}
              </span>

              {/* Chevron */}
              <span style={{ color: '#94A3B8', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                {showFulfillment ? <ChevronUp size={15} strokeWidth={2.5} /> : <ChevronDown size={15} strokeWidth={2.5} />}
              </span>
            </button>

            {/* EXPANDED PANEL */}
            {showFulfillment && (
              <div style={{ marginTop: 8 }}>
                {/* 3-option grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                  {METHODS.map(({ key, label, Icon, color, bg }) => {
                    const isActive = fulfillment === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setFulfillment(key);
                          if (key !== 'delivery') setPaymentOnDelivery(false);
                          setShowFulfillment(false);
                        }}
                        style={{
                          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5,
                          padding: '8px 4px', borderRadius: 12,
                          border: isActive ? `2px solid ${color}` : '1.5px solid #E2E8F0',
                          background: isActive ? bg : '#F8FAFC',
                          cursor: 'pointer', transition: 'all 0.15s',
                          boxShadow: isActive ? `0 0 0 3px ${color}22` : 'none',
                        }}
                      >
                        <div style={{
                          width: 30, height: 30, borderRadius: 8,
                          background: isActive ? color : '#E2E8F0',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          transition: 'all 0.15s',
                        }}>
                          <Icon size={15} strokeWidth={2.3} color={isActive ? '#FFFFFF' : '#64748B'} />
                        </div>
                        <span style={{ fontSize: 10.5, fontWeight: 800, color: isActive ? color : '#64748B', transition: 'color 0.15s' }}>
                          {label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* COD toggle — only for Delivery */}
                {fulfillment === 'delivery' && (
                  <button
                    type="button"
                    onClick={() => setPaymentOnDelivery(!paymentOnDelivery)}
                    style={{
                      width: '100%', marginTop: 8,
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '9px 12px', borderRadius: 12,
                      border: paymentOnDelivery ? '2px solid #16A34A' : '1.5px solid #E2E8F0',
                      background: paymentOnDelivery ? '#F0FDF4' : '#F8FAFC',
                      cursor: 'pointer', transition: 'all 0.15s',
                      boxShadow: paymentOnDelivery ? '0 0 0 3px #16A34A22' : 'none',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{
                      width: 28, height: 28, borderRadius: 8,
                      background: paymentOnDelivery ? '#16A34A' : '#E2E8F0',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                      transition: 'all 0.15s',
                    }}>
                      <Banknote size={14} strokeWidth={2.2} color={paymentOnDelivery ? '#FFFFFF' : '#64748B'} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: paymentOnDelivery ? '#15803D' : '#334155', transition: 'color 0.15s' }}>
                        Cash on Delivery (COD)
                      </div>
                      <div style={{ fontSize: 10.5, color: '#64748B', fontWeight: 600 }}>Customer pays at doorstep</div>
                    </div>
                    {/* Toggle pill */}
                    <div style={{
                      width: 34, height: 19, borderRadius: 99,
                      background: paymentOnDelivery ? '#16A34A' : '#CBD5E1',
                      position: 'relative', flexShrink: 0, transition: 'background 0.2s',
                    }}>
                      <div style={{
                        position: 'absolute', top: 2.5,
                        left: paymentOnDelivery ? 17 : 3,
                        width: 14, height: 14, borderRadius: '50%',
                        background: '#FFFFFF',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                        transition: 'left 0.2s',
                      }} />
                    </div>
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })()}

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
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5, marginBottom: 8 }}>
          {[
            { label: 'Hold',     Icon: Bookmark,  color: '#F59E0B', action: () => setHoldMode('hold'),           title: 'Park current order' },
            { label: `Recall (${heldOrders.length})`, Icon: RefreshCw, color: '#0EA5E9', action: () => setHoldMode('recall'), title: 'Recall suspended carts' },
            { label: 'Discount', Icon: Tag,        color: 'var(--af-red)', action: () => setShowDiscountModal(true), title: 'Apply discount' },
            { label: 'Voucher',  Icon: Gift,       color: '#10B981', action: () => setShowCouponModal(true),     title: 'Enter promo code' },
          ].map(({ label, Icon, color, action, title }) => (
            <button
              key={label}
              type="button"
              onClick={action}
              title={title}
              style={{
                background: '#F8FAFC',
                border: '1.5px solid #E2E8F0',
                borderRadius: 10,
                padding: '6px 2px',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
                fontSize: 10, fontWeight: 800, color: '#475569',
                cursor: 'pointer', transition: 'all 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = '#F1F5F9'; e.currentTarget.style.borderColor = '#CBD5E1'; }}
              onMouseLeave={e => { e.currentTarget.style.background = '#F8FAFC'; e.currentTarget.style.borderColor = '#E2E8F0'; }}
            >
              <Icon size={14} style={{ color }} strokeWidth={2.2} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* BILLING BREAKDOWN SECTION */}
        <div className="cart-totals-section">
          <TotalsBox />

          {/* COD: direct place order button (no payment screen) */}
          {fulfillment === 'delivery' && paymentOnDelivery ? (
            <button
              type="button"
              onClick={handleCodOrder}
              style={{
                marginTop: 8, width: '100%',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                padding: '13px 20px', borderRadius: 99,
                background: '#16A34A', color: '#FFFFFF',
                border: 'none', fontSize: 14.5, fontWeight: 900,
                cursor: 'pointer',
                boxShadow: '0 8px 24px -4px rgba(22,163,74,0.4)',
                transition: 'all 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = '#15803D'; }}
              onMouseLeave={e => { e.currentTarget.style.background = '#16A34A'; }}
            >
              <Truck size={17} strokeWidth={2.5} />
              <span>Place COD Delivery Order</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn-proceed-payment"
              onClick={handlePay}
              style={{ marginTop: 8 }}
            >
              <span>Complete Purchase / Proceed</span>
              <ArrowRight size={18} strokeWidth={2.5} />
            </button>
          )}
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
