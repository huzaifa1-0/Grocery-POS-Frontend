import React, { useState, useRef, useEffect } from 'react';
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
import { FileText, ChevronDown, CheckCircle, Clock, ArrowUpRight, Tag, ArrowUpDown } from 'lucide-react';

export function CheckoutView() {
  const { addLine, heldOrders, lines } = useCartStore();
  const { transactions } = useNetworkStore();
  const { products, fetchProducts } = useCatalogStore();
  const { success, info } = useToast();

  // Dropdowns
  const [brandFilter, setBrandFilter] = useState('all');
  const [sortBy, setSortBy] = useState('default');
  const [showBrandDrop, setShowBrandDrop] = useState(false);
  const [showSortDrop, setShowSortDrop] = useState(false);
  const brandRef = useRef(null);
  const sortRef = useRef(null);

  // Derive unique brands from products that have a brand field
  const brands = ['All Brands', ...Array.from(new Set(products.filter(p => p.brand).map(p => p.brand)))];

  const SORT_OPTIONS = [
    { key: 'default',    label: 'Default Order',    short: 'Default' },
    { key: 'name_asc',   label: 'Name: A → Z',     short: 'A → Z' },
    { key: 'name_desc',  label: 'Name: Z → A',     short: 'Z → A' },
    { key: 'price_asc',  label: 'Price: Low → High', short: 'Price ↑' },
    { key: 'price_desc', label: 'Price: High → Low', short: 'Price ↓' },
    { key: 'stock_asc',  label: 'Stock: Low → High', short: 'Stock ↑' },
  ];

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e) => {
      if (brandRef.current && !brandRef.current.contains(e.target)) setShowBrandDrop(false);
      if (sortRef.current && !sortRef.current.contains(e.target)) setShowSortDrop(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Dialog state for scan-triggered modals
  const { fetchPromotions } = useAdminStore();

  useEffect(() => {
    if (fetchProducts) fetchProducts();
    if (fetchPromotions) fetchPromotions();
  }, [fetchProducts, fetchPromotions]);

  // Dialog handling when product is selected via scan bar or short keys
  const [scaleProduct, setScaleProduct] = useState(null);
  const [variantProduct, setVariantProduct] = useState(null);
  const [serialProduct, setSerialProduct] = useState(null);
  const [activeTab, setActiveTab] = useState('today');
  const [activeMobileView, setActiveMobileView] = useState('catalog'); // 'catalog' | 'cart'

  const handleSelectFromScan = (product) => {
    if (product.kind === 'weighed') {
      setScaleProduct(product);
    } else if (product.kind === 'variant') {
      setVariantProduct(product);
    } else if (product.kind === 'serial') {
      setSerialProduct(product);
    } else {
      addLine(product, 1);
    }
    setActiveMobileView('cart');
  };

  const handleModalConfirm = (product, qty, variant = null, serial = null) => {
    addLine(product, qty, variant, serial);
    success(`Added ${product.name} to transaction`);
    setActiveMobileView('cart');
  };

  // Live billing transactions slice from synchronized network store
  const recentInvoices = (transactions || []).slice(0, 6);
  const avatarSymbols = ['🛍️', '🛒', '📦', '💳', '✨', '🏷️'];

  return (
    <div className="checkout-layout">
      
      {/* MOBILE/TABLET TOGGLE TABS */}
      <div className="mobile-view-tabs">
        <button
          type="button"
          onClick={() => setActiveMobileView('catalog')}
          className={`mobile-tab-btn ${activeMobileView === 'catalog' ? 'active' : ''}`}
        >
          Catalog Products
        </button>
        <button
          type="button"
          onClick={() => setActiveMobileView('cart')}
          className={`mobile-tab-btn ${activeMobileView === 'cart' ? 'active' : ''}`}
          style={{ position: 'relative' }}
        >
          Active Cart
          {lines.length > 0 && (
            <span style={{
              marginLeft: 6, background: 'var(--af-red)', color: '#FFFFFF',
              fontSize: 10, fontWeight: 900, padding: '2px 6px', borderRadius: 99
            }}>
              {lines.reduce((acc, curr) => acc + (curr.qty || 1), 0)}
            </span>
          )}
        </button>
      </div>

      {/* CENTER WORKSPACE (SEARCH, CATALOG CARD & BILLING HISTORY) */}
      <div className={`checkout-main ${activeMobileView === 'catalog' ? 'mobile-active' : 'mobile-hidden'}`}>
        
        {/* TOP WIDE SEARCH & SCALABLE SCAN ACTIONS */}
        <ScanBar onSelectProduct={handleSelectFromScan} />

        {/* MASTER SCROLLABLE CENTER GRID WRAPPER */}
        <div className="checkout-center-scroll">
          {/* MAIN CATALOG WHITE CONTAINER CARD */}
          <div className="catalog-container-card">
          <div className="catalog-header-row">
            <h2 style={{ fontSize: 22, fontWeight: 900, color: '#0F172A', margin: 0 }}>Products</h2>
            
            <div style={{ display: 'flex', gap: 8 }}>

              {/* BRAND FILTER DROPDOWN */}
              <div ref={brandRef} style={{ position: 'relative' }}>
                <button
                  type="button"
                  className="catalog-filter-btn"
                  onClick={() => { setShowBrandDrop(v => !v); setShowSortDrop(false); }}
                  style={{
                    padding: '7px 14px', borderRadius: 10,
                    background: brandFilter !== 'all' ? '#EFF6FF' : '#F8FAFC',
                    border: brandFilter !== 'all' ? '1.5px solid #3B82F6' : '1.5px solid #E2E8F0',
                    fontSize: 12.5, fontWeight: 700,
                    color: brandFilter !== 'all' ? '#2563EB' : '#475569',
                    display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer',
                    transition: 'all 0.15s',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  <Tag size={13} strokeWidth={2.3} style={{ flexShrink: 0 }} />
                  <span>{brandFilter === 'all' ? 'Brand' : brandFilter}</span>
                  <ChevronDown size={13} style={{ transform: showBrandDrop ? 'rotate(180deg)' : 'none', transition: '0.15s', flexShrink: 0 }} />
                </button>

                {showBrandDrop && (
                  <div style={{
                    position: 'absolute', top: 'calc(100% + 6px)', right: 0, zIndex: 200,
                    background: '#FFFFFF', border: '1.5px solid #E2E8F0', borderRadius: 14,
                    boxShadow: '0 8px 30px rgba(0,0,0,0.1)', minWidth: 180,
                    padding: 6, display: 'flex', flexDirection: 'column', gap: 2,
                  }}>
                    {brands.map((b) => {
                      const key = b === 'All Brands' ? 'all' : b;
                      const isActive = brandFilter === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => { setBrandFilter(key); setShowBrandDrop(false); }}
                          style={{
                            textAlign: 'left', padding: '8px 12px', borderRadius: 9,
                            background: isActive ? '#EFF6FF' : 'transparent',
                            border: 'none', fontSize: 12.5, fontWeight: isActive ? 800 : 600,
                            color: isActive ? '#2563EB' : '#334155', cursor: 'pointer',
                            transition: 'background 0.1s',
                          }}
                          onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = '#F8FAFC'; }}
                          onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
                        >
                          {b}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* SORT BY DROPDOWN */}
              <div ref={sortRef} style={{ position: 'relative' }}>
                <button
                  type="button"
                  className="catalog-filter-btn"
                  onClick={() => { setShowSortDrop(v => !v); setShowBrandDrop(false); }}
                  style={{
                    padding: '7px 14px', borderRadius: 10,
                    background: sortBy !== 'default' ? '#FFF7ED' : '#F8FAFC',
                    border: sortBy !== 'default' ? '1.5px solid #F59E0B' : '1.5px solid #E2E8F0',
                    fontSize: 12.5, fontWeight: 700,
                    color: sortBy !== 'default' ? '#B45309' : '#475569',
                    display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer',
                    transition: 'all 0.15s',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  <ArrowUpDown size={13} strokeWidth={2.3} style={{ flexShrink: 0 }} />
                  <span style={{ display: 'inline-flex', alignItems: 'center' }}>
                    {sortBy === 'default' ? (
                      <>
                        <span className="btn-label-desktop">Sort By</span>
                        <span className="btn-label-mobile">Sort</span>
                      </>
                    ) : (
                      <>
                        <span className="btn-label-desktop">{SORT_OPTIONS.find(s => s.key === sortBy)?.label}</span>
                        <span className="btn-label-mobile">{SORT_OPTIONS.find(s => s.key === sortBy)?.short}</span>
                      </>
                    )}
                  </span>
                  <ChevronDown size={13} style={{ transform: showSortDrop ? 'rotate(180deg)' : 'none', transition: '0.15s', flexShrink: 0 }} />
                </button>

                {showSortDrop && (
                  <div style={{
                    position: 'absolute', top: 'calc(100% + 6px)', right: 0, zIndex: 200,
                    background: '#FFFFFF', border: '1.5px solid #E2E8F0', borderRadius: 14,
                    boxShadow: '0 8px 30px rgba(0,0,0,0.1)', minWidth: 200,
                    padding: 6, display: 'flex', flexDirection: 'column', gap: 2,
                  }}>
                    {SORT_OPTIONS.map(({ key, label }) => {
                      const isActive = sortBy === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => { setSortBy(key); setShowSortDrop(false); }}
                          style={{
                            textAlign: 'left', padding: '8px 12px', borderRadius: 9,
                            background: isActive ? '#FFF7ED' : 'transparent',
                            border: 'none', fontSize: 12.5, fontWeight: isActive ? 800 : 600,
                            color: isActive ? '#B45309' : '#334155', cursor: 'pointer',
                            transition: 'background 0.1s',
                          }}
                          onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = '#F8FAFC'; }}
                          onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* HORIZONTAL DEPARTMENT PILLS ROW */}
          <DepartmentTabs />

          {/* PRODUCT GRID ITEMS */}
          <ProductGrid brandFilter={brandFilter} sortBy={sortBy} />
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
                  className="billing-row-item parked-cart-row active-highlight"
                  onClick={() => info(`Parked Cart #${h.id} ready to recall from Cart actions`)}
                >
                  <div className="billing-user-col" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>
                      ⏸️
                    </div>
                    <div>
                      <div style={{ fontSize: 14.5, fontWeight: 900 }}>Parked Cart #{h.id} ({h.lines?.length || 0} items)</div>
                      <div style={{ fontSize: 12, opacity: 0.9, fontWeight: 600 }}>Suspended Transaction &middot; Tap Recall in cart to resume</div>
                    </div>
                  </div>
                  <div className="billing-status-col" style={{ fontSize: 16, fontWeight: 900 }}> PARKED QUEUE </div>
                </div>
              ))
            )}

            {recentInvoices.map((tx, idx) => (
              <div
                key={tx.inv || idx}
                className={`billing-row-item transaction-row ${idx === 0 && heldOrders.length === 0 ? 'active-highlight' : ''}`}
                onClick={() => info(`Invoice ${tx.inv}: FBR Status is ${tx.fbrStatus || 'SYNCED'}`)}
              >
                <div className="billing-user-col">
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: idx === 0 && heldOrders.length === 0 ? 'rgba(255,255,255,0.2)' : '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>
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

                <div className="billing-col billing-items-col">
                  <div className="billing-col-label" style={{ fontSize: 11, textTransform: 'uppercase', color: idx === 0 && heldOrders.length === 0 ? 'rgba(255,255,255,0.75)' : '#64748B', fontWeight: 700 }}>Items Count</div>
                  <div className="billing-col-val" style={{ fontSize: 15, fontWeight: 800, color: idx === 0 && heldOrders.length === 0 ? '#FFFFFF' : '#0F172A' }}>{tx.items?.length || 1}</div>
                </div>

                <div className="billing-col billing-total-col">
                  <div className="billing-col-label" style={{ fontSize: 11, textTransform: 'uppercase', color: idx === 0 && heldOrders.length === 0 ? 'rgba(255,255,255,0.75)' : '#64748B', fontWeight: 700 }}>Total Amount</div>
                  <div className="billing-col-val" style={{ fontSize: 16, fontWeight: 900, color: idx === 0 && heldOrders.length === 0 ? '#FFFFFF' : 'var(--af-red)' }}>{fmt(tx.total)}</div>
                </div>


                <div className="billing-status-col" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 12, fontWeight: 800, padding: '4px 10px', borderRadius: 99, background: idx === 0 && heldOrders.length === 0 ? 'rgba(255,255,255,0.2)' : '#E0F2FE', color: idx === 0 && heldOrders.length === 0 ? '#FFFFFF' : '#0369A1', whiteSpace: 'nowrap' }}>
                    {tx.fbrStatus || 'SYNCED'}
                  </span>
                  <div className="billing-arrow-btn" style={{ width: 34, height: 34, borderRadius: 10, background: idx === 0 && heldOrders.length === 0 ? 'rgba(255,255,255,0.25)' : '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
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
      <div className={`checkout-sidebar ${activeMobileView === 'cart' ? 'mobile-active' : 'mobile-hidden'}`}>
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
