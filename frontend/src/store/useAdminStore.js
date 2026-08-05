import { create } from 'zustand';
import { INITIAL_PROMOTIONS } from '../data/promotions';
import { EMPLOYEES } from '../data/employees';
import { logAudit } from '../utils/auditLogger';
import {
  apiGetAllPromotions,
  apiCreatePromotion,
  apiTogglePromotion,
  apiGetEmployees,
  apiUpdateEmployeeStatus,
} from '../services/api';

export const useAdminStore = create((set, get) => ({
  promotions: INITIAL_PROMOTIONS,
  rbacUsers: EMPLOYEES.map((e) => ({ ...e, active: true })),
  hardwareStatus: {
    receiptPrinter: 'Online (USB-EP-300)',
    barcodeScanner: 'Online (HID KBW)',
    weighingScale: 'Connected (COM3 - 9600 Baud)',
    cashDrawer: 'Locked (24V RJ11 Pin)',
    fbrFiscalModule: 'Certified Tier-1 IRIS v4.2',
  },
  fbrSettings: {
    tier1Ntn: '4392810-7',
    posId: 'ALF-VAL-POS01',
    serverUrl: 'https://iris.fbr.gov.pk/tier1/invoice',
    environment: 'Production',
    autoSyncIntervalMins: 15,
  },

  fetchAdminData: async () => {
    try {
      const [apiPromos, apiEmps] = await Promise.all([
        apiGetAllPromotions().catch(() => null),
        apiGetEmployees().catch(() => null),
      ]);
      const updates = {};
      if (apiPromos && Array.isArray(apiPromos) && apiPromos.length > 0) updates.promotions = apiPromos;
      if (apiEmps && Array.isArray(apiEmps) && apiEmps.length > 0) updates.rbacUsers = apiEmps;
      
      set(updates);
      console.log('Synchronized Admin store promotions and RBAC staff list from SQLite database.');
    } catch (err) {
      console.warn('Unable to sync Admin store data from server:', err.message);
    }
  },

  togglePromotion: (id) => {
    const next = get().promotions.map((p) => (p.id === id ? { ...p, active: !p.active } : p));
    set({ promotions: next });
    const p = next.find((item) => item.id === id);
    logAudit('PROMO_TOGGLE', `Promotion ${p ? p.name : id} set to ${p && p.active ? 'ACTIVE' : 'DISABLED'}`);

    // Persist campaign toggle to server database
    apiTogglePromotion(id).catch((err) =>
      console.warn(`Failed to toggle promotion ${id} on server:`, err.message)
    );
  },

  addPromotion: (newPromo) => {
    const next = [newPromo, ...get().promotions];
    set({ promotions: next });
    logAudit('PROMO_CREATE', `Created brand campaign promotion: ${newPromo.name} (${newPromo.type.toUpperCase()} ${newPromo.value})`);

    // Persist newly created discount campaign to server database
    apiCreatePromotion(newPromo).catch((err) =>
      console.warn('Failed to save promotion campaign on server:', err.message)
    );
  },

  updateUserStatus: (id, active) => {
    const next = get().rbacUsers.map((u) => (u.id === id ? { ...u, active } : u));
    set({ rbacUsers: next });
    logAudit('RBAC_UPDATE', `Updated user account status for ID ${id} to ${active ? 'Active' : 'Suspended'}`);

    // Persist staff cashier suspension/activation to server database
    apiUpdateEmployeeStatus(id, active).catch((err) =>
      console.warn(`Failed to persist RBAC status change for employee ${id}:`, err.message)
    );
  },

  updateFbrSettings: (newSettings) => {
    set({ fbrSettings: { ...get().fbrSettings, ...newSettings } });
    logAudit('FBR_CONFIG_UPDATE', 'Updated Tier-1 retailer fiscal server parameters');
  },
}));
