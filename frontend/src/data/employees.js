export const EMPLOYEES = [];

export const ROLE_PERMS = {
  'Cashier': {checkout:true, payment:true, orders:false, inventory:false, customers:true, reports:false, drawer:true, admin:false, voidNeedsApproval:true},
  'Department Supervisor': {checkout:true, payment:true, orders:false, inventory:true, customers:true, reports:false, drawer:true, admin:false, voidNeedsApproval:true},
  'Store/Branch Manager': {checkout:true, payment:true, orders:true, inventory:true, customers:true, reports:true, drawer:true, admin:true, voidNeedsApproval:false},
  'Online/Delivery Fulfillment Staff': {checkout:false, payment:false, orders:true, inventory:false, customers:false, reports:false, drawer:false, admin:false, voidNeedsApproval:true},
  'Regional/Multi-branch Admin': {checkout:false, payment:false, orders:true, inventory:true, customers:true, reports:true, drawer:false, admin:true, voidNeedsApproval:false},
  'System Administrator': {checkout:false, payment:false, orders:false, inventory:false, customers:false, reports:true, drawer:false, admin:true, voidNeedsApproval:false},
  'Owner/Executive': {checkout:false, payment:false, orders:true, inventory:true, customers:true, reports:true, drawer:false, admin:true, voidNeedsApproval:false},
};
