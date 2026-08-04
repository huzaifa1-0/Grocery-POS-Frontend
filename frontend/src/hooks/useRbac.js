import { create } from 'zustand';
import { useSessionStore } from '../store/useSessionStore';
import { EMPLOYEES, ROLE_PERMS } from '../data/employees';
import { logAudit } from '../utils/auditLogger';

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
      if (onSuccess) onSuccess(employee?.name || 'Manager');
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

export function verifyManagerPin(pinInput) {
  const match = EMPLOYEES.find((item) => item.pin === pinInput);
  if (!match) return null;
  const perms = ROLE_PERMS[match.role];
  if (!perms || perms.voidNeedsApproval) return null; // Must be a role without void restrictions (Manager/Owner/Admin)
  return match;
}
