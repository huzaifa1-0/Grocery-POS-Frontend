import { create } from 'zustand';
import { INITIAL_PROMOTIONS } from '../data/promotions';
import { EMPLOYEES } from '../data/employees';
import { logAudit } from '../utils/auditLogger';
import { useSessionStore } from './useSessionStore';
import {
  apiGetAllPromotions,
  apiCreatePromotion,
  apiTogglePromotion,
  apiGetEmployees,
  apiUpdateEmployeeStatus,
  apiCreateEmployee,
  apiUpdateEmployeeBranch,
  apiDeleteEmployee,
  apiUpdateEmployeePin,
} from '../services/api';

export const useAdminStore = create((set, get) => ({
  promotions: [],
  rbacUsers: [],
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
      if (apiPromos && Array.isArray(apiPromos)) updates.promotions = apiPromos;
      if (apiEmps && Array.isArray(apiEmps)) updates.rbacUsers = apiEmps;
      
      set(updates);
      console.log('Synchronized Admin store promotions and RBAC staff list from SQLite database.');
    } catch (err) {
      console.warn('Unable to sync Admin store data from server:', err.message);
    }
  },

  fetchPromotions: async () => {
    try {
      const apiPromos = await apiGetAllPromotions().catch(() => null);
      if (apiPromos && Array.isArray(apiPromos)) {
        set({ promotions: apiPromos });
      }
    } catch (err) {
      console.warn('Failed to fetch promotions from server:', err.message);
    }
  },

  fetchStaff: async () => {
    try {
      const apiEmps = await apiGetEmployees().catch(() => null);
      if (apiEmps && Array.isArray(apiEmps)) {
        set({ rbacUsers: apiEmps });
      }
    } catch (err) {
      console.warn('Failed to fetch staff list from server:', err.message);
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

  addUser: async (userData) => {
    try {
      const created = await apiCreateEmployee(userData);
      const next = [created || userData, ...get().rbacUsers];
      set({ rbacUsers: next });
      logAudit('RBAC_REGISTRATION', `Registered new staff member: ${userData.name} (Role: ${userData.role})`);
      try { useSessionStore.getState().fetchSessionData?.(); } catch (e) {}
      return created;
    } catch (err) {
      console.warn('Server failed to register employee, falling back to local state:', err.message);
      const fallback = { ...userData, id: userData.id || ('E' + Math.floor(1000 + Math.random() * 9000)), active: true };
      const next = [fallback, ...get().rbacUsers];
      set({ rbacUsers: next });
      logAudit('RBAC_REGISTRATION', `Registered new staff member locally: ${fallback.name} (Role: ${fallback.role})`);
      return fallback;
    }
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

  reassignUserBranch: (id, newBranchId) => {
    const next = get().rbacUsers.map((u) => (u.id === id ? { ...u, branchId: newBranchId } : u));
    set({ rbacUsers: next });
    const u = next.find((item) => item.id === id);
    logAudit('RBAC_TRANSFER', `Reassigned staff member ${u ? u.name : id} to store branch ${newBranchId}`);

    apiUpdateEmployeeBranch(id, newBranchId)
      .then(() => { try { useSessionStore.getState().fetchSessionData?.(); } catch (e) {} })
      .catch((err) =>
        console.warn(`Failed to persist branch transfer for employee ${id}:`, err.message)
      );
  },

  deleteUser: async (id) => {
    try {
      await apiDeleteEmployee(id);
      const next = get().rbacUsers.filter((u) => u.id !== id);
      set({ rbacUsers: next });
      logAudit('RBAC_DELETION', `Permanently deleted staff member account ID ${id}`);
    } catch (err) {
      console.warn(`Failed to delete employee ${id}:`, err.message);
      // Fallback local update
      const next = get().rbacUsers.filter((u) => u.id !== id);
      set({ rbacUsers: next });
    }
  },

  updateUserPin: async (id, pin) => {
    try {
      await apiUpdateEmployeePin(id, pin);
      const next = get().rbacUsers.map((u) => (u.id === id ? { ...u, pin } : u));
      set({ rbacUsers: next });
      logAudit('RBAC_UPDATE', `Updated PIN code for staff member account ID ${id}`);
    } catch (err) {
      console.warn(`Failed to update employee PIN ${id}:`, err.message);
      // Fallback local update
      const next = get().rbacUsers.map((u) => (u.id === id ? { ...u, pin } : u));
      set({ rbacUsers: next });
    }
  },

  updateFbrSettings: (newSettings) => {
    set({ fbrSettings: { ...get().fbrSettings, ...newSettings } });
    logAudit('FBR_CONFIG_UPDATE', 'Updated Tier-1 retailer fiscal server parameters');
  },

}));
