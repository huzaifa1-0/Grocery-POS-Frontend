import React, { useState, useEffect } from 'react';
import { useCatalogStore } from '../../store/useCatalogStore';
import { useToast } from '../../hooks/useToast';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { fmt } from '../../utils/currency';
import { Boxes, Truck, AlertTriangle, Search, CheckCircle, RefreshCw, Trash2, Package, Clock, ClipboardList, Users, ArrowUpRight, SlidersHorizontal, Sparkles, Plus } from 'lucide-react';

export function InventoryView() {
  const { products = [], suppliers = [], purchaseOrders = [], wasteItems = [], adjustStock, receivePurchaseOrder, fetchProducts, fetchSuppliersAndPOs, addSupplier, createPurchaseOrder, addWasteItem, removeWasteItem } = useCatalogStore();
  const { success, error, info } = useToast();

  const [search, setSearch] = useState('');
  const [selectedProd, setSelectedProd] = useState(null);
  const [showSuppliersModal, setShowSuppliersModal] = useState(false);
  const [showWasteModal, setShowWasteModal] = useState(false);
  const [wasteSku, setWasteSku] = useState('');
  const [wasteQty, setWasteQty] = useState('1');
  const [wasteBatch, setWasteBatch] = useState('Check Daily Shelf Life');
  const [wasteReason, setWasteReason] = useState('Expired / Damaged Item');
  const [adjDelta, setAdjDelta] = useState('10');
  const [adjReason, setAdjReason] = useState('Supplier Stock Replenishment');
  const [vendorName, setVendorName] = useState('');
  const [vendorCat, setVendorCat] = useState('Grocery & Fresh');
  const [vendorTerms, setVendorTerms] = useState('Net 30');
  const [vendorLead, setVendorLead] = useState('5');

  useEffect(() => {
    if (fetchProducts) fetchProducts();
    if (fetchSuppliersAndPOs) fetchSuppliersAndPOs();
  }, [fetchProducts, fetchSuppliersAndPOs]);

  const handleAddVendor = (e) => {
    e.preventDefault();
    if (!vendorName.trim()) {
      error('Please enter a valid vendor company name.');
      return;
    }
    addSupplier({ name: vendorName.trim(), category: vendorCat, terms: vendorTerms, leadDays: Number(vendorLead) });
    success(`Registered authorized vendor: ${vendorName.trim()}`);
    setVendorName('');
  };

  // Filter products by search query
  const filteredProducts = (products || []).filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      (p.barcode && p.barcode.includes(search))
  );

  const handleAdjust = () => {
    const delta = parseInt(adjDelta, 10);
    if (isNaN(delta) || delta === 0) return;
    adjustStock(selectedProd.sku, delta, adjReason);
    success(`Adjusted stock for "${selectedProd.name}" by ${delta > 0 ? `+${delta}` : delta}`);
    setSelectedProd(null);
  };

  const handleReceivePO = (po) => {
    receivePurchaseOrder(po.id);
    success(`Received shipment for PO #${po.id}! Stock added to store inventory.`);
  };

  const handleAddWasteRecord = (e) => {
    e.preventDefault();
    if (!wasteSku) {
      error('Please select an inventory product.');
      return;
    }
    const prod = (products || []).find((p) => p.sku === wasteSku);
    if (!prod) {
      error('Selected product not found in catalog.');
      return;
    }
    const qty = parseInt(wasteQty, 10);
    if (isNaN(qty) || qty <= 0) {
      error('Please enter a valid quantity.');
      return;
    }
    addWasteItem({
      sku: prod.sku,
      name: prod.name,
      dept: prod.dept || 'grocery',
      icon: prod.icon || '📦',
      stock: qty,
      unit: prod.unit || 'units',
      batchNumber: wasteBatch.trim() || 'Check Daily Shelf Life',
      reason: wasteReason.trim() || 'Expired / Damaged Item',
    });
    success(`Added ${prod.name} to Expiry & Waste Management monitor!`);
    setShowWasteModal(false);
    setWasteSku('');
    setWasteQty('1');
  };

  const handleRemoveWaste = (e, item) => {
    e.stopPropagation();
    removeWasteItem(item.id, item.sku, item.name, item.stock || 1);
    success(`Removed ${item.name} from monitor & deducted stock for disposal!`);
  };

  // Helper to simulate stable relative restock times like in the FastCart reference image
  const getLastRestockedText = (index) => {
    const times = ['1 Day Ago', '2 Days Ago', '3 Days Ago', '4 Days Ago', '5 Days Ago', '6 Days Ago', '7 Days Ago'];
    return times[index % times.length];
  };

  return (
    <div className="inventory-dashboard-layout">
      
      {/* TOP HEADER BAR & VENDOR CONTROLS */}
      <div className="inventory-header-bar inventory-main-header" style={{ borderRadius: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, minWidth: 0 }}>
          <div style={{ width: 52, height: 52, borderRadius: 16, background: 'var(--af-red)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF', boxShadow: '0 6px 16px rgba(200, 16, 46, 0.25)', flexShrink: 0 }}>
            <Boxes size={28} />
          </div>
          <div style={{ minWidth: 0 }}>
            <h2 className="inventory-header-title" style={{ fontSize: 24, fontWeight: 900, color: '#0F172A', margin: 0, lineHeight: 1.2 }}>
              Inventory Vault &amp; Supply Chain Monitor
            </h2>
          </div>
        </div>

        <div className="inventory-top-controls" style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <Button 
            variant="outline" 
            icon={RefreshCw}
            style={{ fontWeight: 800, padding: '10px 18px', borderRadius: 99, background: '#F8FAFC', border: '1.5px solid #CBD5E1', color: '#334155', justifyContent: 'center' }}
            onClick={() => {
              if (fetchProducts) fetchProducts();
              if (fetchSuppliersAndPOs) fetchSuppliersAndPOs();
              info('Synchronized live EDI logistics shipment databases and inventory vaults from SQLite database.');
            }}
          >
            <span className="btn-label-desktop">Sync Logistics EDI</span>
            <span className="btn-label-mobile">Sync EDI</span>
          </Button>
          <Button 
            variant="primary" 
            icon={Users}
            style={{ background: '#0F172A', color: '#FFFFFF', fontWeight: 800, padding: '10px 22px', borderRadius: 99, justifyContent: 'center' }}
            onClick={() => setShowSuppliersModal(true)}
          >
            <span className="btn-label-desktop">Authorized Suppliers ({suppliers.length})</span>
            <span className="btn-label-mobile">Suppliers ({suppliers.length})</span>
          </Button>
        </div>
      </div>

      {/* DUAL-COLUMN MASTER INVENTORY WORKSPACE GRID */}
      <div className="inventory-main-grid">
        
        {/* ===================== LEFT COLUMN: PRODUCT LIST & STOCK CARD ===================== */}
        <div className="inventory-section-card" style={{ minWidth: 0, boxSizing: 'border-box' }}>
          <div className="inventory-section-header">
            <h3 className="inventory-section-title">
              <Package size={22} style={{ color: 'var(--af-red)', flexShrink: 0 }} />
              <span>Product List &amp; Stock Catalog</span>
            </h3>

            {/* LIVE CATALOG SEARCH FILTER */}
            <div className="inventory-search-box" style={{ position: 'relative', width: '100%', maxWidth: 340 }}>
              <Search size={16} style={{ position: 'absolute', left: 14, top: 13, color: '#94A3B8' }} />
              <input
                type="text"
                className="input"
                style={{ height: 42, paddingLeft: 40, borderRadius: 99, fontSize: 13, fontWeight: 600, background: '#F8FAFC', border: '1.5px solid #E2E8F0', width: '100%', boxSizing: 'border-box' }}
                placeholder="Search catalog by Name or SKU..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {/* HORIZONTAL PRODUCT ITEM PILLS FEED */}
          <div className="inventory-items-feed">
            {filteredProducts.length === 0 ? (
              <div style={{ padding: 48, textAlign: 'center', color: '#64748B', fontWeight: 700 }}>
                No inventory catalog items matched your search query.
              </div>
            ) : (
              filteredProducts.map((item, idx) => {
                const isOutOfStock = item.stock === 0;
                const isLowStock = item.stock > 0 && item.stock < 15;
                const isSelected = selectedProd && selectedProd.sku === item.sku;
                
                return (
                  <div 
                    key={item.sku} 
                    className={`inventory-item-pill ${isSelected ? 'active-row' : ''}`}
                    onClick={() => setSelectedProd(item)}
                  >
                    {/* COL 1: PRODUCT ICON, NAME & DEPT */}
                    <div className="inv-prod-info">
                      <div className="inv-prod-icon">{item.icon}</div>
                      <div className="inv-prod-details">
                        <span className="inv-prod-name" title={item.name}>{item.name}</span>
                        <span className="inv-prod-cat">{item.dept.toUpperCase()} &middot; {fmt(item.price)}</span>
                      </div>
                    </div>

                    {/* COL 2: STOCK AVAILABLE */}
                    <div className="inv-col-stat">
                      <span className="inv-col-label">Stock Available</span>
                      <span className="inv-col-value" style={{ color: isOutOfStock ? 'var(--af-red)' : isLowStock ? '#D97706' : '#0F172A' }}>
                        {item.stock} {item.unit || 'units'}
                      </span>
                    </div>



                    {/* COL 4: STATUS DOT BADGE */}
                    <div>
                      {isOutOfStock ? (
                        <span className="status-dot-badge" style={{ background: '#FEF2F2', color: 'var(--af-red)' }}>
                          <span className="status-dot dot-out-stock"></span>
                          Out Of Stock
                        </span>
                      ) : isLowStock ? (
                        <span className="status-dot-badge" style={{ background: '#FEF3C7', color: '#B45309' }}>
                          <span className="status-dot dot-low-stock"></span>
                          Low Stock Alert
                        </span>
                      ) : (
                        <span className="status-dot-badge" style={{ background: '#D1FAE5', color: '#065F46' }}>
                          <span className="status-dot dot-in-stock"></span>
                          In Stock
                        </span>
                      )}
                    </div>

                    {/* COL 5: ACTION BUTTON */}
                    <div onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="send-offers-btn outline"
                        onClick={() => setSelectedProd(item)}
                        style={{ padding: '8px 16px', fontWeight: 800 }}
                      >
                        Adjust Stock
                      </button>
                    </div>

                  </div>
                );
              })
            )}
          </div>

          {/* BOTTOM ORDER STOCK ACTION BAR BUTTON */}
          <div className="inventory-order-action-bar">
            <button 
              type="button" 
              className="inventory-main-btn"
              onClick={() => {
                const lowStockItems = (products || []).filter(p => p.stock < 15).map(p => ({ sku: p.sku, name: p.name, qty: 30 }));
                if (lowStockItems.length === 0) {
                  info('All store inventory levels are optimal (>15 units). No automated requisition required.');
                  return;
                }
                const supplierName = (suppliers || []).length > 0 ? suppliers[0].name : 'So-Sweet Wholesale Distributor';
                createPurchaseOrder({ supplier: supplierName, items: lowStockItems, eta: '2 Days' });
                success(`Created automated stock replenishment PO for ${lowStockItems.length} low-stock item(s) from ${supplierName}!`);
              }}
            >
              <ClipboardList size={20} style={{ flexShrink: 0 }} />
              <span className="btn-label-desktop">Order Stock Replenishment</span>
              <span className="btn-label-mobile">Replenish Stock</span>
            </button>
          </div>

        </div>

        {/* ===================== RIGHT COLUMN: RESTOCK POs & EXPIRY WASTE MONITOR ===================== */}
        <div className="inventory-right-column">
          
          {/* CARD 1: RESTOCK & SUPPLIER ORDERS */}
          <div className="inventory-section-card">
            <div className="inventory-section-header">
              <h3 className="inventory-section-title">
                <Truck size={22} style={{ color: '#0EA5E9' }} />
                Restock &amp; Supplier Orders
              </h3>
              <span style={{ fontSize: 12, fontWeight: 800, color: '#0EA5E9', background: '#E0F2FE', padding: '4px 10px', borderRadius: 99 }}>
                {purchaseOrders.filter(p => p.status !== 'Received').length} Pending Transit
              </span>
            </div>

            <div className="po-items-feed">
              {purchaseOrders.map((po) => {
                const isReceived = po.status === 'Received';
                return (
                  <div key={po.id} className={`po-row-pill ${isReceived ? 'received-row' : ''}`}>
                    <div className="inv-col-stat" style={{ width: '22%' }}>
                      <span className="inv-col-label">Order Ref</span>
                      <span className="inv-col-value" style={{ fontSize: 14 }}>#{po.id}</span>
                    </div>
                    <div className="inv-col-stat" style={{ width: '25%' }}>
                      <span className="inv-col-label">Supplier</span>
                      <span className="inv-col-value" style={{ fontSize: 14, color: '#1E293B' }}>{po.supplier}</span>
                    </div>
                    <div className="inv-col-stat" style={{ width: '25%' }}>
                      <span className="inv-col-label">Items &amp; ETA</span>
                      <span className="inv-col-value" style={{ fontSize: 12.5, color: '#475569' }} title={po.items.map(i => `${i.qty}x ${i.name}`).join(', ')}>
                        {po.items.length} Sku(s) &middot; {po.eta}
                      </span>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      {isReceived ? (
                        <span className="status-dot-badge" style={{ background: '#DBEAFE', color: '#1E40AF', padding: '6px 12px' }}>
                          ✔ Delivered
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="send-offers-btn primary"
                          style={{ padding: '8px 14px', fontSize: 12, fontWeight: 800, background: '#0EA5E9', borderColor: '#0EA5E9', boxShadow: '0 4px 12px rgba(14, 165, 233, 0.25)' }}
                          onClick={() => handleReceivePO(po)}
                        >
                          Receive Shipment
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* CARD 2: EXPIRY & WASTE MANAGEMENT */}
          <div className="inventory-section-card">
            <div className="inventory-section-header">
              <h3 className="inventory-section-title">
                <AlertTriangle size={22} style={{ color: 'var(--af-red)' }} />
                Expiry &amp; Waste Management
              </h3>
              <div className="waste-header-actions" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--af-red)', background: '#FEF2F2', padding: '4px 10px', borderRadius: 99, whiteSpace: 'nowrap' }}>
                  Perishable Monitor
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (products && products.length > 0 && !wasteSku) {
                      setWasteSku(products[0].sku);
                    }
                    setShowWasteModal(true);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    background: 'var(--af-red)',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: 99,
                    padding: '6px 14px',
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(220,38,38,0.25)',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <Plus size={15} /> Add Item
                </button>
              </div>
            </div>

            <div className="waste-items-feed" style={{ minHeight: 160 }}>
              {(!wasteItems || wasteItems.length === 0) ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 16px', textAlign: 'center', background: '#F8FAFC', borderRadius: 16, border: '1.5px dashed #CBD5E1', margin: '8px 0', boxSizing: 'border-box' }}>
                  <Package size={40} style={{ color: '#94A3B8', marginBottom: 12 }} />
                  <h4 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#334155' }}>No Perishables Monitored</h4>
                  <p style={{ margin: '6px 0 16px 0', fontSize: 13, color: '#64748B', maxWidth: 360, lineHeight: 1.5 }}>
                    Your Expiry &amp; Waste list is currently empty. Click <b>+ Add Item</b> to log products for expiry tracking or damaged stock disposal.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (products && products.length > 0 && !wasteSku) {
                        setWasteSku(products[0].sku);
                      }
                      setShowWasteModal(true);
                    }}
                    style={{ background: '#FFFFFF', color: 'var(--af-red)', border: '1.5px solid var(--af-red)', borderRadius: 99, padding: '6px 18px', fontSize: 13, fontWeight: 800, cursor: 'pointer' }}
                  >
                    + Log First Waste Record
                  </button>
                </div>
              ) : (
                wasteItems.map((item, idx) => (
                  <div key={item.id || item.sku || idx} className="waste-row-pill">
                    <div className="inv-prod-info" style={{ width: '42%' }}>
                      <div className="inv-prod-icon" style={{ width: 38, height: 38, fontSize: 18 }}>{item.icon || '📦'}</div>
                      <div className="inv-prod-details">
                        <span className="inv-prod-name" style={{ fontSize: 14 }}>{item.name}</span>
                        <span className="inv-prod-cat">{(item.dept || 'grocery').toUpperCase()}</span>
                      </div>
                    </div>

                    <div className="inv-col-stat">
                      <span className="inv-col-label">Monitored Qty</span>
                      <span className="inv-col-value" style={{ fontSize: 14 }}>{item.stock} {item.unit || 'units'}</span>
                    </div>

                    <div className="inv-col-stat">
                      <span className="inv-col-label">Batch Audit / Note</span>
                      <span style={{ fontSize: 12, fontWeight: 800, color: '#64748B' }}>
                        {item.batchNumber || 'Check Daily Shelf Life'}
                      </span>
                    </div>

                    <div>
                      <button
                        type="button"
                        className="waste-remove-btn"
                        onClick={(e) => handleRemoveWaste(e, item)}
                        title="Dispose item from monitor and deduct from inventory stock"
                      >
                        <Trash2 size={14} />
                        Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>

      {/* ===================== STOCK ADJUSTMENT MODAL ===================== */}
      <Modal
        isOpen={Boolean(selectedProd)}
        onClose={() => setSelectedProd(null)}
        title={`Adjust Inventory Stock: ${selectedProd?.name}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelectedProd(null)}>Cancel</Button>
            <Button variant="primary" style={{ background: 'var(--af-red)', color: '#FFFFFF', fontWeight: 800, padding: '10px 24px', borderRadius: 99 }} onClick={handleAdjust}>
              Save Stock Adjustment
            </Button>
          </>
        }
      >
        <div className="vstack gap-14" style={{ padding: '6px 0' }}>
          <div className="hstack flex-between" style={{ background: '#F8FAFC', padding: '14px 18px', borderRadius: 16, border: '1px solid #E2E8F0' }}>
            <div>
              <span style={{ fontSize: 13, color: '#64748B', fontWeight: 700, display: 'block' }}>Current Recorded Store Stock:</span>
              <span style={{ fontWeight: 900, fontSize: 22, color: '#0F172A' }}>{selectedProd?.stock} units</span>
            </div>
            <div style={{ fontSize: 32 }}>{selectedProd?.icon}</div>
          </div>

          <div className="field">
            <label className="field-label" style={{ fontWeight: 800, fontSize: 13 }}>
              Quantity Delta (e.g. +20 for delivery arrival, -5 for breakages)
            </label>
            <input
              type="number"
              className="input mono"
              value={adjDelta}
              onChange={(e) => setAdjDelta(e.target.value)}
              style={{ fontSize: 18, fontWeight: 800, height: 48, borderRadius: 12 }}
            />
          </div>

          <div className="field">
            <label className="field-label" style={{ fontWeight: 800, fontSize: 13 }}>Audit Adjustment Reason</label>
            <input
              type="text"
              className="input"
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              placeholder="e.g. Broken package, warehouse count discrepancy, transfer"
              style={{ height: 44, borderRadius: 12 }}
            />
          </div>
        </div>
      </Modal>

      {/* ===================== AUTHORIZED SUPPLIERS DIRECTORY MODAL ===================== */}
      <Modal
        isOpen={showSuppliersModal}
        onClose={() => setShowSuppliersModal(false)}
        title="Authorized So-Sweet Vendor Directory"
        wide
        footer={<Button variant="primary" style={{ background: '#0F172A', color: '#FFFFFF', fontWeight: 800, padding: '10px 24px', borderRadius: 99 }} onClick={() => setShowSuppliersModal(false)}>Close Vendor Log</Button>}
      >
        <div className="vstack gap-16" style={{ padding: '6px 0' }}>
          {/* ADD NEW VENDOR FORM BOX */}
          <form onSubmit={handleAddVendor} style={{ background: '#F8FAFC', padding: 18, borderRadius: 16, border: '1.5px solid #E2E8F0', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 14, fontWeight: 900, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={18} style={{ color: 'var(--af-red)' }} />
              <span>Register Authorized Supplier / Wholesale Vendor</span>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div style={{ flex: '2 1 180px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 12, fontWeight: 800, color: '#475569' }}>Vendor Company Name</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g., Metro Pakistan Wholesale, Nestlé Distributor"
                  value={vendorName}
                  onChange={(e) => setVendorName(e.target.value)}
                  style={{ height: 40, borderRadius: 10, fontWeight: 700 }}
                />
              </div>
              <div style={{ flex: '1 1 130px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 12, fontWeight: 800, color: '#475569' }}>Primary Category</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g., Dairy & Beverages"
                  value={vendorCat}
                  onChange={(e) => setVendorCat(e.target.value)}
                  style={{ height: 40, borderRadius: 10, fontWeight: 700 }}
                />
              </div>
              <div style={{ flex: '1 1 110px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 12, fontWeight: 800, color: '#475569' }}>Payment Terms</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g., Net 30, COD"
                  value={vendorTerms}
                  onChange={(e) => setVendorTerms(e.target.value)}
                  style={{ height: 40, borderRadius: 10, fontWeight: 700 }}
                />
              </div>
              <div style={{ flex: '1 1 90px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 12, fontWeight: 800, color: '#475569' }}>Lead (Days)</label>
                <input
                  type="number"
                  className="input"
                  value={vendorLead}
                  onChange={(e) => setVendorLead(e.target.value)}
                  style={{ height: 40, borderRadius: 10, fontWeight: 700 }}
                />
              </div>
              <div style={{ flex: '0 0 auto' }}>
                <Button type="submit" variant="primary" style={{ background: 'var(--af-red)', color: '#FFFFFF', fontWeight: 800, height: 40, padding: '0 20px', borderRadius: 10 }}>
                  Add Vendor
                </Button>
              </div>
            </div>
          </form>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
            {suppliers.map((s) => (
              <div key={s.id} className="card card-pad" style={{ background: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: 18, padding: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 900, fontSize: 17, color: 'var(--af-red)' }}>{s.name}</span>
                  <span style={{ fontSize: 11, fontWeight: 800, background: '#F1F5F9', color: '#475569', padding: '4px 8px', borderRadius: 6 }}>ID: {s.id}</span>
                </div>
                <div style={{ fontSize: 13, color: '#475569', fontWeight: 700, marginTop: 6 }}>Category: <b>{s.category}</b></div>
                <div style={{ height: 1, background: '#E2E8F0', margin: '12px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
                  <span style={{ color: '#64748B' }}>Payment Terms: <b style={{ color: '#0F172A' }}>{s.terms}</b></span>
                  <span style={{ color: '#64748B' }}>Lead Time: <b style={{ color: '#10B981' }}>{s.leadDays} days</b></span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      {/* ===================== ADD EXPIRY / WASTE ITEM MODAL ===================== */}
      <Modal
        isOpen={showWasteModal}
        onClose={() => setShowWasteModal(false)}
        title="Add Expiry or Waste Record"
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowWasteModal(false)}>Cancel</Button>
            <Button variant="primary" style={{ background: 'var(--af-red)', color: '#FFFFFF', fontWeight: 800, padding: '10px 24px', borderRadius: 99 }} onClick={handleAddWasteRecord}>
              Add to Monitor
            </Button>
          </>
        }
      >
        <div className="vstack gap-14" style={{ padding: '6px 0', width: 440, maxWidth: '100%' }}>
          <div className="hstack gap-12" style={{ background: '#FEF2F2', padding: '12px 16px', borderRadius: 14, border: '1px solid #FECACA' }}>
            <AlertTriangle size={24} style={{ color: 'var(--af-red)', flexShrink: 0 }} />
            <div style={{ fontSize: 13, color: '#991B1B', fontWeight: 600, lineHeight: 1.4 }}>
              Items added here are tracked under your perishable audit list. Clicking <b>Remove</b> in the list will dispose of the record and deduct the quantity from active stock.
            </div>
          </div>

          <div className="vstack gap-6">
            <label style={{ fontSize: 13, fontWeight: 800, color: '#1E293B' }}>Select Inventory Product</label>
            <select
              className="input"
              value={wasteSku}
              onChange={(e) => setWasteSku(e.target.value)}
              style={{ height: 44, borderRadius: 12, fontWeight: 700, background: '#F8FAFC' }}
            >
              <option value="" disabled>-- Choose Product --</option>
              {(products || []).map((p) => (
                <option key={p.sku} value={p.sku}>
                  {p.name} ({p.stock} in stock)
                </option>
              ))}
            </select>
          </div>

          <div className="hstack gap-14 waste-modal-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="vstack gap-6">
              <label style={{ fontSize: 13, fontWeight: 800, color: '#1E293B' }}>Quantity (Units)</label>
              <input
                type="number"
                min="1"
                className="input"
                value={wasteQty}
                onChange={(e) => setWasteQty(e.target.value)}
                style={{ height: 44, borderRadius: 12, fontWeight: 700 }}
              />
            </div>
            <div className="vstack gap-6">
              <label style={{ fontSize: 13, fontWeight: 800, color: '#1E293B' }}>Batch Audit Note</label>
              <input
                type="text"
                className="input"
                placeholder="e.g., Batch #EX-2026-10"
                value={wasteBatch}
                onChange={(e) => setWasteBatch(e.target.value)}
                style={{ height: 44, borderRadius: 12, fontWeight: 700 }}
              />
            </div>
          </div>

          <div className="vstack gap-6">
            <label style={{ fontSize: 13, fontWeight: 800, color: '#1E293B' }}>Reason / Disposal Condition</label>
            <select
              className="input"
              value={wasteReason}
              onChange={(e) => setWasteReason(e.target.value)}
              style={{ height: 44, borderRadius: 12, fontWeight: 700, background: '#F8FAFC' }}
            >
              <option value="Expired / Damaged Item">Expired / Damaged Item</option>
              <option value="Near Shelf Life Limit">Near Shelf Life Limit (Monitor)</option>
              <option value="Damaged in Packaging / Transit">Damaged in Packaging / Transit</option>
              <option value="Store Manager Write-Off">Store Manager Write-Off</option>
            </select>
          </div>
        </div>
      </Modal>

    </div>
  );
}

