import { create } from 'zustand';
import { logAudit } from '../utils/auditLogger';
import { apiCreateInvoice, apiGetInvoices, apiFlushFbrQueue, apiGetInvoice } from '../services/api';
import { useCatalogStore } from './useCatalogStore';

export const useNetworkStore = create((set, get) => ({
  online: true,
  fbrQueue: [], // Offline invoices waiting for synchronization
  transactions: [],

  fetchInvoices: async (branchId = '') => {
    try {
      const serverInvoices = await apiGetInvoices(branchId);
      if (Array.isArray(serverInvoices)) {
        const mapped = serverInvoices.map((inv) => ({
          inv: inv.inv,
          ts: new Date(inv.ts || inv.createdAt).getTime(),
          cashier: inv.cashier || 'Cashier',
          branch: inv.branchId || 'Valencia',
          tenders: inv.tenders ? inv.tenders.map((t) => t.type) : ['Cash'],
          total: inv.total || 0,
          tax: inv.tax || 0,
          fbrStatus: inv.fbrStatus || 'SYNCED',
          fbrInvoiceNumber: inv.fbrInvoiceNumber || 'FBR-PK-SYN',
          customer: inv.customerId ? { id: inv.customerId, name: 'VIP Member' } : null,
          items: inv.items || [],
        }));
        set({ transactions: mapped });
      }
    } catch (err) {
      console.warn('Could not fetch live transaction history from backend, utilizing local state:', err.message);
    }
  },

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
    const fbrInv = 'FBR-PK-' + Math.floor(100000 + Math.random() * 900000);

    const apiPayload = {
      branchId: invoiceData.branchId || (typeof invoiceData.branch === 'string' && invoiceData.branch.startsWith('BR-') ? invoiceData.branch : 'BR-VAL'),
      register: 1,
      cashier: invoiceData.cashier || 'Cashier',
      employeeId: invoiceData.employeeId || undefined,
      customerId: invoiceData.customer ? invoiceData.customer.id : undefined,
      lines: invoiceData.lines || [],
      tenders: (invoiceData.tenders || []).map((t) =>
        typeof t === 'string' ? { type: t, amount: invoiceData.total } : t
      ),
      discountAmount: invoiceData.discountAmount || 0,
      offlineMode: !isOnline,
    };

    if (isOnline) {
      const completed = { ...invoiceData, fbrStatus: 'SYNCED', fbrInvoiceNumber: fbrInv };
      set({ transactions: [completed, ...get().transactions] });
      logAudit('FBR_SYNC', `Invoice ${completed.inv} queued for transmission to FBR IRIS`);

      // Send to backend SQLite database for fiscalization & inventory decrement
      apiCreateInvoice(apiPayload)
        .then((serverRes) => {
          if (serverRes && serverRes.inv) {
            set({
              transactions: get().transactions.map((t) =>
                t.inv === completed.inv
                  ? { ...t, inv: serverRes.inv, fbrInvoiceNumber: serverRes.fbrInvoiceNumber || t.fbrInvoiceNumber }
                  : t
              ),
            });
            console.log(`Invoice successfully recorded in backend database as ${serverRes.inv}`);
            // Trigger post-settlement authoritative product inventory re-sync
            const { fetchProducts } = useCatalogStore.getState();
            if (fetchProducts) fetchProducts();
          }
        })
        .catch((err) => {
          console.warn('Live API invoice creation failed, moving to offline retry queue:', err.message);
          set({
            fbrQueue: [...get().fbrQueue, { ...apiPayload, tempInv: completed.inv }],
          });
        });

      return completed;
    } else {
      const queued = { ...invoiceData, fbrStatus: 'OFFLINE_QUEUED', fbrInvoiceNumber: 'PENDING-OFFLINE' };
      set({
        fbrQueue: [...get().fbrQueue, { ...apiPayload, tempInv: queued.inv }],
        transactions: [queued, ...get().transactions],
      });
      logAudit('FBR_OFFLINE_QUEUE', `Invoice ${queued.inv} buffered in offline FBR storage vault`);
      return queued;
    }
  },

  syncQueue: async () => {
    const { fbrQueue, transactions } = get();
    
    // Also trigger backend server-side FBR queue flush
    apiFlushFbrQueue().catch((err) => console.warn('Could not flush server-side FBR queue:', err.message));

    if (fbrQueue.length === 0) return;

    logAudit('FBR_BATCH_SYNC', `Synchronizing ${fbrQueue.length} offline invoices with FBR IRIS platform...`);

    const remainingQueue = [];
    let updatedTransactions = [...transactions];

    for (const q of fbrQueue) {
      try {
        const res = await apiCreateInvoice({ ...q, offlineMode: false });
        if (res && res.inv) {
          updatedTransactions = updatedTransactions.map((t) =>
            t.inv === q.tempInv || t.inv === q.inv
              ? { ...t, inv: res.inv, fbrStatus: 'SYNCED', fbrInvoiceNumber: res.fbrInvoiceNumber || 'FBR-SYNCED' }
              : t
          );
        }
      } catch (err) {
        console.warn('Failed batch syncing offline item, keeping in queue:', err.message);
        remainingQueue.push(q);
      }
    }

    set({ fbrQueue: remainingQueue, transactions: updatedTransactions });
    if (fbrQueue.length > remainingQueue.length) {
      const { fetchProducts } = useCatalogStore.getState();
      if (fetchProducts) fetchProducts();
    }
  },

  pollOfflineInvoiceStatus: async () => {
    const { transactions, online } = get();
    if (!online || !navigator.onLine) return;

    const offlineInvoices = transactions.filter(t => t.fbrStatus === 'OFFLINE_QUEUED' || t.fbrStatus === 'PENDING');
    if (offlineInvoices.length === 0) return;

    let updated = false;
    let newTransactions = [...transactions];

    for (const inv of offlineInvoices) {
      if (!inv.inv || inv.inv.startsWith('PENDING') || inv.inv.startsWith('AF-INV')) continue;
      try {
        const serverData = await apiGetInvoice(inv.inv);
        if (serverData && (serverData.fbrStatus === 'SYNCED' || serverData.fbrInvoiceNumber)) {
          newTransactions = newTransactions.map(t =>
            t.inv === inv.inv
              ? { ...t, fbrStatus: 'SYNCED', fbrInvoiceNumber: serverData.fbrInvoiceNumber || t.fbrInvoiceNumber }
              : t
          );
          updated = true;
        }
      } catch (err) {
        // Ignore if invoice not yet processed
      }
    }

    if (updated) {
      set({ transactions: newTransactions });
      console.log('Polled and reconciled offline FBR invoice statuses with backend server.');
    }
  },
}));

if (typeof window !== 'undefined') {
  setInterval(() => {
    if (navigator.onLine && useNetworkStore.getState().online) {
      useNetworkStore.getState().pollOfflineInvoiceStatus();
    }
  }, 30000);
}

