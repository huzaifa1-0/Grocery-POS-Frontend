import { create } from 'zustand';
import { DEPARTMENTS, INITIAL_PRODUCTS } from '../data/products';
import { INITIAL_CUSTOMERS } from '../data/customers';
import { INITIAL_ORDERS } from '../data/orders';
import { INITIAL_SUPPLIERS, INITIAL_PURCHASE_ORDERS } from '../data/suppliers';
import { logAudit } from '../utils/auditLogger';

export const useCatalogStore = create((set, get) => ({
  departments: DEPARTMENTS,
  products: INITIAL_PRODUCTS,
  customers: INITIAL_CUSTOMERS,
  orders: INITIAL_ORDERS,
  suppliers: INITIAL_SUPPLIERS,
  purchaseOrders: INITIAL_PURCHASE_ORDERS,

  adjustStock: (sku, delta, reason = 'Sale') => {
    const next = get().products.map((p) => {
      if (p.sku === sku) {
        return { ...p, stock: Math.max(0, p.stock + delta) };
      }
      return p;
    });
    set({ products: next });
    logAudit('STOCK_ADJUST', `Adjusted stock for SKU ${sku} by ${delta} (${reason})`);
  },

  addCustomer: (customerData) => {
    const newCust = {
      id: 'C-' + Math.floor(1000 + Math.random() * 9000),
      loyalty: 100, // Welcome bonus
      giftCards: [],
      tier: 'Silver',
      history: [],
      ...customerData,
    };
    set({ customers: [newCust, ...get().customers] });
    logAudit('NEW_CUSTOMER', `Created CRM record for ${newCust.name} (${newCust.phone})`);
    return newCust;
  },

  updateCustomerLoyalty: (id, deltaPoints) => {
    const next = get().customers.map((c) => {
      if (c.id === id) {
        return { ...c, loyalty: Math.max(0, c.loyalty + deltaPoints) };
      }
      return c;
    });
    set({ customers: next });
  },

  updateOrderStatus: (orderId, newStatus) => {
    const next = get().orders.map((o) => {
      if (o.id === orderId) {
        return { ...o, status: newStatus };
      }
      return o;
    });
    set({ orders: next });
    logAudit('ORDER_STATUS', `Updated order ${orderId} status to ${newStatus.toUpperCase()}`);
  },

  receivePurchaseOrder: (poId) => {
    const pos = get().purchaseOrders;
    const po = pos.find((item) => item.id === poId);
    if (!po) return;

    // Increment stock for items
    let products = [...get().products];
    po.items.forEach((item) => {
      const idx = products.findIndex((p) => p.sku === item.sku || p.name === item.name);
      if (idx >= 0) {
        products[idx] = { ...products[idx], stock: products[idx].stock + item.qty };
      }
    });

    const nextPos = pos.map((item) => (item.id === poId ? { ...item, status: 'Received' } : item));
    set({ products, purchaseOrders: nextPos });
    logAudit('PO_RECEIVED', `Received stock shipment for PO #${poId}`);
  },
}));
