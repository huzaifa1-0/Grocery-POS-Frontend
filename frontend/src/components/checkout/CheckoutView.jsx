import React, { useState, useEffect } from 'react';
import { ScanBar } from './ScanBar';
import { DepartmentTabs } from './DepartmentTabs';
import { ProductGrid } from './ProductGrid';
import { CartPanel } from './CartPanel';
import { useCartStore } from '../../store/useCartStore';
import { useNetworkStore } from '../../store/useNetworkStore';
import { useCatalogStore } from '../../store/useCatalogStore';
import { useAdminStore } from '../../store/useAdminStore';
import { ScaleModal } from './ScaleModal';
import { VariantModal } from './VariantModal';
import { SerialModal } from './SerialModal';
import { useToast } from '../../hooks/useToast';
import { fmt } from '../../utils/currency';
import { FileText, ChevronDown, CheckCircle, Clock, ArrowUpRight } from 'lucide-react';

export function CheckoutView() {
  const { addLine, heldOrders } = useCartStore();
  const { transactions } = useNetworkStore();
  const { fetchProducts } = useCatalogStore();
  const { fetchPromotions } = useAdminStore();
  const { success, info } = useToast();

  useEffect(() => {
    if (fetchProducts) fetchProducts();
    if (fetchPromotions) fetchPromotions();
  }, [fetchProducts, fetchPromotions]);

  // Dialog handling when product is selected via scan bar or short keys
  const [scaleProduct, setScaleProduct] = useState(null);
  const [variantProduct, setVariantProduct] = useState(null);
  const [serialProduct, setSerialProduct] = useState(null);
  const [activeTab, setActiveTab] = useState('today');

  const handleSelectFromScan = (product) => {
    if (product.kind === 'weighed') {
      setScaleProduct(product);
    } else if (product.kind === 'variant') {
      setVariantProduct(product);
    } else if (product.kind === 'serial') {
      setSerialProduct(product);
    } else {
      addLine(product, 1);
      success(`Scanned & added ${product.name}`);
    }
  };

  const handleModalConfirm = (product, qty, variant = null, serial = null) => {
    addLine(product, qty, variant, serial);
    success(`Added ${product.name} to transaction`);
  };

  // Live billing transactions slice from synchronized network store
  const recentInvoices = (transactions || []).slice(0, 6);
  const avatarSymbols = ['🛍️', '🛒', '📦', '💳', '✨', '🏷️'];

  return (
    <div className="checkout-layout">
      
      {/* CENTER WORKSPACE (SEARCH, CATALOG CARD & BILLING HISTORY) */}
      <div className="checkout-main">
        
        {/* TOP WIDE SEARCH & SCALABLE SCAN ACTIONS */}
        <ScanBar onSelectProduct={handleSelectFromScan} />

        {/* MASTER SCROLLABLE CENTER GRID WRAPPER */}
        <div className="checkout-center-scroll">
          {/* MAIN CATALOG WHITE CONTAINER CARD */}
          <div className="catalog-container-card">
          <div className="catalog-header-row">
            <h2 style={{ fontSize: 22, fontWeight: 900, color: '#0F172A', margin: 0 }}>Products</h2>
            
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ padding: '8px 16px', borderRadius: 12, background: '#F8FAFC', border: '1.5px solid #E2E8F0', fontSize: 13, fontWeight: 700, color: '#475569', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <span>Product Brand</span>
                <ChevronDown size={14} />
              </div>
              <div style={{ padding: '8px 16px', borderRadius: 12, background: '#F8FAFC', border: '1.5px solid #E2E8F0', fontSize: 13, fontWeight: 700, color: '#475569', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <span>Sort By</span>
                <ChevronDown size={14} />
              </div>
            </div>
          </div>

          {/* HORIZONTAL DEPARTMENT PILLS ROW */}
          <DepartmentTabs />

          {/* PRODUCT GRID ITEMS */}
          <ProductGrid />
        </div>

        {/* BOTTOM BILLING HISTORY / ACTIVE OPERATIONS CONTAINER CARD */}
        <div className="billing-history-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(14,165,233,0.1)', color: '#0EA5E9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FileText size={18} strokeWidth={2.5} />
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 900, color: '#0F172A', margin: 0 }}>Live Billing &amp; Held Queue</h3>
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <div style={{ padding: '6px 14px', borderRadius: 12, background: '#F1F5F9', border: '1px solid #E2E8F0', fontSize: 12, fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <span>Today</span>
                <ChevronDown size={14} />
              </div>
            </div>
          </div>

          {/* TRANSACTIONS & PARKED CARTS LIST */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {heldOrders.length > 0 && (
              heldOrders.map((h, idx) => (
                <div
                  key={`held-${idx}`}
                  className="billing-row-item active-highlight"
                  onClick={() => info(`Parked Cart #${h.id} ready to recall from Cart actions`)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>
                      ⏸️
                    </div>
                    <div>
                      <div style={{ fontSize: 14.5, fontWeight: 900 }}>Parked Cart #{h.id} ({h.lines?.length || 0} items)</div>
                      <div style={{ fontSize: 12, opacity: 0.9, fontWeight: 600 }}>Suspended Transaction &middot; Tap Recall in cart to resume</div>
                    </div>
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 900 }}> PARKED QUEUE </div>
                </div>
              ))
            )}

            {recentInvoices.map((tx, idx) => (
              <div
                key={tx.inv || idx}
                className={`billing-row-item ${idx === 0 && heldOrders.length === 0 ? 'active-highlight' : ''}`}
                onClick={() => info(`Invoice ${tx.inv}: FBR Status is ${tx.fbrStatus || 'SYNCED'}`)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 200 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: idx === 0 && heldOrders.length === 0 ? 'rgba(255,255,255,0.2)' : '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
                    {avatarSymbols[idx % avatarSymbols.length]}
                  </div>
                  <div>
                    <div style={{ fontSize: 14.5, fontWeight: 900, color: idx === 0 && heldOrders.length === 0 ? '#FFFFFF' : '#0F172A' }}>
                      {tx.customer ? tx.customer.name : 'Walk-In Shopper'}
                    </div>
                    <div style={{ fontSize: 12, color: idx === 0 && heldOrders.length === 0 ? 'rgba(255,255,255,0.85)' : '#64748B', fontWeight: 600 }}>
                      {tx.inv} &middot; {new Date(tx.ts || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11, textTransform: 'uppercase', color: idx === 0 && heldOrders.length === 0 ? 'rgba(255,255,255,0.75)' : '#64748B', fontWeight: 700 }}>Items Count</div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: idx === 0 && heldOrders.length === 0 ? '#FFFFFF' : '#0F172A' }}>{tx.items?.length || 1}</div>
                </div>

                <div>
                  <div style={{ fontSize: 11, textTransform: 'uppercase', color: idx === 0 && heldOrders.length === 0 ? 'rgba(255,255,255,0.75)' : '#64748B', fontWeight: 700 }}>Total Amount</div>
                  <div style={{ fontSize: 16, fontWeight: 900, color: idx === 0 && heldOrders.length === 0 ? '#FFFFFF' : 'var(--af-red)' }}>{fmt(tx.total)}</div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 12, fontWeight: 800, padding: '4px 10px', borderRadius: 99, background: idx === 0 && heldOrders.length === 0 ? 'rgba(255,255,255,0.2)' : '#E0F2FE', color: idx === 0 && heldOrders.length === 0 ? '#FFFFFF' : '#0369A1' }}>
                    {tx.fbrStatus || 'SYNCED'}
                  </span>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: idx === 0 && heldOrders.length === 0 ? 'rgba(255,255,255,0.25)' : '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <ArrowUpRight size={16} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        </div>

      </div>

      {/* RIGHT: REGISTER CART PANEL WHITE CONTAINER CARD */}
      <div className="checkout-sidebar">
        <CartPanel />
      </div>

      {/* SCAN BAR TRIGGERED MODALS */}
      <ScaleModal
        isOpen={Boolean(scaleProduct)}
        product={scaleProduct}
        onClose={() => setScaleProduct(null)}
        onConfirm={handleModalConfirm}
      />
      <VariantModal
        isOpen={Boolean(variantProduct)}
        product={variantProduct}
        onClose={() => setVariantProduct(null)}
        onConfirm={handleModalConfirm}
      />
      <SerialModal
        isOpen={Boolean(serialProduct)}
        product={serialProduct}
        onClose={() => setSerialProduct(null)}
        onConfirm={handleModalConfirm}
      />
    </div>
  );
}
