import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from '../layouts/AppShell';
import { useSessionStore } from '../store/useSessionStore';
import { ROLE_PERMS } from '../data/employees';

// Views
import { CheckoutView } from '../components/checkout/CheckoutView';
import { PaymentView } from '../components/payment/PaymentView';
import { OrdersView } from '../components/orders/OrdersView';
import { InventoryView } from '../components/inventory/InventoryView';
import { CustomersView } from '../components/customers/CustomersView';
import { ReportsView } from '../components/reports/ReportsView';
import { DrawerView } from '../components/drawer/DrawerView';
import { AdminView } from '../components/admin/AdminView';

// Route Guard component to enforce client-side navigation access based on ROLE_PERMS
function RouteGuard({ element, permission }) {
  const { employee } = useSessionStore();
  const role = employee?.role || 'Cashier';
  const perms = ROLE_PERMS[role] || {};

  if (perms[permission] === false) {
    return <Navigate to="/checkout" replace />;
  }

  return element;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<AppShell />}>
        <Route index element={<Navigate to="/checkout" replace />} />
        <Route path="checkout" element={<RouteGuard element={<CheckoutView />} permission="checkout" />} />
        <Route path="payment" element={<RouteGuard element={<PaymentView />} permission="payment" />} />
        <Route path="orders" element={<RouteGuard element={<OrdersView />} permission="orders" />} />
        <Route path="inventory" element={<RouteGuard element={<InventoryView />} permission="inventory" />} />
        <Route path="customers" element={<RouteGuard element={<CustomersView />} permission="customers" />} />
        <Route path="reports" element={<RouteGuard element={<ReportsView />} permission="reports" />} />
        <Route path="drawer" element={<RouteGuard element={<DrawerView />} permission="drawer" />} />
        <Route path="admin" element={<RouteGuard element={<AdminView />} permission="admin" />} />
        <Route path="*" element={<Navigate to="/checkout" replace />} />
      </Route>
    </Routes>
  );
}
