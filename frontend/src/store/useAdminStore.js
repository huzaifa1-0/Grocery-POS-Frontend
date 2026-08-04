import { create } from 'zustand';
import { INITIAL_PROMOTIONS } from '../data/promotions';
import { EMPLOYEES } from '../data/employees';
import { logAudit } from '../utils/auditLogger';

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

  togglePromotion: (id) => {
    const next = get().promotions.map((p) => (p.id === id ? { ...p, active: !p.active } : p));
    set({ promotions: next });
    const p = next.find((item) => item.id === id);
    logAudit('PROMO_TOGGLE', `Promotion ${p ? p.name : id} set to ${p && p.active ? 'ACTIVE' : 'DISABLED'}`);
  },

  addPromotion: (newPromo) => {
    const next = [newPromo, ...get().promotions];
    set({ promotions: next });
    logAudit('PROMO_CREATE', `Created brand campaign promotion: ${newPromo.name} (${newPromo.type.toUpperCase()} ${newPromo.value})`);
  },

  updateUserStatus: (id, active) => {
    const next = get().rbacUsers.map((u) => (u.id === id ? { ...u, active } : u));
    set({ rbacUsers: next });
    logAudit('RBAC_UPDATE', `Updated user account status for ID ${id} to ${active ? 'Active' : 'Suspended'}`);
  },

  updateFbrSettings: (newSettings) => {
    set({ fbrSettings: { ...get().fbrSettings, ...newSettings } });
    logAudit('FBR_CONFIG_UPDATE', 'Updated Tier-1 retailer fiscal server parameters');
  },
}));
