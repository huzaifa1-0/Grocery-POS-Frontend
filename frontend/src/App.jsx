import React, { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { useSessionStore } from './store/useSessionStore';
import { useCatalogStore } from './store/useCatalogStore';
import { useCartStore } from './store/useCartStore';
import { useNetworkStore } from './store/useNetworkStore';
import { useDrawerStore } from './store/useDrawerStore';
import { useAdminStore } from './store/useAdminStore';
import { fetchServerAuditLogs } from './utils/auditLogger';
import { LoginLayout } from './layouts/LoginLayout';
import { AppRoutes } from './routes/index';
import './styles/index.css';

export function App() {
  const { loginStep, branch } = useSessionStore();
  const { fetchCatalog } = useCatalogStore();
  const { fetchHeldOrders } = useCartStore();
  const { fetchInvoices } = useNetworkStore();
  const { fetchDrawerSession } = useDrawerStore();
  const { fetchAdminData } = useAdminStore();

  useEffect(() => {
    if (loginStep === 'loggedIn') {
      const branchId = branch?.id || 'BR-VAL';
      fetchCatalog();
      fetchHeldOrders(branchId);
      fetchInvoices(branchId);
      fetchDrawerSession(branchId);
      fetchAdminData();
      fetchServerAuditLogs();
    }
  }, [loginStep, branch, fetchCatalog, fetchHeldOrders, fetchInvoices, fetchDrawerSession, fetchAdminData]);

  return (
    <BrowserRouter>
      {loginStep !== 'loggedIn' ? <LoginLayout /> : <AppRoutes />}
    </BrowserRouter>
  );
}

export default App;

