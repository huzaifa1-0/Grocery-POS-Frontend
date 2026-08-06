import { create } from 'zustand';
import { DEPARTMENTS, INITIAL_PRODUCTS } from '../data/products';
import { INITIAL_CUSTOMERS } from '../data/customers';
import { INITIAL_ORDERS } from '../data/orders';
import { INITIAL_SUPPLIERS, INITIAL_PURCHASE_ORDERS } from '../data/suppliers';
import { logAudit } from '../utils/auditLogger';
import {
  apiGetDepartments,
  apiGetProducts,
  apiCreateProduct,
  apiGetCustomers,
  apiCreateCustomer,
  apiGetOrders,
  apiCreateOrder,
  apiUpdateOrderStatus,
  apiGetSuppliers,
  apiCreateSupplier,
  apiGetPurchaseOrders,
  apiCreatePurchaseOrder,
  apiUpdatePOStatus,
  apiAdjustStock,
  apiUpdateCustomerLoyalty,
  apiUpdateCustomer,
  apiGetWasteItems,
  apiCreateWasteItem,
  apiDeleteWasteItem
} from '../services/api';

export const useCatalogStore = create((set, get) => ({
  departments: DEPARTMENTS,
  products: INITIAL_PRODUCTS,
  customers: [],
  orders: [],
  suppliers: [],
  purchaseOrders: [],
  wasteItems: [],
  isSynced: false,

  fetchCatalog: async () => {
    try {
      const [apiDepts, apiProds, apiCusts, apiOrds, apiSupps, apiPOs, apiWaste] = await Promise.all([
        apiGetDepartments().catch(() => null),
        apiGetProducts().catch(() => null),
        apiGetCustomers().catch(() => null),
        apiGetOrders().catch(() => null),
        apiGetSuppliers().catch(() => null),
        apiGetPurchaseOrders().catch(() => null),
        apiGetWasteItems().catch(() => null),
      ]);
      const updates = {};
      const excludedDepts = ['fresh', 'pet', 'apparel', 'home', 'electronics'];
      if (apiDepts && Array.isArray(apiDepts) && apiDepts.length > 0) {
        let filteredDepts = apiDepts.filter(d => !excludedDepts.includes(d.id));
        DEPARTMENTS.forEach(loc => {
          if (!filteredDepts.some(d => d.id === loc.id) && !excludedDepts.includes(loc.id)) {
            filteredDepts.push(loc);
          }
        });
        updates.departments = filteredDepts;
      }
      if (apiProds && Array.isArray(apiProds) && apiProds.length > 0) {
        let filteredProds = apiProds.filter(p => !excludedDepts.includes(p.dept));
        INITIAL_PRODUCTS.forEach(loc => {
          if (!filteredProds.some(p => p.sku === loc.sku) && !excludedDepts.includes(loc.dept)) {
            filteredProds.push(loc);
          }
        });
        updates.products = filteredProds;
      }
      if (apiCusts && Array.isArray(apiCusts)) updates.customers = apiCusts;
      if (apiOrds && Array.isArray(apiOrds)) {
        updates.orders = apiOrds.map((o) => ({
          ...o,
          placedAt: typeof o.placedAt === 'number' ? o.placedAt : new Date(o.placedAt || Date.now()).getTime(),
        }));
      }
      if (apiSupps && Array.isArray(apiSupps)) updates.suppliers = apiSupps;
      if (apiPOs && Array.isArray(apiPOs)) updates.purchaseOrders = apiPOs;
      if (apiWaste && Array.isArray(apiWaste)) updates.wasteItems = apiWaste;

      updates.isSynced = true;
      set(updates);
      console.log('Successfully synced complete catalog, orders, suppliers & CRM from backend database.');
    } catch (err) {
      console.warn('Backend offline or unreachable, utilizing cached static catalog:', err.message);
    }
  },

  fetchOrders: async (branchId = '') => {
    try {
      const apiOrds = await apiGetOrders(branchId);
      if (Array.isArray(apiOrds)) {
        const formatted = apiOrds.map((o) => ({
          ...o,
          placedAt: typeof o.placedAt === 'number' ? o.placedAt : new Date(o.placedAt || Date.now()).getTime(),
        }));
        set({ orders: formatted });
        console.log('Synchronized live omnichannel order queue from server database.');
      }
    } catch (err) {
      console.warn('Failed to fetch live orders from API:', err.message);
    }
  },

  fetchProducts: async () => {
    try {
      const [apiDepts, apiProds] = await Promise.all([
        apiGetDepartments().catch(() => null),
        apiGetProducts().catch(() => null),
      ]);
      const updates = {};
      if (apiDepts && Array.isArray(apiDepts) && apiDepts.length > 0) updates.departments = apiDepts;
      if (apiProds && Array.isArray(apiProds) && apiProds.length > 0) updates.products = apiProds;
      set(updates);
    } catch (err) {
      console.warn('Failed to fetch catalog products from API:', err.message);
    }
  },

  fetchCustomers: async () => {
    try {
      const apiCusts = await apiGetCustomers().catch(() => null);
      if (apiCusts && Array.isArray(apiCusts)) {
        set({ customers: apiCusts });
      }
    } catch (err) {
      console.warn('Failed to fetch customers from API:', err.message);
    }
  },

  fetchSuppliersAndPOs: async () => {
    try {
      const [apiSupps, apiPOs, apiWaste] = await Promise.all([
        apiGetSuppliers().catch(() => null),
        apiGetPurchaseOrders().catch(() => null),
        apiGetWasteItems().catch(() => null),
      ]);
      const updates = {};
      if (apiSupps && Array.isArray(apiSupps)) updates.suppliers = apiSupps;
      if (apiPOs && Array.isArray(apiPOs)) updates.purchaseOrders = apiPOs;
      if (apiWaste && Array.isArray(apiWaste)) updates.wasteItems = apiWaste;
      set(updates);
    } catch (err) {
      console.warn('Failed to fetch suppliers & purchase orders from API:', err.message);
    }
  },

  fetchWasteItems: async () => {
    try {
      const items = await apiGetWasteItems();
      if (Array.isArray(items)) set({ wasteItems: items });
    } catch (err) {
      console.warn('Failed to fetch waste items from API:', err.message);
    }
  },

  addWasteItem: async (itemData) => {
    const tempId = `temp-${Date.now()}`;
    const newItem = { id: tempId, ...itemData };
    set({ wasteItems: [newItem, ...get().wasteItems] });
    logAudit('WASTE_LOG', `Logged item for expiry/waste monitoring: ${itemData.name}`);
    try {
      const created = await apiCreateWasteItem(itemData);
      if (created && created.id) {
        set({
          wasteItems: get().wasteItems.map((w) => (w.id === tempId ? created : w)),
        });
      }
    } catch (err) {
      console.warn('Could not save waste item to API:', err.message);
    }
  },

  removeWasteItem: async (id, sku, name, qty = 1) => {
    set({ wasteItems: get().wasteItems.filter((w) => w.id !== id) });
    logAudit('WASTE_DISPOSAL', `Removed ${name} from Perishable Monitor (disposal / stock adjustment)`);
    if (sku) {
      get().adjustStock(sku, -Number(qty || 1), 'Expired / Damaged Item Disposal');
    }
    if (id && !String(id).startsWith('temp-')) {
      apiDeleteWasteItem(id).catch((err) =>
        console.warn(`Could not delete waste record ${id} from API:`, err.message)
      );
    }
  },

  adjustStock: (sku, delta, reason = 'Sale') => {
    const next = get().products.map((p) => {
      if (p.sku === sku) {
        return { ...p, stock: Math.max(0, p.stock + delta) };
      }
      return p;
    });
    set({ products: next });
    logAudit('STOCK_ADJUST', `Adjusted stock for SKU ${sku} by ${delta} (${reason})`);
    
    // Asynchronously sync manual inventory corrections to SQLite
    if (reason !== 'POS Retail Sale' && reason !== 'Sale') {
      apiAdjustStock(sku, delta, reason).catch((err) =>
        console.warn(`Could not persist stock adjustment for ${sku}:`, err.message)
      );
    }
  },

  addProduct: async (productData) => {
    const tempSku = productData.sku || (productData.barcode ? `SKU-${productData.barcode}` : `SKU-${Date.now()}`);
    let newProd = {
      sku: tempSku,
      barcode: productData.barcode || '',
      name: productData.name || 'Unregistered Product',
      dept: productData.dept || 'nonfood',
      kind: productData.kind || 'std',
      price: Number(productData.price) || 250,
      tax: productData.tax || 'standard',
      stock: Number(productData.stock ?? 100),
      icon: productData.icon || '📦',
      ...productData,
      sku: tempSku,
    };
    set({ products: [newProd, ...get().products] });
    logAudit('NEW_PRODUCT', `Added new product to catalog: ${newProd.name} (${newProd.sku})`);

    try {
      const saved = await apiCreateProduct(newProd);
      if (saved && saved.sku) {
        set({
          products: get().products.map((p) => (p.sku === tempSku ? { ...p, ...saved } : p)),
        });
        return saved;
      }
    } catch (err) {
      console.warn('Could not sync product to backend immediately:', err.message);
    }
    return newProd;
  },

  addCustomer: async (customerData) => {
    const tempId = 'C-' + Math.floor(1000 + Math.random() * 9000);
    let newCust = {
      id: tempId,
      loyalty: 100, // Welcome bonus
      giftCards: [],
      tier: 'Silver',
      history: [],
      ...customerData,
    };
    // Optimistically add to state for instant cashier UX
    set({ customers: [newCust, ...get().customers] });
    logAudit('NEW_CUSTOMER', `Created CRM record for ${newCust.name} (${newCust.phone})`);

    // Persist to backend SQLite database and synchronize real DB ID
    try {
      const saved = await apiCreateCustomer({
        name: customerData.name,
        phone: customerData.phone,
        email: customerData.email,
        tier: 'Silver',
      });
      if (saved && saved.id) {
        newCust = { ...newCust, ...saved, id: saved.id };
        set({
          customers: get().customers.map((c) => (c.id === tempId ? newCust : c)),
        });
      }
    } catch (err) {
      console.warn('Could not sync customer to backend immediately:', err.message);
    }

    return newCust;
  },

  updateCustomer: async (id, updatedData) => {
    const next = get().customers.map((c) => (c.id === id ? { ...c, ...updatedData } : c));
    set({ customers: next });
    logAudit('CUSTOMER_UPDATE', `Updated CRM details for customer ID ${id}`);

    apiUpdateCustomer(id, updatedData).catch((err) =>
      console.warn(`Failed to persist customer update for ID ${id}:`, err.message)
    );
  },

  updateCustomerLoyalty: (id, deltaPoints) => {
    const next = get().customers.map((c) => {
      if (c.id === id) {
        return { ...c, loyalty: Math.max(0, c.loyalty + deltaPoints) };
      }
      return c;
    });
    set({ customers: next });

    // Persist loyalty reward changes to backend database
    apiUpdateCustomerLoyalty(id, deltaPoints).catch((err) =>
      console.warn(`Failed to update loyalty for customer ${id}:`, err.message)
    );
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

    // Persist omnichannel status progression to SQLite
    apiUpdateOrderStatus(orderId, newStatus).catch((err) =>
      console.warn(`Failed to persist status change for order ${orderId}:`, err.message)
    );
  },

  addOrder: (order) => {
    set({ orders: [order, ...get().orders] });
    logAudit('ORDER_CREATED', `New POS order ${order.id} placed via ${order.channel} (${order.paymentMethod})`);

    // Persist new POS order to backend server
    apiCreateOrder(order).catch((err) =>
      console.warn(`Failed to persist new POS order ${order.id} to server:`, err.message)
    );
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

    // Persist received PO shipment status to server
    apiUpdatePOStatus(poId, 'Received').catch((err) =>
      console.warn(`Failed to update PO status for #${poId} on server:`, err.message)
    );
  },

  addSupplier: async (supplierData) => {
    const tempId = 'SUP-' + Math.floor(100 + Math.random() * 900);
    const newSupplier = {
      id: tempId,
      name: supplierData.name || 'New Vendor',
      category: supplierData.category || 'General Grocer',
      terms: supplierData.terms || 'Net 30',
      leadDays: Number(supplierData.leadDays) || 7,
    };
    set({ suppliers: [...get().suppliers, newSupplier] });
    logAudit('SUPPLIER_CREATE', `Registered new wholesale vendor: ${newSupplier.name}`);

    try {
      const res = await apiCreateSupplier(newSupplier);
      if (res && res.id) {
        set({
          suppliers: get().suppliers.map((s) => (s.id === tempId ? { ...s, id: res.id } : s)),
        });
        return res;
      }
    } catch (err) {
      console.warn('Could not save new supplier to server database:', err.message);
    }
    return newSupplier;
  },

  createPurchaseOrder: async (poData) => {
    const tempId = 'PO-' + Math.floor(1000 + Math.random() * 9000);
    const newPO = {
      id: tempId,
      supplier: poData.supplier || 'Primary Wholesale Distributor',
      items: poData.items || [],
      status: 'Ordered',
      eta: poData.eta || '2 Days',
      branch: poData.branch || 'BR-VAL',
    };
    set({ purchaseOrders: [newPO, ...get().purchaseOrders] });
    logAudit('PO_CREATE', `Generated wholesale stock replenishment requisition #${newPO.id} (${newPO.items.length} SKUs)`);

    try {
      const res = await apiCreatePurchaseOrder(newPO);
      if (res && res.id) {
        set({
          purchaseOrders: get().purchaseOrders.map((p) => (p.id === tempId ? { ...p, id: res.id } : p)),
        });
        return res;
      }
    } catch (err) {
      console.warn('Could not transmit PO requisition to server database:', err.message);
    }
    return newPO;
  },
}));
