/**
 * Al-Fatah Enterprise POS v2.0 - Centralized API Service Client
 * Connects Frontend POS Terminal to the Live Node.js / Prisma Backend
 */

const BASE_URL = import.meta.env.VITE_API_URL || 'https://grocery-pos-backend-production.up.railway.app/api/v1';

// Internal token storage for cashier shift authentication
let authToken = localStorage.getItem('af_pos_token') || null;

export const setAuthToken = (token) => {
  authToken = token;
  if (token) {
    localStorage.setItem('af_pos_token', token);
  } else {
    localStorage.removeItem('af_pos_token');
  }
};

export const getAuthToken = () => authToken;

/**
 * Generic HTTP Request Helper with Error Parsing and Authorization injection
 */
async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const config = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(url, config);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errorMsg = data.message || `HTTP Error ${response.status}: ${response.statusText}`;
      throw new Error(errorMsg);
    }

    return data;
  } catch (err) {
    console.error(`API Request Failure [${options.method || 'GET'} ${endpoint}]:`, err.message);
    throw err;
  }
}

// ---------------------------------------------------------------------------
// 1. AUTHENTICATION & BRANCH SESSION
// ---------------------------------------------------------------------------

export const apiLogin = (branchId, employeeId, pin) =>
  request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ branchId, employeeId, pin }),
  });

export const apiVerifyPin = (pin) =>
  request('/auth/verify-pin', {
    method: 'POST',
    body: JSON.stringify({ pin }),
  });

export const apiGetBranches = () => request('/branches');
export const apiGetEmployees = () => request('/employees');

export const apiCreateBranch = (branchData) =>
  request('/branches', {
    method: 'POST',
    body: JSON.stringify(branchData),
  });

export const apiCreateEmployee = (employeeData) =>
  request('/employees', {
    method: 'POST',
    body: JSON.stringify(employeeData),
  });

// ---------------------------------------------------------------------------
// 2. CATALOG & INVENTORY
// ---------------------------------------------------------------------------

export const apiGetDepartments = () => request('/catalog/departments');

export const apiGetProducts = (dept = 'all', search = '') => {
  const params = new URLSearchParams();
  if (dept && dept !== 'all') params.append('dept', dept);
  if (search.trim()) params.append('search', search.trim());
  const queryString = params.toString() ? `?${params.toString()}` : '';
  return request(`/catalog/products${queryString}`);
};

export const apiCreateProduct = (productData) =>
  request('/catalog/products', {
    method: 'POST',
    body: JSON.stringify(productData),
  });

export const apiGetProductByBarcode = (barcode) => request(`/catalog/products/barcode/${encodeURIComponent(barcode)}`);
export const apiGetProductByPlu = (plu) => request(`/catalog/products/plu/${encodeURIComponent(plu)}`);
export const apiGetProductVariants = (sku) => request(`/catalog/products/${encodeURIComponent(sku)}/variants`);
export const apiGetProductSerials = (sku, status = '') => {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  return request(`/catalog/products/${encodeURIComponent(sku)}/serials${query}`);
};

// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// 3. CUSTOMER CRM, LOYALTY & GIFT CARDS
// ---------------------------------------------------------------------------

export const apiGetCustomers = (search = '') => {
  const queryString = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
  return request(`/customers${queryString}`);
};

export const apiGetCustomerAnalytics = (timeframe = 'This Month') =>
  request(`/customers/analytics?timeframe=${encodeURIComponent(timeframe)}`);

export const apiCreateCustomer = (customerData) =>
  request('/customers', {
    method: 'POST',
    body: JSON.stringify(customerData),
  });

export const apiGetCustomerById = (id) => request(`/customers/${encodeURIComponent(id)}`);

export const apiGetCustomerHistory = (id) => request(`/customers/${encodeURIComponent(id)}/history`);

export const apiUpdateCustomer = (id, customerData) =>
  request(`/customers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(customerData),
  });

export const apiUpdateCustomerLoyalty = (id, deltaPoints) =>
  request(`/customers/${encodeURIComponent(id)}/loyalty`, {
    method: 'PATCH',
    body: JSON.stringify({ deltaPoints }),
  });

export const apiGetGiftCard = (code) => request(`/gift-cards/${encodeURIComponent(code)}`);

export const apiRedeemGiftCard = (code, amount) =>
  request(`/gift-cards/${encodeURIComponent(code)}/redeem`, {
    method: 'POST',
    body: JSON.stringify({ amount }),
  });

export const apiIssueGiftCard = (balance, customerId = null) =>
  request('/gift-cards/issue', {
    method: 'POST',
    body: JSON.stringify({ balance: Number(balance), customerId }),
  });

// ---------------------------------------------------------------------------
// 4. PROMOTIONS & VOUCHERS
// ---------------------------------------------------------------------------

export const apiGetPromotions = () => request('/promotions/active');
export const apiGetAllPromotions = () => request('/promotions');

export const apiCreatePromotion = (promoData) =>
  request('/promotions', {
    method: 'POST',
    body: JSON.stringify(promoData),
  });

export const apiTogglePromotion = (id) =>
  request(`/promotions/${encodeURIComponent(id)}/toggle`, {
    method: 'PATCH',
  });

// ---------------------------------------------------------------------------
// 5. PARKED CARTS (HOLD & RECALL QUEUE)
// ---------------------------------------------------------------------------

export const apiGetHeldOrders = (branchId = '') => {
  const query = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return request(`/checkout/held-orders${query}`);
};

export const apiHoldOrder = (payload) =>
  request('/checkout/held-orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const apiRecallOrder = (id) =>
  request(`/checkout/held-orders/${encodeURIComponent(id)}/recall`, {
    method: 'POST',
  });

export const apiDeleteHeldOrder = (id) =>
  request(`/checkout/held-orders/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });

// ---------------------------------------------------------------------------
// 6. INVOICE SETTLEMENT & FBR TIER-1 FISCAL SYNC
// ---------------------------------------------------------------------------

export const apiCreateInvoice = (invoicePayload) =>
  request('/checkout/invoices', {
    method: 'POST',
    body: JSON.stringify(invoicePayload),
  });

export const apiGetInvoices = (branchId = '') => {
  const query = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return request(`/checkout/invoices${query}`);
};

export const apiGetInvoice = (id) => request(`/checkout/invoices/${encodeURIComponent(id)}`);

export const apiGetFbrStatus = () => request('/fbr/status');
export const apiPingFbr = () => request('/fbr/ping');

export const apiFlushFbrQueue = () =>
  request('/fbr/flush', {
    method: 'POST',
  });

export const apiVoidInvoice = (id, reason, managerPin = null) =>
  request(`/checkout/invoices/${encodeURIComponent(id)}/void`, {
    method: 'POST',
    body: JSON.stringify({ reason, managerPin }),
  });

export const apiRefundInvoice = (id, reason, managerPin = null) =>
  request(`/checkout/invoices/${encodeURIComponent(id)}/refund`, {
    method: 'POST',
    body: JSON.stringify({ reason, managerPin }),
  });

export const apiResendReceipt = (id, method = 'Email', destination = '') =>
  request(`/checkout/invoices/${encodeURIComponent(id)}/resend`, {
    method: 'POST',
    body: JSON.stringify({ method, destination }),
  });

// ---------------------------------------------------------------------------
// 7. OMNICHANNEL ORDERS & FULFILLMENT TOWER
// ---------------------------------------------------------------------------

export const apiGetOrders = (branchId = '', status = '', channel = '') => {
  const params = new URLSearchParams();
  if (branchId) params.append('branchId', branchId);
  if (status) params.append('status', status);
  if (channel) params.append('channel', channel);
  const query = params.toString() ? `?${params.toString()}` : '';
  return request(`/orders${query}`);
};

export const apiUpdateOrderStatus = (id, status, employeeName = 'Fulfillment Staff') =>
  request(`/orders/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, employeeName }),
  });

export const apiCreateOrder = (orderData) =>
  request('/orders', {
    method: 'POST',
    body: JSON.stringify(orderData),
  });

// ---------------------------------------------------------------------------
// 8. SUPPLIERS, WHOLESALE PURCHASE ORDERS & INVENTORY VARIANCES
// ---------------------------------------------------------------------------

export const apiGetSuppliers = () => request('/suppliers');

export const apiCreateSupplier = (supplierData) =>
  request('/suppliers', {
    method: 'POST',
    body: JSON.stringify(supplierData),
  });

export const apiUpdateSupplier = (id, supplierData) =>
  request(`/suppliers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(supplierData),
  });

export const apiGetPurchaseOrders = () => request('/purchase-orders');

export const apiCreatePurchaseOrder = (poData) =>
  request('/purchase-orders', {
    method: 'POST',
    body: JSON.stringify(poData),
  });

export const apiUpdatePOStatus = (id, status) =>
  request(`/purchase-orders/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });

export const apiAdjustStock = (sku, delta, reason = 'POS Adjustment') =>
  request(`/inventory/${encodeURIComponent(sku)}/adjust`, {
    method: 'PATCH',
    body: JSON.stringify({ delta: Number(delta), reason }),
  });

export const apiGetWasteItems = () => request('/inventory/waste');

export const apiCreateWasteItem = (itemData) =>
  request('/inventory/waste', {
    method: 'POST',
    body: JSON.stringify(itemData),
  });

export const apiDeleteWasteItem = (id) =>
  request(`/inventory/waste/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });

// ---------------------------------------------------------------------------
// 9. REGISTER CASH DRAWER & Z-REPORTS
// ---------------------------------------------------------------------------

export const apiGetDrawerSession = (branchId = 'BR-VAL', register = 1, sessionId = null) => {
  let url = `/drawer/session?branchId=${encodeURIComponent(branchId)}&register=${Number(register)}`;
  if (sessionId) url += `&sessionId=${encodeURIComponent(sessionId)}`;
  return request(url);
};

export const apiOpenDrawer = (branchId = 'BR-VAL', register = 1, openingFloat = 5000) =>
  request('/drawer/open', {
    method: 'POST',
    body: JSON.stringify({ branchId, register: Number(register), openingFloat: Number(openingFloat) }),
  });

export const apiGetXReport = (branchId = 'BR-VAL', register = 1) =>
  request(`/drawer/x-report?branchId=${encodeURIComponent(branchId)}&register=${Number(register)}`);

export const apiGetZReport = (sessionId) =>
  request(`/drawer/z-report/${encodeURIComponent(sessionId)}`);

export const apiGetDrawerShifts = (branchId = 'BR-VAL', register = 1) =>
  request(`/drawer/shifts?branchId=${encodeURIComponent(branchId)}&register=${Number(register)}`);

export const apiReopenDrawer = (sessionId, pin, branchId = 'BR-VAL') =>
  request('/drawer/reopen', {
    method: 'POST',
    body: JSON.stringify({ sessionId, pin, branchId }),
  });

export const apiRecordPayout = (sessionId, reason, amount, authorizedBy, pin = null) =>
  request('/drawer/payout', {
    method: 'POST',
    body: JSON.stringify({ sessionId, reason, amount, authorizedBy, pin }),
  });

export const apiRecordDrop = (sessionId, amount, authorizedBy, pin = null) =>
  request('/drawer/drop', {
    method: 'POST',
    body: JSON.stringify({ sessionId, amount, authorizedBy, pin }),
  });

export const apiUpdateDenominations = (denominations, branchId = 'BR-VAL', register = 1) =>
  request('/drawer/denominations', {
    method: 'PATCH',
    body: JSON.stringify({ denominations, branchId, register }),
  });

export const apiCloseDrawer = (sessionId, declaredCash) =>
  request('/drawer/close', {
    method: 'POST',
    body: JSON.stringify({ sessionId, declaredCash }),
  });

// ---------------------------------------------------------------------------
// 10. ADMIN STAFF MANAGEMENT & SECURITY AUDIT LOGS
// ---------------------------------------------------------------------------

export const apiUpdateEmployeeStatus = (id, active, adminName = 'Administrator') =>
  request(`/employees/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ active, adminName }),
  });

export const apiUpdateEmployeeBranch = (id, branchId, adminName = 'Administrator') =>
  request(`/employees/${encodeURIComponent(id)}/branch`, {
    method: 'PATCH',
    body: JSON.stringify({ branchId, adminName }),
  });

export const apiDeleteEmployee = (id, adminName = 'Administrator') =>
  request(`/employees/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    body: JSON.stringify({ adminName }),
  });

export const apiUpdateEmployeePin = (id, pin, adminName = 'Administrator') =>
  request(`/employees/${encodeURIComponent(id)}/pin`, {
    method: 'PATCH',
    body: JSON.stringify({ pin, adminName }),
  });


export const apiGetAuditLogs = () => request('/audit-logs');

export const apiCreateAuditLog = (action, message, employee = 'System') =>
  request('/audit-logs', {
    method: 'POST',
    body: JSON.stringify({ action, message, employee }),
  });

// ---------------------------------------------------------------------------
// 11. ENTERPRISE ANALYTICS & REPORTS
// ---------------------------------------------------------------------------

export const apiGetSalesSummary = (branchId = '', startDate = '', endDate = '') => {
  const params = new URLSearchParams();
  if (branchId) params.append('branchId', branchId);
  if (startDate) params.append('startDate', startDate);
  if (endDate) params.append('endDate', endDate);
  const query = params.toString() ? `?${params.toString()}` : '';
  return request(`/reports/sales-summary${query}`);
};

export const apiGetDepartmentSales = (branchId = '') => {
  const query = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return request(`/reports/department-sales${query}`);
};

// ---------------------------------------------------------------------------
// 12. PAYMENT GATEWAYS & MULTI-TENDER SETTLEMENT
// ---------------------------------------------------------------------------

export const apiCardPayment = (amount, cardMasked, authCode, terminalId) =>
  request('/payments/card', {
    method: 'POST',
    body: JSON.stringify({ amount: Number(amount), cardMasked, authCode, terminalId }),
  });

export const apiWalletPayment = (walletType, phoneOrAccount, amount) =>
  request('/payments/wallet', {
    method: 'POST',
    body: JSON.stringify({ walletType, account: phoneOrAccount, amount: Number(amount) }),
  });

export const apiSplitPayment = (tenders, expectedTotal) =>
  request('/payments/split', {
    method: 'POST',
    body: JSON.stringify({ tenders, expectedTotal: Number(expectedTotal) }),
  });

