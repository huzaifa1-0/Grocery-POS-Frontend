import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { logAudit } from '../utils/auditLogger';
import { apiGetHeldOrders, apiHoldOrder, apiRecallOrder, apiDeleteHeldOrder } from '../services/api';

export const useCartStore = create(
  persist(
    (set, get) => ({
      lines: [],
      customer: null,
      discount: null, // { type: 'pct'|'fixed', val: 10 }
      coupon: null,   // 'EID-MUBARAK'
      fulfillment: 'pickup', // 'delivery' | 'pickup' | 'collect'
      paymentOnDelivery: false, // true = COD (only relevant when fulfillment === 'delivery')
      heldOrders: [],
      activeDept: 'all',
      search: '',

      setActiveDept: (dept) => set({ activeDept: dept }),
      setSearch: (search) => set({ search }),
      setFulfillment: (mode) => set({ fulfillment: mode }),
      setPaymentOnDelivery: (val) => set({ paymentOnDelivery: val }),

      addLine: (product, qty = 1, variant = null, serial = null) => {
        const currentLines = [...get().lines];
        // Check if matching line exists (same sku and variant and no serial)
        const index = currentLines.findIndex(
          (l) => l.sku === product.sku && l.variant === variant && !serial && !l.serial
        );

        if (index >= 0 && product.kind !== 'weighed') {
          currentLines[index].qty += qty;
        } else {
          currentLines.push({
            ...product,
            qty: Number(qty),
            variant,
            serial,
            discount: 0,
          });
        }
        set({ lines: currentLines });
      },

      removeLine: (index) => {
        const next = [...get().lines];
        next.splice(index, 1);
        set({ lines: next });
      },

      updateQty: (index, delta) => {
        const next = [...get().lines];
        const item = next[index];
        if (!item) return;
        const newQty = item.qty + delta;
        if (newQty <= 0) {
          next.splice(index, 1);
        } else {
          item.qty = newQty;
        }
        set({ lines: next });
      },

      attachCustomer: (customer) => set({ customer }),
      removeCustomer: () => set({ customer: null }),

      applyDiscount: (discount) => set({ discount }),
      applyCoupon: (coupon) => set({ coupon }),

      fetchHeldOrders: async (branchId = 'BR-VAL') => {
        try {
          const orders = await apiGetHeldOrders(branchId);
          if (Array.isArray(orders)) {
            const mapped = orders.map((item) => ({
              id: item.id,
              ts: item.createdAt || item.ts || Date.now(),
              note: item.note || 'Parked Order',
              lines: item.lines || [],
              customer: item.customer || null,
              discount: item.discount || null,
              coupon: item.coupon || null,
            }));
            set({ heldOrders: mapped });
          }
        } catch (err) {
          console.warn('Using cached offline held orders:', err.message);
        }
      },

      holdCart: (note = 'Parked Order', branchId = 'BR-VAL', register = 1) => {
        const { lines, customer, discount, coupon, heldOrders } = get();
        if (lines.length === 0) return false;
        
        const tempId = 'HLD-' + Math.random().toString(36).slice(2, 7).toUpperCase();
        const holdItem = {
          id: tempId,
          ts: Date.now(),
          note,
          lines,
          customer,
          discount,
          coupon,
        };
        logAudit('HOLD_ORDER', `Parked transaction with ${lines.length} items (${note})`);
        
        // Optimistic UI state update
        set({
          heldOrders: [...heldOrders, holdItem],
          lines: [],
          customer: null,
          discount: null,
          coupon: null,
        });

        // Sync with backend SQLite database
        apiHoldOrder({
          branchId,
          register,
          lines,
          customer,
          discount,
          coupon,
          note,
        }).then((saved) => {
          if (saved && saved.id) {
            set({
              heldOrders: get().heldOrders.map((o) => (o.id === tempId ? { ...o, id: saved.id } : o)),
            });
          }
        }).catch((err) => console.warn('Could not sync parked cart to server immediately:', err.message));

        return true;
      },

      recallCart: (id) => {
        const { heldOrders } = get();
        const index = heldOrders.findIndex((h) => h.id === id);
        if (index < 0) return false;
        const target = heldOrders[index];
        const rest = [...heldOrders];
        rest.splice(index, 1);
        logAudit('RECALL_ORDER', `Recalled transaction ${id}`);
        set({
          lines: target.lines,
          customer: target.customer,
          discount: target.discount,
          coupon: target.coupon,
          heldOrders: rest,
        });

        // Notify backend to remove from held queue
        apiRecallOrder(id).catch((err) => console.warn('Could not remove recalled order from server queue:', err.message));

        return true;
      },

      deleteHeldOrder: (id) => {
        const { heldOrders } = get();
        const next = heldOrders.filter((h) => h.id !== id);
        logAudit('DELETE_HELD_ORDER', `Deleted parked transaction ${id}`);
        set({ heldOrders: next });
        apiDeleteHeldOrder(id).catch((err) => console.warn('Could not delete held order on server:', err.message));
        return true;
      },

      clearCart: () => set({ lines: [], customer: null, discount: null, coupon: null, fulfillment: 'pickup', paymentOnDelivery: false }),
    }),
    {
      name: 'af-pos-cart-storage',
      partialize: (state) => ({
        lines: state.lines,
        customer: state.customer,
        discount: state.discount,
        coupon: state.coupon,
        fulfillment: state.fulfillment,
        paymentOnDelivery: state.paymentOnDelivery,
        heldOrders: state.heldOrders,
      }),
    }
  )
);


