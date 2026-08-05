/**
 * Al-Fatah Enterprise POS v2.0 - Centralized API Service Client
 * Connects Frontend POS Terminal to the Live Node.js / Prisma Backend
 */

const BASE_URL = 'http://localhost:5000/api/v1';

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

export const apiGetBranches = () => request('/branches');
export const apiGetEmployees = () => request('/employees');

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

// ---------------------------------------------------------------------------
// 3. CUSTOMER CRM & LOYALTY
// ---------------------------------------------------------------------------

export const apiGetCustomers = (search = '') => {
  const queryString = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
  return request(`/customers${queryString}`);
};

export const apiCreateCustomer = (customerData) =>
  request('/customers', {
    method: 'POST',
    body: JSON.stringify(customerData),
  });

// ---------------------------------------------------------------------------
// 4. PROMOTIONS & VOUCHERS
// ---------------------------------------------------------------------------

export const apiGetPromotions = () => request('/promotions/active');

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
