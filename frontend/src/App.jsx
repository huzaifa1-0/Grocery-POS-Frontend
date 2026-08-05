import React, { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { useSessionStore } from './store/useSessionStore';
import { useCatalogStore } from './store/useCatalogStore';
import { useCartStore } from './store/useCartStore';
import { useNetworkStore } from './store/useNetworkStore';
import { LoginLayout } from './layouts/LoginLayout';
import { AppRoutes } from './routes/index';
import './styles/index.css';

export function App() {
  const { loginStep, branch } = useSessionStore();
  const { fetchCatalog } = useCatalogStore();
  const { fetchHeldOrders } = useCartStore();
  const { fetchInvoices } = useNetworkStore();

  useEffect(() => {
    if (loginStep === 'loggedIn') {
      const branchId = branch?.id || 'BR-VAL';
      fetchCatalog();
      fetchHeldOrders(branchId);
      fetchInvoices(branchId);
    }
  }, [loginStep, branch, fetchCatalog, fetchHeldOrders, fetchInvoices]);

  return (
    <BrowserRouter>
      {loginStep !== 'loggedIn' ? <LoginLayout /> : <AppRoutes />}
    </BrowserRouter>
  );
}

export default App;

