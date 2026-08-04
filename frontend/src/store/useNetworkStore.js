import { create } from 'zustand';
import { logAudit } from '../utils/auditLogger';

export const useNetworkStore = create((set, get) => ({
  online: true,
  fbrQueue: [], // Offline invoices waiting for synchronization
  transactions: [
    {
      inv: 'AF-INV-88210',
      ts: Date.now() - 7200000,
      cashier: 'Ayesha Raza',
      branch: 'Valencia',
      tenders: ['Cash'],
      total: 3850,
      tax: 587.29,
      fbrStatus: 'SYNCED',
      fbrInvoiceNumber: 'FBR-PK-981723-01'
    },
    {
      inv: 'AF-INV-88211',
      ts: Date.now() - 3600000,
      cashier: 'Bilal Ahmed',
      branch: 'Valencia',
      tenders: ['Debit/Credit Card (EMV)'],
      total: 12900,
      tax: 1967.8,
      fbrStatus: 'SYNCED',
      fbrInvoiceNumber: 'FBR-PK-981723-02'
    }
  ],

  toggleOnline: () => {
    const next = !get().online;
    set({ online: next });
    logAudit('NETWORK_TOGGLE', `Network mode switched to ${next ? 'ONLINE' : 'OFFLINE (FBR Local Queue Mode)'}`);
    if (next) {
      get().syncQueue();
    }
  },

  enqueueFbrInvoice: (invoiceData) => {
    const isOnline = get().online;
    const fbrInv = 'FBR-' + Math.random().toString(10).slice(2, 12);

    if (isOnline) {
      const completed = { ...invoiceData, fbrStatus: 'SYNCED', fbrInvoiceNumber: fbrInv };
      set({ transactions: [completed, ...get().transactions] });
      logAudit('FBR_SYNC', `Invoice ${completed.inv} transmitted successfully to FBR IRIS`);
      return completed;
    } else {
      const queued = { ...invoiceData, fbrStatus: 'OFFLINE_QUEUED', fbrInvoiceNumber: 'PENDING-OFFLINE' };
      set({
        fbrQueue: [queued, ...get().fbrQueue],
        transactions: [queued, ...get().transactions],
      });
      logAudit('FBR_OFFLINE_QUEUE', `Invoice ${queued.inv} buffered in offline FBR storage vault`);
      return queued;
    }
  },

  syncQueue: () => {
    const { fbrQueue, transactions } = get();
    if (fbrQueue.length === 0) return;

    logAudit('FBR_BATCH_SYNC', `Synchronizing ${fbrQueue.length} offline invoices with FBR IRIS platform...`);

    const syncedIds = fbrQueue.map((q) => q.inv);
    const nextTransactions = transactions.map((t) => {
      if (syncedIds.includes(t.inv)) {
        return {
          ...t,
          fbrStatus: 'SYNCED',
          fbrInvoiceNumber: 'FBR-' + Math.random().toString(10).slice(2, 12),
        };
      }
      return t;
    });

    set({ fbrQueue: [], transactions: nextTransactions });
  },
}));
