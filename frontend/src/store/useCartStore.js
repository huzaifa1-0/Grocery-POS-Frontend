import { create } from 'zustand';
import { logAudit } from '../utils/auditLogger';

export const useCartStore = create((set, get) => ({
  lines: [],
  customer: null,
  discount: null, // { type: 'pct'|'fixed', val: 10 }
  coupon: null,   // 'EID-MUBARAK'
  heldOrders: [],
  activeDept: 'all',
  search: '',

  setActiveDept: (dept) => set({ activeDept: dept }),
  setSearch: (search) => set({ search }),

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

  holdCart: (note = 'Parked Order') => {
    const { lines, customer, discount, coupon, heldOrders } = get();
    if (lines.length === 0) return false;
    const holdItem = {
      id: 'HLD-' + Math.random().toString(36).slice(2, 7).toUpperCase(),
      ts: Date.now(),
      note,
      lines,
      customer,
      discount,
      coupon,
    };
    logAudit('HOLD_ORDER', `Parked transaction with ${lines.length} items (${note})`);
    set({
      heldOrders: [...heldOrders, holdItem],
      lines: [],
      customer: null,
      discount: null,
      coupon: null,
    });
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
    return true;
  },

  clearCart: () => set({ lines: [], customer: null, discount: null, coupon: null }),
}));
