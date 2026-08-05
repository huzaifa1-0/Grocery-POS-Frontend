import React, { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { useSessionStore } from './store/useSessionStore';
import { useCartStore } from './store/useCartStore';
import { LoginLayout } from './layouts/LoginLayout';
import { AppRoutes } from './routes/index';
import './styles/index.css';

export function App() {
  const { loginStep, branch } = useSessionStore();
  const { fetchHeldOrders } = useCartStore();

  useEffect(() => {
    if (loginStep === 'loggedIn') {
      const branchId = branch?.id || 'BR-VAL';
      fetchHeldOrders(branchId);
    }
  }, [loginStep, branch, fetchHeldOrders]);

  return (
    <BrowserRouter>
      {loginStep !== 'loggedIn' ? <LoginLayout /> : <AppRoutes />}
    </BrowserRouter>
  );
}

export default App;

