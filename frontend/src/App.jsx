import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useSessionStore } from './store/useSessionStore';
import { useCartStore } from './store/useCartStore';
import { useCatalogStore } from './store/useCatalogStore';
import { socketService } from './services/socket';
import { LoginLayout } from './layouts/LoginLayout';
import { AppRoutes } from './routes/index';
import { MobileScannerView } from './components/checkout/MobileScannerView';
import './styles/index.css';

export function App() {
  const { loginStep, branch } = useSessionStore();
  const { fetchHeldOrders } = useCartStore();
  const { fetchProducts } = useCatalogStore();

  useEffect(() => {
    if (loginStep === 'loggedIn') {
      const branchId = branch?.id || 'BR-VAL';
      fetchHeldOrders(branchId);
      socketService.onStockUpdated((data) => {
        console.log('📡 [SocketService] Real-time inventory update received from server:', data);
        fetchProducts();
      });
    }
  }, [loginStep, branch, fetchHeldOrders, fetchProducts]);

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

