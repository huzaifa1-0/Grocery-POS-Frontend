import React, { useState } from 'react';
import { ScanBar } from './ScanBar';
import { DepartmentTabs } from './DepartmentTabs';
import { ProductGrid } from './ProductGrid';
import { CartPanel } from './CartPanel';
import { useCartStore } from '../../store/useCartStore';
import { ScaleModal } from './ScaleModal';
import { VariantModal } from './VariantModal';
import { SerialModal } from './SerialModal';
import { useToast } from '../../hooks/useToast';
import { FileText, ChevronDown, CheckCircle, Clock, ArrowUpRight } from 'lucide-react';

export function CheckoutView() {
  const { addLine, heldOrders } = useCartStore();
  const { success, info } = useToast();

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

  // Simulated live billing transactions list (mirroring FastCart reference layout)
  const simulatedHistory = [
    { id: '#1023', name: 'Emma Wilson', items: 9, total: 'Rs. 7,350', status: 'FBR Fiscalized', time: '12:45 PM', avatar: '👩' },
    { id: '#1024', name: 'Liam Johnson', items: 15, total: 'Rs. 18,450', status: 'Completed', time: '12:30 PM', avatar: '👨‍🦱' },
    { id: '#1025', name: 'Sophia Brown', items: 5, total: 'Rs. 3,125', status: 'Completed', time: '12:15 PM', avatar: '👧' },
  ];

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
              <h3 style={{ fontSize: 18, fontWeight: 900, color: '#0F172A', margin: 0 }}>Billing History &amp; Held Queue</h3>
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

            {simulatedHistory.map((tx, idx) => (
              <div
                key={tx.id}
                className={`billing-row-item ${idx === 0 && heldOrders.length === 0 ? 'active-highlight' : ''}`}
                onClick={() => info(`View FBR Tier-1 invoice details for receipt ${tx.id}`)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 200 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: idx === 0 && heldOrders.length === 0 ? 'rgba(255,255,255,0.2)' : '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
                    {tx.avatar}
                  </div>
                  <div>
                    <div style={{ fontSize: 14.5, fontWeight: 900, color: idx === 0 && heldOrders.length === 0 ? '#FFFFFF' : '#0F172A' }}>
                      {tx.name}
                    </div>
                    <div style={{ fontSize: 12, color: idx === 0 && heldOrders.length === 0 ? 'rgba(255,255,255,0.85)' : '#64748B', fontWeight: 600 }}>
                      {tx.id} &middot; {tx.time}
                    </div>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11, textTransform: 'uppercase', color: idx === 0 && heldOrders.length === 0 ? 'rgba(255,255,255,0.75)' : '#64748B', fontWeight: 700 }}>Total items</div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: idx === 0 && heldOrders.length === 0 ? '#FFFFFF' : '#0F172A' }}>{tx.items}</div>
                </div>

                <div>
                  <div style={{ fontSize: 11, textTransform: 'uppercase', color: idx === 0 && heldOrders.length === 0 ? 'rgba(255,255,255,0.75)' : '#64748B', fontWeight: 700 }}>Total Amount</div>
                  <div style={{ fontSize: 16, fontWeight: 900, color: idx === 0 && heldOrders.length === 0 ? '#FFFFFF' : 'var(--af-red)' }}>{tx.total}</div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 12, fontWeight: 800, padding: '4px 10px', borderRadius: 99, background: idx === 0 && heldOrders.length === 0 ? 'rgba(255,255,255,0.2)' : '#E0F2FE', color: idx === 0 && heldOrders.length === 0 ? '#FFFFFF' : '#0369A1' }}>
                    {tx.status}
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
