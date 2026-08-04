export const INITIAL_SUPPLIERS = [
  {id:'SUP-01', name:'Unilever Pakistan', terms:'Net 30', leadDays:7, category:'Grocery/Beauty'},
  {id:'SUP-02', name:'Nestle Pakistan', terms:'Net 30', leadDays:5, category:'Grocery'},
  {id:'SUP-03', name:'Interloop Apparel', terms:'Net 45', leadDays:14, category:'Apparel'},
  {id:'SUP-04', name:'Al-Karam Textiles', terms:'Net 30', leadDays:10, category:'Apparel'},
  {id:'SUP-05', name:'Authorized Apple Distributor PK', terms:'Net 15', leadDays:3, category:'Electronics'},
];

export const INITIAL_PURCHASE_ORDERS = [
  {id:'PO-3301', supplier:'Nestle Pakistan', branch:'BR-VAL', status:'Pending Receipt', items:[{sku:'8964200300099', name:'Cerelac Baby Cereal 175g', qty:100}], eta:'2026-08-08'},
  {id:'PO-3298', supplier:'Authorized Apple Distributor PK', branch:'BR-VAL', status:'Ordered', items:[{sku:'ELE-IPH-15', name:'iPhone 15 128GB', qty:10}], eta:'2026-08-10'},
];
