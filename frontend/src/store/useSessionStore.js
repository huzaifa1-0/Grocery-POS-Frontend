import { create } from 'zustand';
import { BRANCHES } from '../data/branches';
import { EMPLOYEES } from '../data/employees';
import { logAudit } from '../utils/auditLogger';

export const useSessionStore = create((set, get) => ({
  branch: null,
  register: 1,
  employee: null,
  loginStep: 'branch', // 'branch' | 'employee' | 'pin' | 'loggedIn'
  pendingEmployee: null,
  pinEntry: '',

  selectBranch: (branchId) => {
    const b = BRANCHES.find((item) => item.id === branchId);
    if (!b) return;
    set({ branch: b, loginStep: 'employee', pendingEmployee: null, pinEntry: '' });
  },

  selectEmployee: (empId) => {
    const emp = EMPLOYEES.find((item) => item.id === empId);
    if (!emp) return;
    set({ pendingEmployee: emp, loginStep: 'pin', pinEntry: '' });
  },

  appendPin: (digit, onSuccess, onError) => {
    const current = get().pinEntry;
    if (current.length >= 4) return;
    const nextPin = current + digit;
    set({ pinEntry: nextPin });
    if (nextPin.length === 4) {
      const emp = get().pendingEmployee;
      if (emp && nextPin === emp.pin) {
        logAudit('LOGIN_SUCCESS', `Cashier ${emp.name} logged into ${get().branch.name}`, emp.name);
        set({ employee: emp, loginStep: 'loggedIn', pinEntry: '', pendingEmployee: null });
        if (onSuccess) onSuccess();
      } else {
        logAudit('LOGIN_FAIL', `Invalid PIN entry for ${emp ? emp.name : 'unknown'}`, 'Security');
        set({ pinEntry: '' });
        if (onError) onError('Invalid PIN code. Please try again.');
      }
    }
  },

  clearPin: () => set({ pinEntry: '' }),

  backStep: () => {
    const step = get().loginStep;
    if (step === 'pin') set({ loginStep: 'employee', pendingEmployee: null, pinEntry: '' });
    else if (step === 'employee') set({ loginStep: 'branch', branch: null });
  },

  logout: () => {
    const emp = get().employee;
    logAudit('LOGOUT', `User ${emp ? emp.name : ''} signed out`, emp ? emp.name : 'System');
    set({ employee: null, loginStep: 'branch', branch: null, pinEntry: '', pendingEmployee: null });
  },
}));
