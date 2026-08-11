import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { BRANCHES } from '../data/branches';
import { EMPLOYEES } from '../data/employees';
import { logAudit } from '../utils/auditLogger';
import { apiGetBranches, apiGetEmployees, apiLogin, setAuthToken, apiCreateBranch } from '../services/api';

export const useSessionStore = create(
  persist(
    (set, get) => ({
      branches: BRANCHES,
      employees: EMPLOYEES,
      branch: null,
      register: 1,
      employee: null,
      loginStep: 'branch', // 'branch' | 'employee' | 'pin' | 'loggedIn'
      pendingEmployee: null,
      pinEntry: '',
      loading: false,

      fetchSessionData: async () => {
        try {
          const [apiBranches, apiEmployees] = await Promise.all([
            apiGetBranches().catch(() => null),
            apiGetEmployees().catch(() => null),
          ]);
          if (apiBranches && Array.isArray(apiBranches)) {
            set({ branches: apiBranches });
          }
          if (apiEmployees && Array.isArray(apiEmployees)) {
            set({ employees: apiEmployees });
          }
        } catch (err) {
          console.warn('Using offline static branches and employees fallback:', err.message);
        }
      },

      addBranch: async (branchData) => {
        try {
          const created = await apiCreateBranch(branchData);
          const next = [...get().branches, created || branchData];
          set({ branches: next });
          logAudit('BRANCH_REGISTRATION', `Registered new store location: ${branchData.name} (${branchData.city})`);
          try { get().fetchSessionData(); } catch (e) {}
          return created || branchData;
        } catch (err) {
          console.warn('Server failed to register branch, falling back to local state:', err.message);
          const fallback = {
            id: branchData.id || ('BR-' + Math.random().toString(36).substring(2, 6).toUpperCase()),
            name: branchData.name,
            city: branchData.city || 'Lahore',
            format: branchData.format || 'Express',
            registers: Number(branchData.registers) || 2,
          };
          const next = [...get().branches, fallback];
          set({ branches: next });
          logAudit('BRANCH_REGISTRATION', `Registered store location locally: ${fallback.name}`);
          return fallback;
        }
      },

      selectBranch: (branchId) => {
        const b = get().branches.find((item) => item.id === branchId);
        if (!b) return;
        set({ branch: b, loginStep: 'employee', pendingEmployee: null, pinEntry: '' });
      },

      selectEmployee: (empId) => {
        const emp = get().employees.find((item) => item.id === empId);
        if (!emp) return;
        set({ pendingEmployee: emp, loginStep: 'pin', pinEntry: '' });
      },

      appendPin: async (digit, onSuccess, onError) => {
        const current = get().pinEntry;
        if (current.length >= 4 || get().loading) return;
        const nextPin = current + digit;
        set({ pinEntry: nextPin });

        if (nextPin.length === 4) {
          const emp = get().pendingEmployee;
          const branch = get().branch;
          if (!emp || !branch) return;

          set({ loading: true });

          try {
            // Try live online authentication against backend SQLite database & JWT creation
            const targetBranchId = branch.id === 'ADMIN-PORTAL' ? (emp.branchId || 'BR-VAL') : branch.id;
            const data = await apiLogin(targetBranchId, emp.id, nextPin);
            setAuthToken(data.token);
            logAudit('LOGIN_SUCCESS', `Cashier ${data.employee?.name || emp.name} logged into ${branch.name}`, data.employee?.name || emp.name);
            
            const sessionBranch = branch.id === 'ADMIN-PORTAL'
              ? { id: 'SETUP', name: 'Enterprise Setup Hub', city: 'System', format: 'Admin' }
              : (data.employee?.branch || branch);

            set({
              employee: data.employee || emp,
              branch: sessionBranch,
              loginStep: 'loggedIn',
              pinEntry: '',
              pendingEmployee: null,
              loading: false
            });
            if (onSuccess) onSuccess();
            return;
          } catch (err) {
            console.warn('API Login unsuccessful or offline, checking local credentials fallback:', err.message);
            // Offline resilience or localized verification fallback
            if (nextPin === emp.pin) {
              const sessionBranch = branch.id === 'ADMIN-PORTAL'
                ? { id: 'SETUP', name: 'Enterprise Setup Hub', city: 'System', format: 'Admin' }
                : branch;
              logAudit('LOGIN_SUCCESS', `Offline Cashier ${emp.name} logged into ${branch.name}`, emp.name);
              set({
                employee: emp,
                branch: sessionBranch,
                loginStep: 'loggedIn',
                pinEntry: '',
                pendingEmployee: null,
                loading: false
              });
              if (onSuccess) onSuccess();
              return;
            } else {
              logAudit('LOGIN_FAIL', `Invalid PIN entry for ${emp.name}`, 'Security');
              set({ pinEntry: '', loading: false });
              if (onError) onError('Invalid PIN code. Please try again.');
            }
          }
        }
      },

      clearPin: () => set({ pinEntry: '' }),

      backStep: () => {
        window.history.back();
      },

      logout: () => {
        const emp = get().employee;
        logAudit('LOGOUT', `User ${emp ? emp.name : ''} signed out`, emp ? emp.name : 'System');
        setAuthToken(null);
        set({ employee: null, loginStep: 'branch', branch: null, pinEntry: '', pendingEmployee: null });
      },
    }),
    {
      name: 'af-pos-session-storage',
      partialize: (state) => ({
        branch: state.branch,
        register: state.register,
        employee: state.employee,
        loginStep: state.loginStep,
      }),
    }
  )
);


