import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from '../layouts/AppShell';

// Lazy load or import our Phase 3-6 components as we create them
// For now we create placeholders that will be replaced with real views
import { CheckoutView } from '../components/checkout/CheckoutView';
import { PaymentView } from '../components/payment/PaymentView';
import { OrdersView } from '../components/orders/OrdersView';
import { InventoryView } from '../components/inventory/InventoryView';
import { CustomersView } from '../components/customers/CustomersView';
import { ReportsView } from '../components/reports/ReportsView';
import { DrawerView } from '../components/drawer/DrawerView';
import { AdminView } from '../components/admin/AdminView';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<AppShell />}>
        <Route index element={<Navigate to="/checkout" replace />} />
        <Route path="checkout" element={<CheckoutView />} />
        <Route path="payment" element={<PaymentView />} />
        <Route path="orders" element={<OrdersView />} />
        <Route path="inventory" element={<InventoryView />} />
        <Route path="customers" element={<CustomersView />} />
        <Route path="reports" element={<ReportsView />} />
        <Route path="drawer" element={<DrawerView />} />
        <Route path="admin" element={<AdminView />} />
        <Route path="*" element={<Navigate to="/checkout" replace />} />
      </Route>
    </Routes>
  );
}
