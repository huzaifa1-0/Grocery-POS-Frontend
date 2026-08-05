export const DEPARTMENTS = [
  // { id: 'fresh', en: 'Fresh & Grocery', ur: '\u062a\u0627\u0632\u06c1 \u0627\u0648\u0631 \u06af\u0631\u0648\u0633\u0631\u06cc', icon: '\u{1F96C}' },
  { id: 'nonfood', en: 'Grocery Non-Food', ur: '\u06af\u0631\u0648\u0633\u0631\u06cc \u063a\u06cc\u0631 \u062e\u0648\u0631\u0627\u06a9', icon: '\u{1F9FC}' },
  { id: 'baby', en: 'Baby & Maternity', ur: '\u0628\u06d2\u0628\u06cc \u06a9\u06cc\u0626\u0631', icon: '\u{1F37C}' },
  // { id: 'pet', en: 'Pet Care', ur: '\u067e\u0627\u0644\u062a\u0648 \u062c\u0627\u0646\u0648\u0631', icon: '\u{1F43E}' },
  { id: 'beauty', en: 'Beauty & Personal', ur: '\u062e\u0648\u0628\u0635\u0648\u0631\u062a\u06cc \u062f\u06cc\u06a9\u06be \u0628\u06be\u0627\u0644', icon: '\u{1F484}' },
  { id: 'pharmacy', en: 'Pharmacy & Medicine', ur: '\u0641\u0627\u0631\u0645\u06cc\u0633\u06cc \u0627\u0648\u0631 \u062f\u0648\u0627\u0626\u06cc\u0627\u062a', icon: '\u{1F48A}' },
  // { id: 'apparel', en: 'Apparel', ur: '\u0644\u0628\u0627\u0633', icon: '\u{1F457}' },
  // { id: 'electronics', en: 'Electronics', ur: '\u0627\u06cc\u0644\u06cc\u06a9\u0679\u0631\u0627\u0646\u06a9\u0633', icon: '\u{1F4F1}' },
  // { id: 'home', en: 'Home & Living', ur: '\u06af\u06be\u0631\u06cc\u0644\u0648 \u0633\u0627\u0645\u0627\u0646', icon: '\u{1F6CB}\u{FE0F}' },
  { id: 'toys', en: 'Toys & More', ur: '\u06a9\u06be\u0644\u0648\u0646\u06d2', icon: '\u{1F9F8}' },
];

export const INITIAL_PRODUCTS = [
  /* ---- FRESH / WEIGHED (FR2 - scale + PLU) ----
  { sku: 'PLU-4011', barcode: '', name: 'Fresh Bananas', dept: 'fresh', kind: 'weighed', unit: 'kg', price: 180, tax: 'zero', icon: '\u{1F34C}', plu: '4011', stock: 120 },
  { sku: 'PLU-4310', barcode: '', name: 'Tomatoes (Local)', dept: 'fresh', kind: 'weighed', unit: 'kg', price: 120, tax: 'zero', icon: '\u{1F345}', plu: '4310', stock: 80 },
  { sku: 'PLU-4062', barcode: '', name: 'Red Onion', dept: 'fresh', kind: 'weighed', unit: 'kg', price: 95, tax: 'zero', icon: '\u{1F9C5}', plu: '4062', stock: 200 },
  { sku: 'PLU-MEAT-01', barcode: '', name: 'Chicken Breast Boneless', dept: 'fresh', kind: 'weighed', unit: 'kg', price: 650, tax: 'zero', icon: '\u{1F357}', plu: '2201', stock: 40 },
  { sku: 'PLU-MEAT-02', barcode: '', name: 'Beef Boneless', dept: 'fresh', kind: 'weighed', unit: 'kg', price: 1450, tax: 'zero', icon: '\u{1F969}', plu: '2305', stock: 25 },
  { sku: 'PLU-MEAT-03', barcode: '', name: 'Mutton Leg', dept: 'fresh', kind: 'weighed', unit: 'kg', price: 2100, tax: 'zero', icon: '\u{1F969}', plu: '2410', stock: 15 },
  { sku: 'PLU-FISH-01', barcode: '', name: 'Rahu Fish', dept: 'fresh', kind: 'weighed', unit: 'kg', price: 520, tax: 'zero', icon: '\u{1F41F}', plu: '2510', stock: 30 },
  { sku: 'PLU-BAK-01', barcode: '', name: 'Fresh Bakery Bread (loose)', dept: 'fresh', kind: 'weighed', unit: 'kg', price: 340, tax: 'reduced', icon: '\u{1F35E}', plu: '3010', stock: 18 },
  // ---- FRESH / STANDARD (packaged) ----
  { sku: '8964000101234', barcode: '8964000101234', name: 'Olpers Milk 1L', dept: 'fresh', kind: 'std', price: 320, tax: 'reduced', icon: '\u{1F95B}', stock: 340 },
  { sku: '8964000101876', barcode: '8964000101876', name: 'National Basmati Rice 5kg', dept: 'fresh', kind: 'std', price: 2150, tax: 'zero', icon: '\u{1F35A}', stock: 96 },
  { sku: '8964000102290', barcode: '8964000102290', name: 'Dalda Cooking Oil 5L', dept: 'fresh', kind: 'std', price: 3850, tax: 'standard', icon: '\u{1F6E2}\u{FE0F}', stock: 60 },
  { sku: '8964000103012', barcode: '8964000103012', name: 'Lipton Yellow Label Tea 430g', dept: 'fresh', kind: 'std', price: 980, tax: 'standard', icon: '\u{1F375}', stock: 150 },
  { sku: '8964000104100', barcode: '8964000104100', name: 'Shan Biryani Masala 50g', dept: 'fresh', kind: 'std', price: 95, tax: 'standard', icon: '\u{1F9C2}', stock: 400 },
  { sku: '8964000105551', barcode: '8964000105551', name: 'Coca-Cola 1.5L', dept: 'fresh', kind: 'std', price: 210, tax: 'standard', icon: '\u{1F964}', stock: 280 },
  { sku: '8964000106223', barcode: '8964000106223', name: 'Lays Chips Large', dept: 'fresh', kind: 'std', price: 150, tax: 'standard', icon: '\u{1F35F}', stock: 220 },
  { sku: '8964000107744', barcode: '8964000107744', name: "Nestle KitKat 4-Finger", dept: 'fresh', kind: 'std', price: 135, tax: 'standard', icon: '\u{1F36B}', stock: 310 },
  */
  // ---- GROCERY NON-FOOD ----
  { sku: '8964100200011', barcode: '8964100200011', name: 'Surf Excel 1kg', dept: 'nonfood', kind: 'std', price: 520, tax: 'standard', icon: '\u{1F9FA}', stock: 130 },
  { sku: '8964100200055', barcode: '8964100200055', name: 'Lifebuoy Soap Pack of 4', dept: 'nonfood', kind: 'std', price: 340, tax: 'standard', icon: '\u{1F9FC}', stock: 180 },
  { sku: '8964100200099', barcode: '8964100200099', name: 'Harpic Toilet Cleaner 500ml', dept: 'nonfood', kind: 'std', price: 390, tax: 'standard', icon: '\u{1F9F4}', stock: 90 },
  { sku: '8964100200150', barcode: '8964100200150', name: 'Paper Towel Roll (2pc)', dept: 'nonfood', kind: 'std', price: 410, tax: 'standard', icon: '\u{1F9FB}', stock: 75 },
  // ---- BABY ----
  { sku: '8964200300011', barcode: '8964200300011', name: 'Pampers Diapers Size 3 (36pc)', dept: 'baby', kind: 'std', price: 1650, tax: 'reduced', icon: '\u{1F37C}', stock: 60 },
  { sku: '8964200300099', barcode: '8964200300099', name: 'Cerelac Baby Cereal 175g', dept: 'baby', kind: 'std', price: 590, tax: 'reduced', icon: '\u{1F963}', stock: 80 },
  /* ---- PET ----
  { sku: '8964300400011', barcode: '8964300400011', name: 'Whiskas Adult Cat Food 1.2kg', dept: 'pet', kind: 'std', price: 1290, tax: 'standard', icon: '\u{1F431}', stock: 44 },
  { sku: '8964300400099', barcode: '8964300400099', name: 'Pedigree Dog Food 3kg', dept: 'pet', kind: 'std', price: 2450, tax: 'standard', icon: '\u{1F436}', stock: 26 },
  */
  // ---- BEAUTY ----
  { sku: '8964400500011', barcode: '8964400500011', name: "L'Oreal Paris Shampoo 360ml", dept: 'beauty', kind: 'std', price: 890, tax: 'standard', icon: '\u{1F9F4}', stock: 70 },
  { sku: '8964400500099', barcode: '8964400500099', name: 'Maybelline Fit Me Foundation', dept: 'beauty', kind: 'std', price: 2100, tax: 'standard', icon: '\u{1F484}', stock: 35 },
  { sku: '8964400500155', barcode: '8964400500155', name: 'So-Sweet House Fragrance 100ml', dept: 'beauty', kind: 'std', price: 1750, tax: 'standard', icon: '\u{1F338}', stock: 50 },
  // ---- PHARMACY & MEDICINE ----
  { sku: 'PHARM-PAN-500', barcode: '8964800900011', name: 'Panadol Advance 500mg (Box of 100)', dept: 'pharmacy', kind: 'std', price: 350, tax: 'standard', icon: '\u{1F48A}', stock: 120 },
  { sku: '8964800900028', barcode: '8964800900028', name: 'Brufen Syrup 100ml', dept: 'pharmacy', kind: 'std', price: 145, tax: 'standard', icon: '\u{1F37C}', stock: 85 },
  { sku: '8964800900035', barcode: '8964800900035', name: 'Pyodine Antiseptic Solution 60ml', dept: 'pharmacy', kind: 'std', price: 180, tax: 'standard', icon: '\u{1F9FC}', stock: 90 },
  { sku: '8964800900042', barcode: '8964800900042', name: 'Surbex-Z Multivitamin Tablets (30s)', dept: 'pharmacy', kind: 'std', price: 420, tax: 'standard', icon: '\u{1F48A}', stock: 65 },
  { sku: '8964800900059', barcode: '8964800900059', name: 'Digital Fever Thermometer', dept: 'pharmacy', kind: 'std', price: 650, tax: 'standard', icon: '\u{1F321}\u{FE0F}', stock: 40 },
  { sku: '8964800900066', barcode: '8964800900066', name: 'First Aid Bandages (Pack of 20)', dept: 'pharmacy', kind: 'std', price: 120, tax: 'standard', icon: '\u{1FA79}', stock: 150 },
  { sku: '8964800900073', barcode: '8964800900073', name: 'Strepsils Honey & Lemon (24s)', dept: 'pharmacy', kind: 'std', price: 280, tax: 'standard', icon: '\u{1F36C}', stock: 110 },
  { sku: '8964800900080', barcode: '8964800900080', name: 'Arsyl Cough Syrup 120ml', dept: 'pharmacy', kind: 'std', price: 195, tax: 'standard', icon: '\u{1F95B}', stock: 75 },
  /* ---- APPAREL / VARIANT (FR3 - size/colour matrix) ----
  {
    sku: 'APP-TH-POLO', barcode: '', name: 'Tommy Hilfiger Polo Shirt', dept: 'apparel', kind: 'variant', price: 6500, tax: 'standard', icon: '\u{1F455}', brand: 'Tommy Hilfiger',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'], colors: ['Navy', 'White', 'Red'],
    variantStock: { 'Navy-S': 4, 'Navy-M': 6, 'Navy-L': 3, 'Navy-XL': 0, 'Navy-XXL': 2, 'White-S': 5, 'White-M': 0, 'White-L': 4, 'White-XL': 3, 'White-XXL': 1, 'Red-S': 0, 'Red-M': 2, 'Red-L': 2, 'Red-XL': 0, 'Red-XXL': 0 }
  },
  {
    sku: 'APP-LC-TEE', barcode: '', name: 'Lacoste Classic Tee', dept: 'apparel', kind: 'variant', price: 5200, tax: 'standard', icon: '\u{1F455}', brand: 'Lacoste',
    sizes: ['S', 'M', 'L', 'XL'], colors: ['Black', 'White', 'Green'],
    variantStock: { 'Black-S': 3, 'Black-M': 5, 'Black-L': 2, 'Black-XL': 0, 'White-S': 4, 'White-M': 4, 'White-L': 0, 'White-XL': 2, 'Green-S': 1, 'Green-M': 0, 'Green-L': 3, 'Green-XL': 1 }
  },
  {
    sku: 'APP-CK-JEAN', barcode: '', name: 'Calvin Klein Slim Jeans', dept: 'apparel', kind: 'variant', price: 8900, tax: 'standard', icon: '\u{1F456}', brand: 'Calvin Klein',
    sizes: ['30', '32', '34', '36', '38'], colors: ['Indigo', 'Black'],
    variantStock: { 'Indigo-30': 2, 'Indigo-32': 5, 'Indigo-34': 4, 'Indigo-36': 2, 'Indigo-38': 0, 'Black-30': 0, 'Black-32': 3, 'Black-34': 3, 'Black-36': 1, 'Black-38': 1 }
  },
  {
    sku: 'APP-LADIES-KURTA', barcode: '', name: "Ladies Embroidered Kurta", dept: 'apparel', kind: 'variant', price: 3200, tax: 'standard', icon: '\u{1F457}', brand: "So-Sweet Label",
    sizes: ['S', 'M', 'L', 'XL'], colors: ['Maroon', 'Mustard', 'Teal'],
    variantStock: { 'Maroon-S': 6, 'Maroon-M': 8, 'Maroon-L': 4, 'Maroon-XL': 2, 'Mustard-S': 3, 'Mustard-M': 0, 'Mustard-L': 5, 'Mustard-XL': 1, 'Teal-S': 4, 'Teal-M': 4, 'Teal-L': 0, 'Teal-XL': 0 }
  },
  {
    sku: 'APP-KIDS-SET', barcode: '', name: 'Kids Nightwear Set', dept: 'apparel', kind: 'variant', price: 1450, tax: 'standard', icon: '\u{1F9F8}', brand: "So-Sweet Kids",
    sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y'], colors: ['Blue', 'Pink'],
    variantStock: { 'Blue-2-3Y': 5, 'Blue-4-5Y': 5, 'Blue-6-7Y': 3, 'Blue-8-9Y': 0, 'Pink-2-3Y': 4, 'Pink-4-5Y': 0, 'Pink-6-7Y': 4, 'Pink-8-9Y': 2 }
  },
  {
    sku: 'APP-SHOES-01', barcode: '', name: "Men's Casual Sneakers", dept: 'apparel', kind: 'variant', price: 5400, tax: 'standard', icon: '\u{1F45F}', brand: 'So-Sweet Footwear',
    sizes: ['40', '41', '42', '43', '44'], colors: ['White', 'Black'],
    variantStock: { 'White-40': 2, 'White-41': 3, 'White-42': 4, 'White-43': 2, 'White-44': 0, 'Black-40': 1, 'Black-41': 0, 'Black-42': 3, 'Black-43': 2, 'Black-44': 1 }
  },
  // ---- ELECTRONICS / SERIAL (FR4 - IMEI capture, warranty) ----
  {
    sku: 'ELE-IPH-15', barcode: '8964500600011', name: 'iPhone 15 128GB', dept: 'electronics', kind: 'serial', price: 289000, tax: 'standard', icon: '\u{1F4F1}', warrantyMonths: 12, stock: 6,
    serials: ['IMEI35012409876541', 'IMEI35012409876542', 'IMEI35012409876543', 'IMEI35012409876544', 'IMEI35012409876545', 'IMEI35012409876546']
  },
  {
    sku: 'ELE-MBA-M2', barcode: '8964500600028', name: 'MacBook Air M2 256GB', dept: 'electronics', kind: 'serial', price: 398000, tax: 'standard', icon: '\u{1F4BB}', warrantyMonths: 12, stock: 3,
    serials: ['SNMBA0001', 'SNMBA0002', 'SNMBA0003']
  },
  {
    sku: 'ELE-IPAD-10', barcode: '8964500600035', name: 'iPad 10th Gen 64GB', dept: 'electronics', kind: 'serial', price: 129000, tax: 'standard', icon: '\u{1F4F1}', warrantyMonths: 12, stock: 5,
    serials: ['SNIPAD001', 'SNIPAD002', 'SNIPAD003', 'SNIPAD004', 'SNIPAD005']
  },
  {
    sku: 'ELE-AIRP-PRO', barcode: '8964500600042', name: 'AirPods Pro 2', dept: 'electronics', kind: 'serial', price: 74000, tax: 'standard', icon: '\u{1F3A7}', warrantyMonths: 12, stock: 9,
    serials: ['SNAIRP001', 'SNAIRP002', 'SNAIRP003', 'SNAIRP004', 'SNAIRP005', 'SNAIRP006', 'SNAIRP007', 'SNAIRP008', 'SNAIRP009']
  },
  {
    sku: 'ELE-SAMS-TV', barcode: '8964500600059', name: 'Samsung 55" 4K Smart TV', dept: 'electronics', kind: 'serial', price: 165000, tax: 'standard', icon: '\u{1F4FA}', warrantyMonths: 24, stock: 4,
    serials: ['SNTV0001', 'SNTV0002', 'SNTV0003', 'SNTV0004']
  },
  { sku: '8964500601000', barcode: '8964500601000', name: 'Anker Charging Cable 1m', dept: 'electronics', kind: 'std', price: 1200, tax: 'standard', icon: '\u{1F50C}', stock: 80 },
  { sku: '8964500601100', barcode: '8964500601100', name: 'Mobile Phone Case (Universal)', dept: 'electronics', kind: 'std', price: 800, tax: 'standard', icon: '\u{1F4F1}', stock: 150 },
  // ---- HOME & LIVING ----
  { sku: '8964600700011', barcode: '8964600700011', name: 'Ceramic Dinner Set 24pc', dept: 'home', kind: 'std', price: 6900, tax: 'standard', icon: '\u{1F37D}\u{FE0F}', stock: 20 },
  { sku: '8964600700099', barcode: '8964600700099', name: 'Non-Stick Cookware Set 5pc', dept: 'home', kind: 'std', price: 8500, tax: 'standard', icon: '\u{1F373}', stock: 14 },
  { sku: '8964600700155', barcode: '8964600700155', name: 'Cotton Bedsheet Set (King)', dept: 'home', kind: 'std', price: 3400, tax: 'standard', icon: '\u{1F6CF}\u{FE0F}', stock: 32 },
  */
  // ---- TOYS ----
  { sku: '8964700800011', barcode: '8964700800011', name: 'Remote Control Car', dept: 'toys', kind: 'std', price: 2600, tax: 'standard', icon: '\u{1F697}', stock: 28 },
  { sku: '8964700800099', barcode: '8964700800099', name: 'Building Blocks Set 120pc', dept: 'toys', kind: 'std', price: 1850, tax: 'standard', icon: '\u{1F9F1}', stock: 40 },
];
