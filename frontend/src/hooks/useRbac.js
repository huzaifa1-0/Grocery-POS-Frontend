import { create } from 'zustand';
import { useSessionStore } from '../store/useSessionStore';
import { EMPLOYEES, ROLE_PERMS } from '../data/employees';
import { logAudit } from '../utils/auditLogger';
import { apiVerifyPin } from '../services/api';

export const useRbacStore = create((set) => ({
  isOpen: false,
  actionName: '',
  onSuccess: null,
  onError: null,
  openModal: (actionName, onSuccess, onError) => set({ isOpen: true, actionName, onSuccess, onError }),
  closeModal: () => set({ isOpen: false, actionName: '', onSuccess: null, onError: null }),
}));

export function useRbac() {
  const { employee } = useSessionStore();
  const { openModal } = useRbacStore();

  const requireApproval = (actionName, onSuccess, onError) => {
    // Check if logged-in employee already has manager/supervisor override powers without PIN
    const role = employee?.role || 'Cashier';
    const perms = ROLE_PERMS[role] || {};

    if (!perms.voidNeedsApproval) {
      logAudit('RBAC_AUTO_APPROVE', `Action [${actionName}] executed by authorized manager ${employee?.name}`, employee?.name);
      if (onSuccess) onSuccess(employee?.name || 'Manager', employee?.pin || null);
      return;
    }

    // Trigger PIN authorization modal
    openModal(actionName, onSuccess, onError);
  };

  const hasPerm = (permKey) => {
    const role = employee?.role || 'Cashier';
    return Boolean(ROLE_PERMS[role]?.[permKey]);
  };

  return {
    employee,
    requireApproval,
    hasPerm,
  };
}

export async function verifyManagerPin(pinInput) {
  try {
    const res = await apiVerifyPin(pinInput);
    if (res && res.authorized && res.manager) {
      return res.manager;
    }
    return null;
  } catch (err) {
    console.warn('Backend PIN verification rejected:', err.message);
    // Only use offline fallback if there was a network unreachable failure
    if (!err || (err && !err.status && err.message?.toLowerCase().includes('fetch'))) {
      const match = EMPLOYEES.find((item) => item.pin === pinInput);
      if (!match) return null;
      const perms = ROLE_PERMS[match.role];
      if (!perms || perms.voidNeedsApproval) return null;
      return match;
    }
    return null;
  }
}
