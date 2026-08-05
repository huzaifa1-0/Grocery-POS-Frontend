import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useSessionStore } from './store/useSessionStore';
import { useCartStore } from './store/useCartStore';
import { LoginLayout } from './layouts/LoginLayout';
import { AppRoutes } from './routes/index';
import { MobileScannerView } from './components/checkout/MobileScannerView';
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
      <Routes>
        <Route path="/mobile-scanner/:sessionId" element={<MobileScannerView />} />
        <Route path="/*" element={loginStep !== 'loggedIn' ? <LoginLayout /> : <AppRoutes />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

