# Al-Fatah POS — React Conversion Guide

This folder is the suggested project scaffold for converting `alfatah-pos-prototype.html`
(the single-file HTML/JS prototype delivered alongside this structure) into a real React
application. The prototype is functionally complete against the BRD/PRD — use it as the
executable spec. Every screen, modal and business rule in the HTML file has a 1:1 home
below.

## Recommended stack
- **React 18** + **Vite** (fast dev server, easy to eject the CDN-free bundling the prototype uses)
- **React Router** for the view switch currently done by `goToView()`
- **Zustand** or **Redux Toolkit** for global state (`state = {...}` in the prototype maps
  directly onto a single store slice per domain — see `context/` below)
- **TypeScript** strongly recommended given the number of entities (Product, Invoice,
  Order, Employee, Branch, Customer) — the prototype's object shapes are the schema draft
- **react-i18next** for the EN/UR toggle (`t()` helper + `[data-lang-en]/[data-lang-ur]`
  spans in the prototype map to translation keys)
- **qrcode.react** or **react-qr-code** to replace the demo `pseudoQR()` canvas renderer
  with a real, scannable FBR QR code once the FBR API payload format is finalized

## Folder structure

```
alfatah-pos-react/
├─ public/
│  └─ index.html
├─ src/
│  ├─ assets/
│  │  ├─ brand/            # Al-Fatah logo, wordmark, favicon pulled from alfatah.pk
│  │  └─ icons/            # Department & tender-type icon set (replace emoji placeholders)
│  ├─ components/
│  │  ├─ common/           # Modal, Toast, Badge, Button, DataTable, Seg(mented control),
│  │  │                    # KpiCard, Chip, Stepper — generic UI primitives used everywhere
│  │  ├─ checkout/
│  │  │  ├─ ScanBar.jsx           # scan/search input + manual SKU entry (FR1, FR5)
│  │  │  ├─ DepartmentTabs.jsx    # dept filter chips
│  │  │  ├─ ProductGrid.jsx / ProductCard.jsx
│  │  │  ├─ ScaleModal.jsx        # weighed item flow (FR2)
│  │  │  ├─ VariantModal.jsx      # apparel size/colour matrix (FR3)
│  │  │  ├─ SerialModal.jsx       # electronics IMEI capture (FR4)
│  │  │  ├─ CartPanel.jsx / CartLine.jsx
│  │  │  ├─ CustomerAttachModal.jsx
│  │  │  ├─ DiscountModal.jsx / CouponModal.jsx
│  │  │  ├─ HoldRecallModal.jsx
│  │  │  └─ TotalsBox.jsx
│  │  ├─ payment/
│  │  │  ├─ TenderGrid.jsx        # cash/card/JazzCash/EasyPaisa/gift card/COD (FR6)
│  │  │  ├─ CashKeypad.jsx
│  │  │  ├─ WalletPanel.jsx       # card/wallet "approve" simulation → real gateway SDK later
│  │  │  ├─ SplitTenderPanel.jsx
│  │  │  ├─ LoyaltyRedeem.jsx
│  │  │  ├─ PaymentSummary.jsx
│  │  │  └─ Receipt.jsx           # printable receipt + FBR QR (FR7, FR11)
│  │  ├─ orders/
│  │  │  ├─ OrderChannelTabs.jsx  # delivery vs click-and-collect (FR14, FR15)
│  │  │  ├─ OrderCard.jsx
│  │  │  └─ OrderStepper.jsx      # placed → picked → ready → completed (FR18)
│  │  ├─ inventory/
│  │  │  ├─ InventoryTable.jsx    # FR19–FR25
│  │  │  ├─ VariantMatrixModal.jsx
│  │  │  └─ PurchaseOrderModal.jsx
│  │  ├─ customers/
│  │  │  ├─ CustomerTable.jsx
│  │  │  ├─ CustomerDetail.jsx    # loyalty, gift card, warranty history (FR30–33)
│  │  │  └─ NewCustomerModal.jsx
│  │  ├─ reports/
│  │  │  ├─ KpiRow.jsx
│  │  │  ├─ DepartmentBarChart.jsx  # swap for a real chart lib (Recharts) in React
│  │  │  ├─ FbrComplianceTable.jsx  # FR44
│  │  │  └─ TransactionsTable.jsx
│  │  ├─ drawer/
│  │  │  └─ CashDrawerPanel.jsx    # open/close/drop/over-short (FR12)
│  │  └─ admin/
│  │     ├─ BranchesTable.jsx      # FR46–48
│  │     ├─ UsersRbacTable.jsx     # FR34–36
│  │     ├─ PromotionsPanel.jsx    # FR26–29
│  │     └─ AuditLogTable.jsx
│  ├─ layouts/
│  │  ├─ AppShell.jsx        # Topbar + Sidenav + <Outlet/>
│  │  └─ LoginLayout.jsx     # branch/register/employee/PIN screen
│  ├─ routes/
│  │  └─ index.jsx           # React Router route table (checkout/payment/receipt/orders/…)
│  ├─ context/  (or store/ if using Redux Toolkit)
│  │  ├─ SessionContext.jsx  # logged-in employee, branch, register
│  │  ├─ CartContext.jsx     # cart lines, discounts, customer, totals
│  │  ├─ CatalogContext.jsx  # products/departments (swap static array for API)
│  │  └─ NetworkContext.jsx  # online/offline + FBR queue simulation
│  ├─ data/
│  │  ├─ branches.js         # seed data — replace with /api/branches
│  │  ├─ employees.js
│  │  ├─ products.js
│  │  ├─ customers.js
│  │  └─ taxRates.js         # standard 18% / reduced / zero-rated table (FR13)
│  ├─ services/
│  │  ├─ fbrService.js       # real-time invoice transmission + offline queue/sync (FR7, FR8)
│  │  ├─ paymentGateway.js   # card/JazzCash/EasyPaisa processor integration (FR50, FR51)
│  │  ├─ inventoryService.js
│  │  ├─ loyaltyService.js
│  │  └─ shopifySync.js      # e-commerce inventory/order sync (FR52)
│  ├─ hooks/
│  │  ├─ useCartTotals.js    # subtotal/tax breakdown/grand total (mirrors cartGrandTotal())
│  │  ├─ useRbac.js          # role-gate helper (mirrors requireManagerApproval())
│  │  └─ useOfflineQueue.js
│  ├─ i18n/
│  │  ├─ en.json
│  │  └─ ur.json
│  ├─ utils/
│  │  ├─ currency.js         # fmt()/fmt2()
│  │  ├─ qrGenerator.js      # replace pseudoQR() with real QR lib
│  │  └─ auditLogger.js
│  ├─ styles/
│  │  └─ tokens.css          # port the :root CSS variables 1:1 from the prototype
│  ├─ App.jsx
│  └─ main.jsx
├─ package.json
└─ vite.config.js
```

## Mapping notes (prototype → React)

| Prototype concern | React equivalent |
|---|---|
| `state` global object | `CartContext` + `SessionContext` + `CatalogContext` (split by domain) |
| `renderX()` functions | Component render (JSX) — most map almost line-for-line |
| `openModal({...})` generic modal | `<Modal>` component + per-flow modal components, driven by a `useModal()` hook or a `modal` slice in context |
| `requireManagerApproval()` | `useRbac().requireApproval(action, cb)` hook, same PIN-check UX |
| `pseudoQR()` canvas hack | `react-qr-code` rendering the real FBR-signed payload |
| `logAudit()` | `auditLogger.js` writing to an `/api/audit` endpoint, still mirrored in `AuditLogTable` |
| In-memory `PRODUCTS`/`CUSTOMERS`/`BRANCHES` arrays | `data/*.js` seed files now, replaced by React Query/RTK Query calls to the real POS backend |
| CSS custom properties in `<style>` | `styles/tokens.css`, imported once in `main.jsx` |
| EN/UR `data-lang-en`/`data-lang-ur` spans | `react-i18next` `t('key')` calls against `i18n/en.json` / `ur.json` |

## Design tokens (from alfatah.pk)
```css
--af-red:      #C81D2A;  /* primary / signage red */
--af-red-dark: #8F1420;
--af-gold:     #C9A24B;  /* loyalty / premium accents */
--af-ink:      #171A20;  /* POS chrome, headings */
--af-charcoal: #20242C;  /* topbar / sidenav */
--af-cream:    #FAF8F4;  /* app background, receipt paper */
--af-green:    #1E8E5A;  /* success / in-stock / FBR OK */
--af-amber:    #B8790A;  /* warnings / low stock */
--af-blue:     #2461B8;  /* informational badges */
```

## What's already implemented in the HTML prototype (your executable spec)
See `FEATURE_MAP.md` for the full FR-number ↔ screen/flow cross-reference.
