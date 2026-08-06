import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from '../../store/useCartStore';
import { useCartTotals } from '../../hooks/useCartTotals';
import { useCatalogStore } from '../../store/useCatalogStore';
import { useNetworkStore } from '../../store/useNetworkStore';
import { useDrawerStore } from '../../store/useDrawerStore';
import { useSessionStore } from '../../store/useSessionStore';
import { useToast } from '../../hooks/useToast';
import { fmt, fmt2, uid } from '../../utils/currency';
import { PaymentModes } from './PaymentModes';
import { CashInput } from './CashInput';
import { SplitPaymentModal } from './SplitPaymentModal';
import { ReceiptModal } from './ReceiptModal';
import { Button } from '../common/Button';
import {
  ArrowLeft, Check, ShieldCheck, AlertCircle, CreditCard, User,
  Star, Receipt, QrCode, Split, Lock, Sparkles, Banknote
} from 'lucide-react';
import {
  apiCardPayment,
  apiWalletPayment,
  apiGetGiftCard,
  apiRedeemGiftCard,
} from '../../services/api';

export function PaymentView() {
  const { lines, customer, fulfillment, paymentOnDelivery, clearCart } = useCartStore();
  const { subtotal, discountAmount, totalTax, grandTotal, itemCount } = useCartTotals();
  const { adjustStock, updateCustomerLoyalty, addOrder, fetchCustomers } = useCatalogStore();
  const { enqueueFbrInvoice } = useNetworkStore();
  const { addCashSale, fetchDrawerSession } = useDrawerStore();
  const { branch, employee } = useSessionStore();
  const { error, success } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (fetchCustomers) fetchCustomers();
    if (fetchDrawerSession) fetchDrawerSession(branch?.id || 'BR-VAL');
  }, [fetchCustomers, fetchDrawerSession, branch]);

  const [mode, setMode] = useState('cash');
  const [tendered, setTendered] = useState(String(Math.ceil(grandTotal || 0)));
  const [showSplit, setShowSplit] = useState(false);
  const [completedTx, setCompletedTx] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [giftCode, setGiftCode] = useState('');
  const [giftBalance, setGiftBalance] = useState(null);

  // If cart is empty and no transaction completed, redirect back
  if (lines.length === 0 && !completedTx) {
    return (
      <div className="card card-pad" style={{ maxWidth: 500, margin: '60px auto', textAlign: 'center', padding: 40, borderRadius: 24, border: '1.5px solid #E2E8F0' }}>
        <AlertCircle size={52} style={{ color: '#F59E0B', margin: '0 auto 16px' }} />
        <h3 style={{ fontSize: 22, fontWeight: 900, color: '#0F172A', margin: '0 0 8px' }}>No Items in POS Register</h3>
        <p className="muted" style={{ fontSize: 14, color: '#64748B' }}>Please scan products in checkout before navigating to the settlement terminal.</p>
        <Button variant="primary" icon={ArrowLeft} onClick={() => navigate('/checkout')} style={{ marginTop: 20, background: 'var(--af-red)', padding: '12px 24px', borderRadius: 99, fontWeight: 800 }}>
          Return to POS Checkout
        </Button>
      </div>
    );
  }

  const handleModeChange = (newMode) => {
    setMode(newMode);
    if (newMode === 'split') setShowSplit(true);
  };

  const handleVerifyGift = async () => {
    if (!giftCode || giftCode.trim().length === 0) {
      error('Please enter a gift card code first.');
      return;
    }
    try {
      const card = await apiGetGiftCard(giftCode.trim());
      if (card) {
        setGiftBalance(card.balance || 0);
        success(`Gift card verified! Available balance: ${fmt(card.balance || 0)}`);
      }
    } catch (err) {
      error(err.message || 'Invalid or expired gift card voucher');
      setGiftBalance(null);
    }
  };

  const processSale = async (overrideTenders = null) => {
    // COD orders don't require cash tendering at POS — payment happens at doorstep
    if (!paymentOnDelivery && mode === 'cash' && Number(tendered) < grandTotal) {
      error(`Cash tendered (${fmt2(tendered)}) is less than invoice grand total (${fmt2(grandTotal)})`);
      return;
    }
    if (!paymentOnDelivery && mode === 'gift' && (!giftBalance || giftBalance < grandTotal) && !overrideTenders && navigator.onLine) {
      error('Gift card balance is insufficient or unverified for full settlement.');
      return;
    }

    setProcessing(true);

    try {
      if (navigator.onLine && !overrideTenders) {
        if (mode === 'card') {
          await apiCardPayment(grandTotal, '4000-12XX-XXXX-3456', 'AUTH' + Math.floor(1000 + Math.random() * 9000), 'TERM-VAL-01');
        } else if (mode === 'qr') {
          await apiWalletPayment('Raast/JazzCash', customer?.phone || '0300-0000000', grandTotal);
        } else if (mode === 'gift' && giftCode) {
          await apiRedeemGiftCard(giftCode.trim(), grandTotal);
        }
      }
    } catch (err) {
      error(`Payment processing failed on server: ${err.message || 'Gateway error'}`);
      setProcessing(false);
      return;
    }

    // 1. Deduct catalog inventory levels (FR1, FR3)
    lines.forEach((l) => {
        if (l.sku) adjustStock(l.sku, -(l.kind === 'weighed' ? 1 : l.qty), 'POS Retail Sale');
      });

      // 2. Add cash to register opening drawer if cash involved (FR11)
      if (mode === 'cash' || mode === 'split') {
        addCashSale(grandTotal);
      }

      // 3. Award loyalty points to customer CRM (1 point per Rs 100 spent) (FR8)
      const earnedPoints = Math.floor(grandTotal / 100);
      if (customer && customer.id) {
        updateCustomerLoyalty(customer.id, earnedPoints);
      }

      // 4. Generate invoice transaction object
      const tenders = overrideTenders || (mode === 'cash' ? ['Cash'] : mode === 'card' ? ['EMV Credit Card'] : mode === 'qr' ? ['JazzCash / Raast QR'] : [mode.toUpperCase()]);
      const txData = {
        inv: uid('AF-INV'),
        ts: Date.now(),
        branch: branch?.name || 'Valencia Town Hub',
        branchId: branch?.id || 'BR-VAL',
        cashier: employee?.name || 'Cashier Register #1',
        employeeId: employee?.id || undefined,
        customer: customer || null,
        lines: [...lines],
        subtotal,
        discountAmount,
        tax: totalTax,
        total: grandTotal,
        tenders,
        tendered: mode === 'cash' ? Number(tendered) : grandTotal,
        fulfillment,
        paymentOnDelivery,
      };

      // 4b. Push completed order to Orders View (channel + payment method)
      const paymentMethod = paymentOnDelivery
        ? 'Cash on Delivery (COD)'
        : tenders[0] || 'Cash';
      const newOrder = {
        id: txData.inv,
        channel: fulfillment,          // 'delivery' | 'pickup' | 'collect'
        paymentMethod,
        customer: customer?.name || 'Walk-in Customer',
        phone: customer?.phone || '',
        address: customer?.address || '',
        branch: branch?.id || 'BR-VAL',
        status: fulfillment === 'delivery' ? 'placed' : 'ready',
        items: lines.map((l) => ({ name: l.name, qty: l.qty, variant: l.variant || undefined })),
        total: grandTotal,
        placedAt: Date.now(),
      };
      addOrder(newOrder);

      // 5. Transmit to FBR online IRIS or offline storage vault (FR10, FR12, FR14)
      const fiscalTx = enqueueFbrInvoice(txData);

      setProcessing(false);
      setCompletedTx(fiscalTx);
      success(`Transaction ${fiscalTx.inv} successfully integrated with FBR IRIS!`);
  };

  const handleNewSale = () => {
    clearCart();
    setCompletedTx(null);
    navigate('/checkout');
  };

  const earnedPoints = Math.floor(grandTotal / 100);

  return (
    <div className="payment-dashboard-layout">

      {/* TOP HERO HEADER BAR */}
      <div className="inventory-header-bar" style={{ borderRadius: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 52, height: 52, borderRadius: 16, background: 'var(--af-red)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF', boxShadow: '0 6px 16px rgba(200, 16, 46, 0.25)' }}>
            <CreditCard size={28} />
          </div>
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 900, color: '#0F172A', margin: 0 }}>
              FBR Tier-1 Checkout &amp; Settlement Terminal
            </h2>
            <p className="muted" style={{ fontSize: 13.5, margin: 0, fontWeight: 600 }}>
              Instant multi-tender authorization, digital tax compliance, and automated loyalty reward processing
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Button
            variant="outline"
            icon={Split}
            style={{ fontWeight: 800, padding: '10px 18px', borderRadius: 99, background: '#F8FAFC', border: '1.5px solid #CBD5E1', color: '#334155' }}
            onClick={() => setShowSplit(true)}
          >
            Split Payment
          </Button>
          <Button
            variant="ghost"
            icon={ArrowLeft}
            style={{ fontWeight: 800, padding: '10px 18px', borderRadius: 99, background: '#FFFFFF', border: '1.5px solid #CBD5E1', color: '#0F172A' }}
            onClick={() => navigate('/checkout')}
          >
            Back to Cart
          </Button>
        </div>
      </div>

      {/* TWIN KPI OPERATIONAL SNAPSHOT CARDS (NO CHARTS) */}
      <div className="orders-analytics-grid">

        {/* CARD 1: CUSTOMER CRM & LOYALTY VALUE TELEMETRY */}
        <div className="analytics-card" style={{ background: '#FFFFFF', borderRadius: 20, padding: 16, border: '1px solid #E2E8F0', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 46, height: 46, borderRadius: 14, background: '#FFFBEB', color: '#D97706', border: '1.5px solid #FDE68A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Star size={24} strokeWidth={2.5} />
              </div>
              <div>
                <h3 style={{ fontSize: 17, fontWeight: 900, color: '#0F172A', margin: 0 }}>
                  Customer Loyalty &amp; CRM Profile
                </h3>
                <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>So-Sweet Bakers VIP Rewards &amp; Tier Telemetry</span>
              </div>
            </div>
            {customer ? (
              <span style={{ background: '#DCFCE7', color: '#166534', padding: '5px 12px', borderRadius: 99, fontSize: 11.5, fontWeight: 900, border: '1px solid #86EFAC' }}>
                {customer.tier || 'Gold'} VIP VIP Tier
              </span>
            ) : (
              <span style={{ background: '#F1F5F9', color: '#475569', padding: '5px 12px', borderRadius: 99, fontSize: 11.5, fontWeight: 800 }}>
                Guest Walk-In Sale
              </span>
            )}
          </div>

          <div style={{ background: '#F8FAFC', borderRadius: 16, padding: '16px 20px', border: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
            {customer ? (
              <>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#64748B' }}>VERIFIED CUSTOMER PROFILE</div>
                  <div style={{ fontSize: 18, fontWeight: 900, color: '#0F172A', marginTop: 2 }}>{customer.name}</div>
                  <div style={{ fontSize: 12, color: '#475569', fontWeight: 600 }}>Phone: {customer.phone || '0321-4455667'}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: '#D97706', display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
                    <Sparkles size={14} /> AVAILABLE REWARD POINTS
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: '#0F172A' }}>{customer.points || 420} Pts</div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#16A34A' }}>+{earnedPoints} Pts on Invoice Closure</div>
                </div>
              </>
            ) : (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <User size={28} style={{ color: '#94A3B8' }} />
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: '#334155' }}>Unregistered Retail Customer</div>
                    <div style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>Attach a CRM mobile profile during checkout to accumulate VIP reward savings.</div>
                  </div>
                </div>
                <Button size="sm" variant="outline" onClick={() => navigate('/checkout')} style={{ fontWeight: 800, borderRadius: 99, background: '#FFFFFF' }}>
                  + Attach Customer
                </Button>
              </>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, color: '#64748B', borderTop: '1px dashed #CBD5E1', paddingTop: 12 }}>
            <span>Redemption Rate: Rs 1.00 per 1 Pt</span>
            <span style={{ color: '#0284C7' }}>Instant Point Valuation Enabled</span>
          </div>
        </div>

        {/* CARD 2: FBR TIER-1 FISCAL & REGISTER AUDIT TELEMETRY */}
        <div className="analytics-card" style={{ background: '#FFFFFF', borderRadius: 20, padding: 16, border: '1px solid #E2E8F0', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 46, height: 46, borderRadius: 14, background: '#F0FDF4', color: '#16A34A', border: '1.5px solid #BBF7D0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ShieldCheck size={24} strokeWidth={2.5} />
              </div>
              <div>
                <h3 style={{ fontSize: 17, fontWeight: 900, color: '#0F172A', margin: 0 }}>
                  FBR IRIS Fiscal Integration
                </h3>
                <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>Federal Board of Revenue Live Tax Protocol</span>
              </div>
            </div>
            <span style={{ background: '#F0FDF4', color: '#15803D', padding: '5px 14px', borderRadius: 99, fontSize: 11.5, fontWeight: 900, border: '1.5px solid #22C55E', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#22C55E', display: 'inline-block' }} />
              ONLINE &amp; SYNCHRONIZED
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
            <div style={{ background: '#F8FAFC', padding: '12px 16px', borderRadius: 16, border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#64748B' }}>ACTIVE BRANCH REGISTER</div>
              <div style={{ fontSize: 14, fontWeight: 900, color: '#0F172A', marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {branch?.name || 'Valencia Hub #4'}
              </div>
            </div>
            <div style={{ background: '#F8FAFC', padding: '12px 16px', borderRadius: 16, border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#64748B' }}>OPENING CASHIER ID</div>
              <div style={{ fontSize: 14, fontWeight: 900, color: '#0F172A', marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {employee?.name || 'Tariq Mehmood'}
              </div>
            </div>
            <div style={{ background: '#F8FAFC', padding: '12px 16px', borderRadius: 16, border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#64748B' }}>GST TAX PROTOCOL</div>
              <div style={{ fontSize: 14, fontWeight: 900, color: 'var(--af-red)', marginTop: 4 }}>
                18% Standard Tier-1
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, color: '#64748B', borderTop: '1px dashed #CBD5E1', paddingTop: 12 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Lock size={14} style={{ color: '#16A34A' }} /> FBR Digital Encryption Vault Active
            </span>
            <span>QR Receipt Signature Auto-Assigned</span>
          </div>
        </div>

      </div>

      {/* DUAL-COLUMN MASTER SETTLEMENT WORKSPACE */}
      <div className="payment-main-grid">

        {/* LEFT COLUMN: ITEMIZED INVOICE LEDGER */}
        <div style={{ background: '#FFFFFF', borderRadius: 24, padding: 26, border: '1px solid #E2E8F0', boxShadow: '0 4px 24px rgba(0,0,0,0.03)', display: 'flex', flexDirection: 'column', gap: 18, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1.5px dashed #CBD5E1', paddingBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Receipt size={22} style={{ color: 'var(--af-red)' }} />
              <h3 style={{ fontSize: 19, fontWeight: 900, color: '#0F172A', margin: 0 }}>Order Settlement Ledger</h3>
            </div>
            <span style={{ background: '#F1F5F9', color: '#334155', padding: '4px 12px', borderRadius: 99, fontSize: 12.5, fontWeight: 800 }}>
              {itemCount} Scanned Items
            </span>
          </div>

          {/* ITEM BREAKDOWN LIST */}
          <div style={{ maxHeight: 310, overflowY: 'auto', paddingRight: 6, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {lines.map((item, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: '#F8FAFC', borderRadius: 14, border: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                  <span style={{ width: 28, height: 28, borderRadius: 8, background: '#E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 12, color: '#334155', flexShrink: 0 }}>
                    {item.qty}x
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: 14.5, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.name} {item.variant ? `(${item.variant})` : ''}
                    </div>
                    <div style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>
                      Unit Price: {fmt(item.price)}
                    </div>
                  </div>
                </div>
                <span style={{ fontWeight: 900, fontSize: 15, color: '#0F172A', marginLeft: 12, flexShrink: 0 }}>
                  {fmt(item.price * item.qty)}
                </span>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1.5px solid #E2E8F0', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14.5, color: '#475569', fontWeight: 700 }}>
              <span>Subtotal ({itemCount} items):</span>
              <span style={{ color: '#0F172A', fontWeight: 800 }}>{fmt2(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14.5, color: 'var(--af-red)', fontWeight: 800 }}>
                <span>Discount Reduction Applied:</span>
                <span>- {fmt2(discountAmount)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14.5, color: '#475569', fontWeight: 700 }}>
              <span>FBR GST Taxes Included (18%):</span>
              <span style={{ color: '#0F172A', fontWeight: 800 }}>{fmt2(totalTax)}</span>
            </div>

            {/* GRAND TOTAL DUE HIGHLIGHT */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#0F172A', color: '#FFFFFF', padding: '18px 22px', borderRadius: 18, marginTop: 8, boxShadow: '0 8px 24px rgba(15, 23, 42, 0.2)' }}>
              <span style={{ fontSize: 18, fontWeight: 800 }}>Grand Total Due:</span>
              <span className="mono" style={{ fontSize: 30, fontWeight: 900, color: 'var(--af-gold)' }}>
                {fmt2(grandTotal)}
              </span>
            </div>
          </div>

          <div style={{ background: '#F0FDF4', color: '#166534', padding: '12px 16px', borderRadius: 14, fontSize: 12.5, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, border: '1.5px solid #86EFAC' }}>
            <ShieldCheck size={18} style={{ color: '#16A34A' }} />
            <span>FBR Tier-1 Fiscal Compliant · Auto-Generates Scannable QR &amp; Digital Receipt</span>
          </div>
        </div>

        {/* RIGHT COLUMN: TENDER SELECTION & PAYMENT CONTROLLER */}
        <div style={{ background: '#FFFFFF', borderRadius: 24, padding: 26, border: '1px solid #E2E8F0', boxShadow: '0 4px 24px rgba(0,0,0,0.03)', display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          <div>
            <h3 style={{ fontSize: 19, fontWeight: 900, color: '#0F172A', margin: '0 0 4px' }}>Select Settlement Instrument</h3>
            <p className="muted" style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#64748B' }}>
              Choose customer payment method to verify funds and close transaction register.
            </p>
          </div>

          {/* PAYMENT MODES — locked to COD banner when paymentOnDelivery is ON */}
          {paymentOnDelivery ? (
            <div style={{
              background: '#F0FDF4', border: '2px solid #22C55E', borderRadius: 20,
              padding: '20px 22px', display: 'flex', alignItems: 'center', gap: 16,
            }}>
              <div style={{
                width: 52, height: 52, borderRadius: 14,
                background: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0, boxShadow: '0 4px 14px rgba(22,163,74,0.3)',
              }}>
                <Banknote size={26} strokeWidth={2} color="#FFFFFF" />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 16, fontWeight: 900, color: '#15803D' }}>Cash on Delivery (COD)</div>
                <div style={{ fontSize: 12.5, color: '#16A34A', fontWeight: 600, marginTop: 3 }}>
                  Payment will be collected from customer at doorstep. No POS tender required.
                </div>
              </div>
              <div style={{
                background: '#DCFCE7', color: '#15803D', fontSize: 11, fontWeight: 900,
                padding: '5px 12px', borderRadius: 99, border: '1.5px solid #86EFAC', whiteSpace: 'nowrap',
              }}>
                LOCKED · COD
              </div>
            </div>
          ) : (
            <>
              <PaymentModes selected={mode} onChange={handleModeChange} />

              {/* CONDITIONAL SETTLEMENT PANELS */}
              {mode === 'cash' && (
                <CashInput total={grandTotal} tendered={tendered} onChange={(val) => setTendered(val)} />
              )}

              {mode === 'card' && (
                <div style={{ background: '#EFF6FF', color: '#1E40AF', padding: 28, borderRadius: 20, border: '2px solid #93C5FD', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 16px rgba(37, 99, 235, 0.15)' }}>
                    <CreditCard size={32} style={{ color: '#2563EB' }} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 900, fontSize: 18, color: '#1E40AF' }}>EMV Contactless POS Terminal Active</div>
                    <div style={{ fontSize: 13.5, marginTop: 6, color: '#3B82F6', fontWeight: 600, maxWidth: 360 }}>
                      Please instruct customer to insert, swipe, or tap their Visa / Mastercard debit or credit card on the payment terminal.
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#DBEAFE', padding: '6px 16px', borderRadius: 99, fontSize: 12, fontWeight: 800, color: '#1D4ED8', marginTop: 4 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#2563EB' }} />
                    Awaiting Terminal Response...
                  </div>
                </div>
              )}

              {mode === 'qr' && (
                <div style={{ background: '#F0F9FF', color: '#0369A1', padding: 28, borderRadius: 20, border: '2px solid #7DD3FC', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 72, height: 72, borderRadius: 16, background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1.5px solid #BAE6FD', boxShadow: '0 4px 16px rgba(2, 132, 199, 0.12)' }}>
                    <QrCode size={44} style={{ color: '#0284C7' }} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 900, fontSize: 18, color: '#0369A1' }}>Raast / EasyPaisa / JazzCash QR Scan</div>
                    <div style={{ fontSize: 13.5, marginTop: 6, color: '#0284C7', fontWeight: 600, maxWidth: 380 }}>
                      Customer scans this POS dynamic barcode from their banking mobile app or digital wallet to instantly transfer funds.
                    </div>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 800, background: '#E0F2FE', padding: '6px 16px', borderRadius: 99, color: '#0369A1' }}>
                    Instant Zero-Fee Raast Settlement
                  </span>
                </div>
              )}

              {mode === 'loyalty' && (
                <div style={{ background: '#FFFBEB', color: '#B45309', padding: 26, borderRadius: 20, border: '2px solid #FDE68A', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 16px rgba(217, 119, 6, 0.15)' }}>
                    <Star size={32} style={{ color: '#D97706' }} fill="#D97706" />
                  </div>
                  <div>
                    <div style={{ fontWeight: 900, fontSize: 18, color: '#92400E' }}>VIP Reward Points Redemption</div>
                    <div style={{ fontSize: 13.5, marginTop: 4, color: '#B45309', fontWeight: 600 }}>
                      Available points balance: <strong>{customer?.points || 420} Pts</strong> (Worth Rs {customer?.points || 420})
                    </div>
                  </div>
                  <Button variant="outline" style={{ background: '#FFFFFF', borderColor: '#F59E0B', color: '#D97706', fontWeight: 800, borderRadius: 99 }}>
                    Apply Points to Invoice Discount
                  </Button>
                </div>
              )}

              {mode === 'gift' && (
                <div style={{ background: '#FAF5FF', color: '#6B21A8', padding: 26, borderRadius: 20, border: '2px solid #E9D5FF', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ fontWeight: 900, fontSize: 17, color: '#581C87', textAlign: 'center' }}>So-Sweet Bakers e-Gift Card Voucher Redemption</div>
                  <div>
                    <label style={{ fontSize: 12.5, fontWeight: 800, color: '#6B21A8', marginBottom: 6, display: 'block' }}>Enter Voucher Serial Code:</label>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <input
                        type="text"
                        placeholder="GIFT-XXXX"
                        value={giftCode}
                        onChange={(e) => setGiftCode(e.target.value)}
                        className="mono"
                        style={{ flex: 1, height: 50, borderRadius: 12, border: '2px solid #C084FC', padding: '0 16px', fontWeight: 800, fontSize: 16, outline: 'none' }}
                      />
                      <Button onClick={handleVerifyGift} style={{ background: '#9333EA', color: '#FFFFFF', fontWeight: 800, padding: '0 22px', borderRadius: 12, height: 50 }}>
                        Verify Balance
                      </Button>
                    </div>
                    {giftBalance !== null && (
                      <div style={{ marginTop: 12, fontWeight: 800, color: giftBalance >= grandTotal ? '#16A34A' : '#D97706', fontSize: 14 }}>
                        Available Voucher Balance: {fmt2(giftBalance)}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {mode === 'split' && (
                <div style={{ background: '#FFF1F2', color: '#9F1239', padding: 26, borderRadius: 20, border: '2px solid #FDA4AF', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 16px rgba(225, 29, 72, 0.15)' }}>
                    <Split size={32} style={{ color: '#E11D48' }} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 900, fontSize: 18, color: '#881337' }}>Multi-Tender Split Billing</div>
                    <div style={{ fontSize: 13.5, marginTop: 4, color: '#9F1239', fontWeight: 600 }}>
                      Divide total due across Cash, Debit Card, Raast, and Loyalty Points.
                    </div>
                  </div>
                  <Button onClick={() => setShowSplit(true)} style={{ background: '#E11D48', color: '#FFFFFF', fontWeight: 800, padding: '12px 24px', borderRadius: 99 }}>
                    Configure Split Amounts Now
                  </Button>
                </div>
              )}
            </>
          )}

          <div style={{ marginTop: 'auto', paddingTop: 10 }}>
            <Button
              variant="primary"
              size="lg"
              block
              icon={Check}
              onClick={() => processSale()}
              disabled={processing || (!paymentOnDelivery && mode === 'cash' && Number(tendered) < grandTotal)}
              style={{
                height: 62,
                fontSize: 18.5,
                fontWeight: 900,
                borderRadius: 99,
                background: (processing || (!paymentOnDelivery && mode === 'cash' && Number(tendered) < grandTotal)) ? '#94A3B8' : 'var(--af-red)',
                boxShadow: (processing || (!paymentOnDelivery && mode === 'cash' && Number(tendered) < grandTotal)) ? 'none' : '0 10px 28px -4px rgba(200, 16, 46, 0.4)'
              }}
            >
              {processing ? 'Communicating with FBR IRIS...' : `Complete Sale & Print Receipt · ${fmt(grandTotal)}`}
            </Button>
          </div>

        </div>

      </div>

      {/* OVERLAY DIALOGS */}
      <SplitPaymentModal
        isOpen={showSplit}
        total={grandTotal}
        onClose={() => setShowSplit(false)}
        onConfirm={(tenders) => {
          setShowSplit(false);
          processSale(tenders);
        }}
      />

      <ReceiptModal
        isOpen={Boolean(completedTx)}
        transaction={completedTx}
        onClose={() => { }}
        onNewSale={handleNewSale}
      />
    </div>
  );
}
