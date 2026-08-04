import { create } from 'zustand';
import { logAudit } from '../utils/auditLogger';

export const useDrawerStore = create((set, get) => ({
  opened: true,
  openingFloat: 5000,
  expectedCash: 5000,
  declaredCash: 0,
  totalPayouts: 0,
  payouts: [],
  drops: [],
  denominations: {
    5000: 0,
    1000: 4,
    500: 1,
    100: 5,
    50: 0,
    20: 0,
    10: 0,
    coins: 0,
  },

  addCashSale: (amount) => {
    set({ expectedCash: get().expectedCash + Number(amount) });
  },

  recordPayout: (reason, amount, authorizedBy) => {
    const val = Number(amount);
    if (isNaN(val) || val <= 0) return false;

    const entry = { id: 'PAY-' + Date.now().toString(36), reason, amount: val, ts: Date.now(), authorizedBy };
    set({
      totalPayouts: get().totalPayouts + val,
      expectedCash: get().expectedCash - val,
      payouts: [entry, ...get().payouts],
    });
    logAudit('PETTY_CASH_PAYOUT', `Payout Rs ${val.toLocaleString()} for ${reason} (Authorized by: ${authorizedBy})`, authorizedBy);
    return true;
  },

  recordCashDrop: (amount, authorizedBy) => {
    const val = Number(amount);
    if (isNaN(val) || val <= 0) return false;

    const drop = { id: 'DRP-' + Date.now().toString(36), amount: val, ts: Date.now(), authorizedBy };
    set({
      expectedCash: get().expectedCash - val,
      drops: [drop, ...get().drops],
    });
    logAudit('CASH_DROP', `Safe drop Rs ${val.toLocaleString()} transferred to vault`, authorizedBy);
    return true;
  },

  updateDenominations: (denoms) => {
    let total = 0;
    Object.entries(denoms).forEach(([val, count]) => {
      const mult = val === 'coins' ? 1 : Number(val);
      total += mult * (Number(count) || 0);
    });
    set({ denominations: denoms, declaredCash: total });
  },

  closeDrawer: () => {
    const { expectedCash, declaredCash } = get();
    const diff = declaredCash - expectedCash;
    logAudit('Z_REPORT_CLOSE', `Closed shift register. Expected: Rs ${expectedCash}, Declared: Rs ${declaredCash} (Diff: Rs ${diff})`);
    set({ opened: false });
  },
}));
