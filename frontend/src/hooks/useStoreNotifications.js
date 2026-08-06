import { useMemo } from 'react';
import { useCatalogStore } from '../store/useCatalogStore';
import { useDrawerStore } from '../store/useDrawerStore';
import { useCartStore } from '../store/useCartStore';
import { useNetworkStore } from '../store/useNetworkStore';
import { fmt } from '../utils/currency';

export function useStoreNotifications() {
  const { products = [], purchaseOrders = [], wasteItems = [], orders = [] } = useCatalogStore();
  const { opened, expectedCash = 0, payouts = [], totalPayouts = 0 } = useDrawerStore();
  const { heldOrders = [], lines = [] } = useCartStore();
  const { online = true, fbrQueue = [] } = useNetworkStore();

  const notifications = useMemo(() => {
    const list = [];

    // ==========================================
    // 1. INVENTORY & WAREHOUSE ALERTS ('stock')
    // ==========================================
    (products || []).forEach((p) => {
      if (!p || typeof p.stock !== 'number') return;
      if (p.stock === 0) {
        list.push({
          id: `stock-out-${p.sku}`,
          category: 'stock',
          priority: 'critical',
          title: `Out of Stock: ${p.name}`,
          description: `0 ${p.unit || 'units'} left in ${p.dept} department. Immediate replenishment required.`,
          actionLabel: '+ Add Stock',
          route: '/inventory',
          icon: 'Box',
          badge: 'Stock Out'
        });
      } else if (p.stock < 15) {
        list.push({
          id: `low-stock-${p.sku}`,
          category: 'stock',
          priority: 'warning',
          title: `Low Stock Alert: ${p.name}`,
          description: `Only ${p.stock} ${p.unit || 'units'} remaining in inventory (Threshold < 15).`,
          actionLabel: '+ Add Stock',
          route: '/inventory',
          icon: 'Box',
          badge: 'Low Stock'
        });
      }
    });

    const pendingPOs = (purchaseOrders || []).filter((po) => po.status === 'Pending' || po.status === 'Ordered');
    if (pendingPOs.length > 0) {
      list.push({
        id: 'pending-pos',
        category: 'stock',
        priority: 'info',
        title: `Open Purchase Orders (${pendingPOs.length})`,
        description: `${pendingPOs.length} supplier shipment${pendingPOs.length === 1 ? '' : 's'} pending check-in and receiving.`,
        actionLabel: 'Receive POs',
        route: '/inventory',
        icon: 'Truck',
        badge: 'Shipments'
      });
    }

    if (wasteItems && wasteItems.length > 0) {
      list.push({
        id: 'waste-audit',
        category: 'stock',
        priority: 'warning',
        title: 'Perishable Monitor Active',
        description: `${wasteItems.length} inventory item${wasteItems.length === 1 ? '' : 's'} flagged in Expiry & Waste monitor.`,
        actionLabel: 'Inspect Monitor',
        route: '/inventory',
        icon: 'AlertTriangle',
        badge: 'Audit'
      });
    }

    // ==========================================
    // 2. REGISTER & CASH DRAWER ALERTS ('register')
    // ==========================================
    if (expectedCash >= 150000) {
      list.push({
        id: 'till-limit-high',
        category: 'register',
        priority: 'critical',
        title: 'High Cash Till Balance',
        description: `Expected vault cash is ${fmt(expectedCash)}. Exceeds recommended maximum safe limit!`,
        actionLabel: 'Safe Drop',
        route: '/drawer',
        icon: 'DollarSign',
        badge: 'Limit Warning'
      });
    }

    if (!opened) {
      list.push({
        id: 'drawer-closed-status',
        category: 'register',
        priority: 'warning',
        title: 'Register Drawer Closed',
        description: 'No active Z-Report session running on this cashier counter terminal.',
        actionLabel: 'Open Register',
        route: '/drawer',
        icon: 'Lock',
        badge: 'Closed'
      });
    }

    if (payouts && payouts.length > 0) {
      const payoutSum = totalPayouts || payouts.reduce((sum, p) => sum + Number(p.amount || 0), 0);
      list.push({
        id: 'shift-payouts',
        category: 'register',
        priority: 'info',
        title: `Petty Cash Payouts (${payouts.length})`,
        description: `Total supervisor disbursements in shift: ${fmt(payoutSum)}.`,
        actionLabel: 'Audit Tally',
        route: '/drawer',
        icon: 'DollarSign',
        badge: 'Disbursement'
      });
    }

    // ==========================================
    // 3. CHECKOUT & PARKED CARTS ('orders')
    // ==========================================
    if (heldOrders && heldOrders.length > 0) {
      list.push({
        id: 'parked-held-carts',
        category: 'orders',
        priority: 'warning',
        title: `Parked Customer Carts (${heldOrders.length})`,
        description: `${heldOrders.length} customer checkout transaction${heldOrders.length === 1 ? '' : 's'} suspended in holding buffer.`,
        actionLabel: 'Resume Carts',
        route: '/checkout',
        icon: 'ShoppingCart',
        badge: 'Suspended'
      });
    }

    const pendingCustomerOrders = (orders || []).filter((o) => o.status === 'Pending' || o.status === 'Preparing' || o.status === 'Ready');
    if (pendingCustomerOrders.length > 0) {
      list.push({
        id: 'active-fulfillment-orders',
        category: 'orders',
        priority: 'info',
        title: `Active Customer Orders (${pendingCustomerOrders.length})`,
        description: `${pendingCustomerOrders.length} takeout/delivery order${pendingCustomerOrders.length === 1 ? '' : 's'} in active fulfillment queue.`,
        actionLabel: 'View Orders',
        route: '/orders',
        icon: 'Package',
        badge: 'Fulfillment'
      });
    }

    if (lines && lines.length > 0) {
      list.push({
        id: 'active-cart-counter',
        category: 'orders',
        priority: 'info',
        title: 'Active Checkout Basket',
        description: `${lines.length} items loaded on current terminal counter ready for tender payment.`,
        actionLabel: 'Open Checkout',
        route: '/checkout',
        icon: 'ShoppingCart',
        badge: 'Active Cart'
      });
    }

    // ==========================================
    // 4. FBR FISCAL & NETWORK SYSTEM ('system')
    // ==========================================
    if (!online) {
      list.push({
        id: 'sys-offline-mode',
        category: 'system',
        priority: 'critical',
        title: 'POS System Offline',
        description: 'Server link interrupted. Running in local SQLite offline network caching mode.',
        actionLabel: 'Diagnostics',
        route: '/admin',
        icon: 'WifiOff',
        badge: 'Offline'
      });
    }

    if (fbrQueue && fbrQueue.length > 0) {
      list.push({
        id: 'sys-fbr-queue',
        category: 'system',
        priority: 'warning',
        title: `Offline FBR Queue (${fbrQueue.length})`,
        description: `${fbrQueue.length} tax invoice${fbrQueue.length === 1 ? '' : 's'} waiting in memory for backend synchronization.`,
        actionLabel: 'Force Sync',
        route: '/reports',
        icon: 'Server',
        badge: 'FBR Queue'
      });
    }

    if (online && (!fbrQueue || fbrQueue.length === 0)) {
      list.push({
        id: 'sys-online-synced',
        category: 'system',
        priority: 'success',
        title: 'FBR Fiscal Synchronized',
        description: 'Active real-time link with database server and tax compliance engine.',
        actionLabel: 'View Admin',
        route: '/admin',
        icon: 'ShieldCheck',
        badge: 'Live Sync'
      });
    }

    // Sort by priority (critical > warning > info > success)
    const priorityWeight = { critical: 4, warning: 3, info: 2, success: 1 };
    list.sort((a, b) => (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0));

    return list;
  }, [products, purchaseOrders, wasteItems, orders, opened, expectedCash, payouts, totalPayouts, heldOrders, lines, online, fbrQueue]);

  const counts = useMemo(() => ({
    all: notifications.length,
    stock: notifications.filter((n) => n.category === 'stock').length,
    register: notifications.filter((n) => n.category === 'register').length,
    orders: notifications.filter((n) => n.category === 'orders').length,
    system: notifications.filter((n) => n.category === 'system').length,
    critical: notifications.filter((n) => n.priority === 'critical' || n.priority === 'warning').length,
  }), [notifications]);

  return {
    allAlerts: notifications,
    stockAlerts: notifications.filter((n) => n.category === 'stock'),
    registerAlerts: notifications.filter((n) => n.category === 'register'),
    orderAlerts: notifications.filter((n) => n.category === 'orders'),
    systemAlerts: notifications.filter((n) => n.category === 'system'),
    counts,
  };
}
