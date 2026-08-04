export const EMPLOYEES = [
  {id:'E1001', name:'Ayesha Raza', role:'Cashier', pin:'1111', branch:'BR-VAL'},
  {id:'E1002', name:'Bilal Ahmed', role:'Cashier', pin:'2222', branch:'BR-VAL'},
  {id:'E1003', name:'Fatima Noor', role:'Department Supervisor', dept:'Apparel', pin:'3333', branch:'BR-VAL'},
  {id:'E1004', name:'Usman Tariq', role:'Store/Branch Manager', pin:'9999', branch:'BR-VAL'},
  {id:'E1005', name:'Sana Malik', role:'Online/Delivery Fulfillment Staff', pin:'4444', branch:'BR-VAL'},
  {id:'E1006', name:'Hamza Sheikh', role:'Regional/Multi-branch Admin', pin:'5555', branch:'BR-VAL'},
  {id:'E1007', name:'Zara Iqbal', role:'System Administrator', pin:'6666', branch:'BR-VAL'},
  {id:'E1008', name:'Owner Group', role:'Owner/Executive', pin:'7777', branch:'BR-VAL'},
];

export const ROLE_PERMS = {
  'Cashier': {checkout:true, payment:true, orders:false, inventory:false, customers:true, reports:false, drawer:true, admin:false, voidNeedsApproval:true},
  'Department Supervisor': {checkout:true, payment:true, orders:false, inventory:true, customers:true, reports:false, drawer:true, admin:false, voidNeedsApproval:true},
  'Store/Branch Manager': {checkout:true, payment:true, orders:true, inventory:true, customers:true, reports:true, drawer:true, admin:true, voidNeedsApproval:false},
  'Online/Delivery Fulfillment Staff': {checkout:false, payment:false, orders:true, inventory:false, customers:false, reports:false, drawer:false, admin:false, voidNeedsApproval:true},
  'Regional/Multi-branch Admin': {checkout:false, payment:false, orders:true, inventory:true, customers:true, reports:true, drawer:false, admin:true, voidNeedsApproval:false},
  'System Administrator': {checkout:false, payment:false, orders:false, inventory:false, customers:false, reports:true, drawer:false, admin:true, voidNeedsApproval:false},
  'Owner/Executive': {checkout:false, payment:false, orders:true, inventory:true, customers:true, reports:true, drawer:false, admin:true, voidNeedsApproval:false},
};
