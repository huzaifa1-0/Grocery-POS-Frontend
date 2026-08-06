import { create } from 'zustand';
import { logAudit } from '../utils/auditLogger';
import {
  apiGetDrawerSession,
  apiGetDrawerShifts,
  apiOpenDrawer,
  apiReopenDrawer,
  apiRecordPayout,
  apiRecordDrop,
  apiCloseDrawer,
  apiUpdateDenominations,
} from '../services/api';

export const useDrawerStore = create((set, get) => ({
  sessionId: null,
  shifts: [],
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

  fetchDrawerSession: async (branchId = 'BR-VAL', register = 1, sessionId = null) => {
    try {
      const session = await apiGetDrawerSession(branchId, register, sessionId);
      if (session && session.id) {
        const payouts = Array.isArray(session.payouts)
          ? session.payouts.map(p => ({
              id: p.id,
              reason: p.reason,
              amount: Number(p.amount || 0),
              ts: new Date(p.timestamp || p.ts || Date.now()).getTime(),
              authorizedBy: p.authorizedBy || 'Manager'
            }))
          : get().payouts;
        const drops = Array.isArray(session.drops)
          ? session.drops.map(d => ({
              id: d.id,
              amount: Number(d.amount || 0),
              ts: new Date(d.timestamp || d.ts || Date.now()).getTime(),
              authorizedBy: d.authorizedBy || 'Manager'
            }))
          : get().drops;
        const totalPayouts = payouts.reduce((sum, p) => sum + p.amount, 0);

        set({
          sessionId: session.id,
          opened: session.opened !== undefined ? session.opened : true,
          openingFloat: Number(session.openingFloat || 5000),
          expectedCash: Number(session.expectedCash || 5000),
          declaredCash: Number(session.declaredCash || 0),
          denominations: session.denominations || get().denominations,
          payouts,
          drops,
          totalPayouts,
        });
        console.log(`Synced live POS register cash drawer session (${session.id}) with historical transactions from SQLite backend.`);
      } else if (!sessionId && navigator.onLine) {
        await get().openShift(branchId, register, get().openingFloat);
      }
    } catch (err) {
      console.warn('Unable to sync live drawer session from backend:', err.message);
    }
  },

  openShift: async (branchId = 'BR-VAL', register = 1, openingFloat = 5000) => {
    try {
      const session = await apiOpenDrawer(branchId, register, openingFloat);
      if (session && session.id) {
        set({
          sessionId: session.id,
          opened: true,
          openingFloat: Number(session.openingFloat || openingFloat),
          expectedCash: Number(session.expectedCash || openingFloat),
        });
        logAudit('SHIFT_OPEN', `Opened active shift register server session (${session.id})`);
        return session.id;
      }
    } catch (err) {
      console.warn('Failed to open shift register on server:', err.message);
      set({ opened: true });
    }
    return get().sessionId;
  },

  fetchShifts: async (branchId = 'BR-VAL', register = 1) => {
    try {
      const list = await apiGetDrawerShifts(branchId, register);
      if (Array.isArray(list)) {
        set({ shifts: list });
      }
    } catch (err) {
      console.warn('Unable to fetch shifts from backend:', err.message);
    }
  },

  addCashSale: (amount) => {
    set({ expectedCash: get().expectedCash + Number(amount) });
  },

  recordPayout: (reason, amount, authorizedBy, pin = null) => {
    const { sessionId } = get();
    if (!sessionId && navigator.onLine) {
      console.warn('Cannot record payout: No active shift session ID on server.');
      return false;
    }
    const val = Number(amount);
    if (isNaN(val) || val <= 0) return false;

    const entry = { id: 'PAY-' + Date.now().toString(36), reason, amount: val, ts: Date.now(), authorizedBy };
    set({
      totalPayouts: get().totalPayouts + val,
      expectedCash: get().expectedCash - val,
      payouts: [entry, ...get().payouts],
    });
    logAudit('PETTY_CASH_PAYOUT', `Payout Rs ${val.toLocaleString()} for ${reason} (Authorized by: ${authorizedBy})`, authorizedBy);
    
    // Persist payout transaction to SQLite database
    apiRecordPayout(sessionId || 'offline-session', reason, val, authorizedBy, pin).catch((err) =>
      console.warn('Failed to record payout on server:', err.message)
    );

    return true;
  },

  recordCashDrop: (amount, authorizedBy, pin = null) => {
    const { sessionId } = get();
    if (!sessionId && navigator.onLine) {
      console.warn('Cannot record safe cash drop: No active shift session ID on server.');
      return false;
    }
    const val = Number(amount);
    if (isNaN(val) || val <= 0) return false;

    const drop = { id: 'DRP-' + Date.now().toString(36), amount: val, ts: Date.now(), authorizedBy };
    set({
      expectedCash: get().expectedCash - val,
      drops: [drop, ...get().drops],
    });
    logAudit('CASH_DROP', `Safe drop Rs ${val.toLocaleString()} transferred to vault`, authorizedBy);

    // Persist safe drop transaction to SQLite database
    apiRecordDrop(sessionId || 'offline-session', val, authorizedBy, pin).catch((err) =>
      console.warn('Failed to record cash drop on server:', err.message)
    );

    return true;
  },

  updateDenominations: (denoms) => {
    let total = 0;
    Object.entries(denoms).forEach(([val, count]) => {
      const mult = val === 'coins' ? 1 : Number(val);
      total += mult * (Number(count) || 0);
    });
    set({ denominations: denoms, declaredCash: total });

    // Persist denomination updates to server database
    apiUpdateDenominations(denoms, 'BR-VAL', 1).catch((err) =>
      console.warn('Failed to persist register denominations on server:', err.message)
    );
  },

  closeDrawer: () => {
    const { expectedCash, declaredCash, sessionId } = get();
    if (!sessionId && navigator.onLine) {
      console.warn('Cannot close drawer: No active server shift session.');
      return false;
    }
    const diff = declaredCash - expectedCash;
    logAudit('Z_REPORT_CLOSE', `Closed shift register. Expected: Rs ${expectedCash}, Declared: Rs ${declaredCash} (Diff: Rs ${diff})`);
    set({ opened: false });

    // Persist shift Z-Report closure to SQLite backend
    if (sessionId) {
      apiCloseDrawer(sessionId, declaredCash).catch((err) =>
        console.warn('Failed to persist Z-Report closure on server:', err.message)
      );
    }
    return true;
  },

  reopenShift: async (pin = null, authorizedBy = 'Manager') => {
    const { sessionId } = get();
    try {
      if (sessionId) {
        await apiReopenDrawer(sessionId, pin);
      }
      set({ opened: true });
      logAudit('DRAWER_REOPEN', `Reopened closed shift register (Authorized by: ${authorizedBy})`, authorizedBy);
      return true;
    } catch (err) {
      console.warn('Failed to reopen shift on server:', err.message);
      set({ opened: true });
      return false;
    }
  },
}));
