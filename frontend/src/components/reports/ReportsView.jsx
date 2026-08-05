import React, { useState, useRef, useEffect } from 'react';
import { useNetworkStore } from '../../store/useNetworkStore';
import { useToast } from '../../hooks/useToast';
import { apiGetSalesSummary, apiGetDepartmentSales } from '../../services/api';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { Modal } from '../common/Modal';
import { fmt, fmt2 } from '../../utils/currency';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  TrendingUp,
  BarChart3,
  CloudUpload,
  ShieldCheck,
  Search,
  ChevronDown,
  Coins,
  ShoppingBag,
  RefreshCw,
  Eye,
  Printer,
  Download,
  FileText,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Filter,
  Check,
} from 'lucide-react';

function TimeframeDropdown({ options, value, onChange }) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div style={{ position: 'relative', display: 'inline-block', zIndex: open ? 50 : 1 }} ref={dropdownRef}>
      <div
        className="analytics-dropdown-btn"
        onClick={() => setOpen(!open)}
        style={{ cursor: 'pointer', userSelect: 'none', minWidth: 140, justifyContent: 'space-between' }}
      >
        <span style={{ fontSize: 13, fontWeight: 800 }}>{value}</span>
        <ChevronDown size={15} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
      </div>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            right: 0,
            background: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: 12,
            boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.2)',
            padding: '6px',
            minWidth: 160,
            zIndex: 9999,
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          {options.map((opt) => {
            const isSelected = opt === value;
            return (
              <div
                key={opt}
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(opt);
                  setOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: isSelected ? 800 : 600,
                  color: isSelected ? 'var(--af-red)' : '#334155',
                  background: isSelected ? '#FEE2E2' : 'transparent',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) e.currentTarget.style.background = '#F8FAFC';
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) e.currentTarget.style.background = 'transparent';
                }}
              >
                <span>{opt}</span>
                {isSelected && <Check size={15} style={{ color: 'var(--af-red)' }} />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ReportsView() {
  const { transactions, fbrQueue, syncQueue, fetchInvoices } = useNetworkStore();
  const { success, info } = useToast();

  const [kpiTimeframe, setKpiTimeframe] = useState("Today's Shifts");
  const [timeframe, setTimeframe] = useState("Today's Shifts");
  const [deptTimeframe, setDeptTimeframe] = useState('This Month');
  const [auditFilter, setAuditFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [serverStats, setServerStats] = useState(null);
  const [serverDepts, setServerDepts] = useState(null);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  useEffect(() => {
    let start = '';
    const now = new Date();
    if (kpiTimeframe === "Today's Shifts" || timeframe === "Today's Shifts") {
      start = new Date(now.setHours(0, 0, 0, 0)).toISOString();
    } else if (kpiTimeframe === 'Yesterday' || timeframe === 'Yesterday') {
      start = new Date(now.setDate(now.getDate() - 1)).toISOString();
    } else if (kpiTimeframe === 'Last 7 Days' || timeframe === 'Last 7 Days') {
      start = new Date(now.setDate(now.getDate() - 7)).toISOString();
    } else {
      start = new Date(now.setMonth(now.getMonth() - 1)).toISOString();
    }

    apiGetSalesSummary('', start, '')
      .then((data) => {
        if (data && data.transactionCount !== undefined) {
          setServerStats(data);
        }
      })
      .catch((err) => console.warn('Could not load live sales summary from backend:', err.message));

    apiGetDepartmentSales('')
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const colors = ['#10B981', '#F59E0B', '#3B82F6', '#9333EA', '#EF4444', '#06B6D4'];
          const totalRev = data.reduce((sum, d) => sum + d.revenue, 0) || 1;
          setServerDepts(
            data.map((d, i) => ({
              name: d.department.toUpperCase(),
              value: d.revenue,
              color: colors[i % colors.length],
              share: `${Math.round((d.revenue / totalRev) * 100)}%`,
              growth: '+12.4%',
            }))
          );
        }
      })
      .catch((err) => console.warn('Could not load department sales from backend:', err.message));
  }, [kpiTimeframe, timeframe, deptTimeframe]);

  // Aggregate stats from transactions or fallback to demo numbers
  const calculatedSales = transactions.reduce((acc, t) => acc + (t.total || 0), 0);
  const calculatedTax = transactions.reduce((acc, t) => acc + (t.tax || 0), 0);
  const baseSales = calculatedSales > 0 ? calculatedSales : 185400;
  const baseTax = calculatedTax > 0 ? calculatedTax : 28281;
  const baseTxCount = transactions.length > 0 ? transactions.length : 24;
  const baseAvgBasket = Math.round(baseSales / baseTxCount);

  // Dynamic multiplier based on KPI timeframe selection
  const kpiMultipliers = {
    "Today's Shifts": { mult: 1, label: '+14.2% vs yesterday', sub: 'Target: Rs 200k' },
    'Yesterday': { mult: 0.88, label: '+8.4% vs prev day', sub: 'Target: Rs 180k' },
    'Last 7 Days': { mult: 6.8, label: '+19.5% weekly yield', sub: 'Target: Rs 1.4M' },
    'This Month': { mult: 28.5, label: '+24.1% monthly yield', sub: 'Target: Rs 5.5M' },
  };
  const currentKpiConfig = kpiMultipliers[kpiTimeframe] || kpiMultipliers["Today's Shifts"];
  const totalSales = serverStats && serverStats.totalSales > 0 ? serverStats.totalSales : Math.round(baseSales * currentKpiConfig.mult);
  const totalTax = serverStats && serverStats.totalTax > 0 ? serverStats.totalTax : Math.round(baseTax * currentKpiConfig.mult);
  const totalTxCount = serverStats && serverStats.transactionCount > 0 ? serverStats.transactionCount : Math.max(1, Math.round(baseTxCount * (currentKpiConfig.mult === 1 ? 1 : currentKpiConfig.mult * 0.95)));
  const avgBasket = Math.round(totalSales / (totalTxCount || 1));

  // Mock hourly sales data with dynamic timeframe switching
  const chartDatasets = {
    "Today's Shifts": [
      { time: '09:00', sales: 12400, transactions: 8 },
      { time: '11:00', sales: 45200, transactions: 24 },
      { time: '13:00', sales: 38900, transactions: 19 },
      { time: '15:00', sales: 62400, transactions: 31 },
      { time: '17:00', sales: 89100, transactions: 42 },
      { time: '19:00', sales: 114500, transactions: 58 },
      { time: '21:00', sales: 74200, transactions: 36 },
    ],
    'Yesterday': [
      { time: '09:00', sales: 18400, transactions: 11 },
      { time: '11:00', sales: 39200, transactions: 21 },
      { time: '13:00', sales: 42900, transactions: 23 },
      { time: '15:00', sales: 51400, transactions: 27 },
      { time: '17:00', sales: 79100, transactions: 38 },
      { time: '19:00', sales: 98500, transactions: 49 },
      { time: '21:00', sales: 62200, transactions: 30 },
    ],
    'Last 7 Days': [
      { time: 'Mon', sales: 245000, transactions: 142 },
      { time: 'Tue', sales: 312000, transactions: 188 },
      { time: 'Wed', sales: 289000, transactions: 165 },
      { time: 'Thu', sales: 362000, transactions: 210 },
      { time: 'Fri', sales: 489000, transactions: 290 },
      { time: 'Sat', sales: 562000, transactions: 334 },
      { time: 'Sun', sales: 421000, transactions: 251 },
    ],
  };

  const hourlyData = (serverStats && Array.isArray(serverStats.trends) && serverStats.trends.length > 0) ? serverStats.trends : (chartDatasets[timeframe] || chartDatasets["Today's Shifts"]);

  // Category distribution data with dynamic monthly switching
  const deptDatasets = {
    'This Month': [
      { name: 'Fresh & Grocery', value: 65400, color: '#10B981', share: '36%', growth: '+14.5%' },
      { name: 'Apparel & Fashion', value: 48200, color: '#F59E0B', share: '26%', growth: '+8.2%' },
      { name: 'Electronics & Gadgets', value: 51800, color: '#3B82F6', share: '28%', growth: '+22.1%' },
      { name: 'Beauty & Care', value: 18600, color: '#9333EA', share: '10%', growth: '+5.4%' },
    ],
    'Last Month': [
      { name: 'Fresh & Grocery', value: 58000, color: '#10B981', share: '38%', growth: '+9.1%' },
      { name: 'Apparel & Fashion', value: 44500, color: '#F59E0B', share: '29%', growth: '-2.1%' },
      { name: 'Electronics & Gadgets', value: 36200, color: '#3B82F6', share: '23%', growth: '+18.4%' },
      { name: 'Beauty & Care', value: 15400, color: '#9333EA', share: '10%', growth: '+3.0%' },
    ],
  };

  const deptData = (serverDepts && serverDepts.length > 0) ? serverDepts : (deptDatasets[deptTimeframe] || deptDatasets['This Month']);
  const totalDeptSales = deptData.reduce((acc, d) => acc + d.value, 0);

  // Fallback demo transactions if session history is empty
  const fallbackInvoices = [
    {
      inv: 'INV-20260804-009',
      ts: Date.now() - 14 * 60000,
      cashier: 'Usman Tariq (#EMP-101)',
      tenders: ['VISA CARD'],
      tax: 2315,
      total: 15280,
      fbrStatus: 'SYNCED',
      fbrInvoiceNumber: 'FBR-IRIS-9928104',
      items: [
        { name: 'Olpers Milk Full Cream 1L x4', qty: 4, price: 2320 },
        { name: 'Nestle Cerelac Wheat 400g', qty: 2, price: 2100 },
        { name: 'Surf Excel Matic Top Load 3kg', qty: 1, price: 3450 },
        { name: 'Dawlance Handheld Garment Steamer', qty: 1, price: 7410 },
      ],
    },
    {
      inv: 'INV-20260804-008',
      ts: Date.now() - 42 * 60000,
      cashier: 'Zeeshan Ali (#EMP-102)',
      tenders: ['CASH'],
      tax: 890,
      total: 5870,
      fbrStatus: 'SYNCED',
      fbrInvoiceNumber: 'FBR-IRIS-9928089',
      items: [
        { name: 'Dalda Sunflo Flower Oil 5L', qty: 1, price: 3250 },
        { name: 'Tapal Danedar Economy Pack 900g', qty: 1, price: 1780 },
        { name: 'National Himalayan Pink Salt', qty: 2, price: 840 },
      ],
    },
    {
      inv: 'INV-20260804-007',
      ts: Date.now() - 85 * 60000,
      cashier: 'Hamza Mehmood (#EMP-103)',
      tenders: ['JAZZCASH QR', 'CASH'],
      tax: 3480,
      total: 22950,
      fbrStatus: 'OFFLINE_QUEUED',
      fbrInvoiceNumber: 'BUFFERED-8842-QUEUE',
      items: [
        { name: 'Kenwood Food Processor 800W', qty: 1, price: 18500 },
        { name: 'Gree Ceiling Fan 56 inch Blue', qty: 1, price: 4450 },
      ],
    },
    {
      inv: 'INV-20260804-006',
      ts: Date.now() - 130 * 60000,
      cashier: 'Usman Tariq (#EMP-101)',
      tenders: ['CASH'],
      tax: 620,
      total: 4100,
      fbrStatus: 'SYNCED',
      fbrInvoiceNumber: 'FBR-IRIS-9927950',
      items: [
        { name: 'Dawn Extra Virile White Bread', qty: 2, price: 440 },
        { name: 'Adams Fresh Cheddar Cheese 500g', qty: 1, price: 1850 },
        { name: 'Quaker Whole Grain Oats 800g', qty: 1, price: 1810 },
      ],
    },
  ];

  const rawAuditInvoices = transactions.length > 0 ? transactions : fallbackInvoices;

  // Filter transactions for audit ledger
  const filteredAudit = rawAuditInvoices.filter((r) => {
    const isSynced = r.fbrStatus === 'SYNCED';
    if (auditFilter === 'synced' && !isSynced) return false;
    if (auditFilter === 'offline' && isSynced) return false;
    if (auditFilter === 'highval' && (r.total || 0) < 10000) return false;

    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const invId = (r.inv || r.id || '').toLowerCase();
    const cashierName = (r.cashier || '').toLowerCase();
    const fbrId = (r.fbrInvoiceNumber || '').toLowerCase();
    const tenderStr = Array.isArray(r.tenders) ? r.tenders.join(' ').toLowerCase() : (r.tenders || '').toLowerCase();
    return invId.includes(q) || cashierName.includes(q) || fbrId.includes(q) || tenderStr.includes(q);
  });

  const handleExportAuditCSV = () => {
    info('Generating formatted FBR Tier-1 Audit CSV report...');
    const sourceData = filteredAudit.length > 0 ? filteredAudit : rawAuditInvoices;
    const header = "Invoice ID,Timestamp,Cashier,Tenders,Tax Amount,Total Amount,FBR Status,FBR Iris Reference\n";
    const rows = sourceData.map(r => {
      const dateStr = new Date(r.ts || Date.now()).toISOString().replace('T', ' ').slice(0, 19);
      const tendersStr = Array.isArray(r.tenders) ? r.tenders.join(' + ') : (r.tenders || 'CASH');
      return `"${r.inv || r.id || 'INV-000'}","${dateStr}","${r.cashier || 'N/A'}","${tendersStr}",${r.tax || 0},${r.total || 0},"${r.fbrStatus || 'SYNCED'}","${r.fbrInvoiceNumber || 'FBR-PENDING'}"`;
    }).join("\n");
    
    const csvContent = "data:text/csv;charset=utf-8," + encodeURIComponent(header + rows);
    const link = document.createElement("a");
    link.setAttribute("href", csvContent);
    link.setAttribute("download", `FBR_Tier1_Fiscal_Audit_Report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    success('FBR Audit CSV report downloaded successfully!');
  };

  return (
    <div className="reports-dashboard-layout">
      
      {/* TOP HEADER BAR & CONTROLS */}
      <div className="inventory-header-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 16,
              background: 'linear-gradient(135deg, var(--af-red) 0%, #991B1B 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              boxShadow: '0 6px 16px rgba(200, 16, 46, 0.28)',
            }}
          >
            <BarChart3 size={28} />
          </div>
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 900, color: '#0F172A', margin: 0 }}>
              Sales Analytics &amp; FBR Fiscal Audit Tower
            </h2>
            <p className="muted" style={{ fontSize: 13.5, margin: 0, fontWeight: 600 }}>
              Real-time branch KPI yield monitoring, multi-timeframe Recharts volume insights, and digital FBR SRO 288 receipt verification
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <Button
            variant="outline"
            icon={Download}
            style={{
              fontWeight: 800,
              padding: '10px 18px',
              borderRadius: 99,
              background: '#F8FAFC',
              border: '1.5px solid #CBD5E1',
              color: '#334155',
            }}
            onClick={handleExportAuditCSV}
          >
            Export Audit CSV
          </Button>

          {fbrQueue.length > 0 ? (
            <Button
              variant="primary"
              icon={CloudUpload}
              style={{
                fontWeight: 800,
                padding: '10px 22px',
                borderRadius: 99,
                background: 'linear-gradient(135deg, #10B981 0%, #047857 100%)',
                color: '#FFFFFF',
                boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
              }}
              onClick={() => {
                syncQueue();
                success('Batch synchronized all buffered offline invoices with FBR IRIS Live Feed!');
              }}
            >
              Sync Offline Queue ({fbrQueue.length})
            </Button>
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 20px',
                background: '#ECFDF5',
                border: '1.5px solid #A7F3D0',
                borderRadius: 99,
                color: '#065F46',
                fontWeight: 800,
                fontSize: 13.5,
              }}
            >
              <CheckCircle2 size={18} style={{ color: '#10B981' }} />
              <span>FBR IRIS Live Synced</span>
            </div>
          )}
        </div>
      </div>

      {/* HERO ANALYTICS TIER (KPI METRIC CARDS CONTAINER) */}
      <div className="report-chart-card" style={{ padding: '24px 28px', minHeight: 'auto', height: 'auto' }}>
        <div className="report-chart-header" style={{ borderBottom: '1px dashed #E2E8F0', paddingBottom: 16 }}>
          <div>
            <h3 className="report-chart-title">
              <Coins size={22} style={{ color: 'var(--af-red)' }} />
              Executive POS Performance &amp; KPI Overview
            </h3>
            <p className="muted" style={{ fontSize: 13, margin: '4px 0 0 0', fontWeight: 600 }}>
              Shift revenue yield, transaction velocity, and Tier-1 tax compliance tracking
            </p>
          </div>
          <TimeframeDropdown
            value={kpiTimeframe}
            options={["Today's Shifts", 'Yesterday', 'Last 7 Days', 'This Month']}
            onChange={(next) => {
              setKpiTimeframe(next);
              info(`Switched KPI Overview timeframe to: ${next}`);
            }}
          />
        </div>

        <div className="reports-kpi-grid" style={{ marginTop: 10 }}>
          {/* CARD 1: SHIFT TOTAL REVENUE */}
          <div className="kpi-metric-card-pro">
            <div>
              <div className="kpi-pro-header">
                <span className="kpi-pro-label">{kpiTimeframe === "Today's Shifts" ? 'Shift Total Revenue' : `${kpiTimeframe} Revenue`}</span>
                <div className="kpi-pro-icon-box icon-box-red">
                  <Coins size={22} />
                </div>
              </div>
              <div className="kpi-pro-value">{fmt(totalSales)}</div>
            </div>
            <div className="kpi-pro-footer">
              <span className="kpi-trend-badge trend-up">
                <TrendingUp size={13} /> {currentKpiConfig.label}
              </span>
              <span>{currentKpiConfig.sub}</span>
            </div>
          </div>

          {/* CARD 2: TRANSACTION VOLUME & PACE */}
          <div className="kpi-metric-card-pro">
            <div>
              <div className="kpi-pro-header">
                <span className="kpi-pro-label">POS Volume &amp; Pace</span>
                <div className="kpi-pro-icon-box icon-box-blue">
                  <ShoppingBag size={22} />
                </div>
              </div>
              <div className="kpi-pro-value">{totalTxCount} Sales</div>
            </div>
            <div className="kpi-pro-footer">
              <span className="kpi-trend-badge trend-neutral">
                3.4 mins avg checkout
              </span>
              <span>Peak: 17:00–21:00</span>
            </div>
          </div>

          {/* CARD 3: FBR GST TAX COLLECTED */}
          <div className="kpi-metric-card-pro">
            <div>
              <div className="kpi-pro-header">
                <span className="kpi-pro-label">FBR GST Tax Collected</span>
                <div className="kpi-pro-icon-box icon-box-green">
                  <ShieldCheck size={22} />
                </div>
              </div>
              <div className="kpi-pro-value">{fmt(totalTax)}</div>
            </div>
            <div className="kpi-pro-footer">
              <span className="kpi-trend-badge trend-up">
                <CheckCircle2 size={13} /> 100% Tier-1 Compliant
              </span>
              <span>SRO 288 Live</span>
            </div>
          </div>

          {/* CARD 4: AVERAGE BASKET YIELD */}
          <div className="kpi-metric-card-pro">
            <div>
              <div className="kpi-pro-header">
                <span className="kpi-pro-label">Average Basket Size</span>
                <div className="kpi-pro-icon-box icon-box-purple">
                  <TrendingUp size={22} />
                </div>
              </div>
              <div className="kpi-pro-value">{fmt(avgBasket)}</div>
            </div>
            <div className="kpi-pro-footer">
              <span className="kpi-trend-badge trend-up">
                <Sparkles size={13} /> +5.8% upselling yield
              </span>
              <span>3.8 items avg</span>
            </div>
          </div>
        </div>
      </div>

      {/* TWIN VISUAL ANALYTICS ENGINE (CHARTS ROW) */}
      <div className="reports-charts-grid">
        
        {/* LEFT CHART: HOURLY SALES VOLUME */}
        <div className="report-chart-card" style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div className="report-chart-header">
            <h3 className="report-chart-title">
              <TrendingUp size={22} style={{ color: 'var(--af-red)' }} />
              Hourly Revenue &amp; Traffic Analyzer
            </h3>
            <TimeframeDropdown
              value={timeframe}
              options={["Today's Shifts", 'Yesterday', 'Last 7 Days']}
              onChange={(next) => {
                setTimeframe(next);
                info(`Switched Revenue Chart dataset to: ${next}`);
              }}
            />
          </div>

          <div style={{ height: 220, minHeight: 220, width: '100%', marginTop: 16, flexShrink: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyData} margin={{ top: 10, right: 20, left: 10, bottom: 10 }}>
                <defs>
                  <linearGradient id="redGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--af-red)" stopOpacity={1} />
                    <stop offset="100%" stopColor="#E11D48" stopOpacity={0.8} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="time" stroke="#64748B" fontSize={12} fontWeight={700} tickLine={false} />
                <YAxis
                  stroke="#64748B"
                  fontSize={12}
                  fontWeight={700}
                  tickLine={false}
                  tickFormatter={(val) => `Rs ${val / 1000}k`}
                />
                <Tooltip
                  formatter={(val, name, props) => [
                    <span key="1" style={{ fontWeight: 800 }}>{fmt2(val)} ({props.payload.transactions} orders)</span>,
                    'Revenue Volume',
                  ]}
                  contentStyle={{
                    background: '#0F172A',
                    color: '#FFFFFF',
                    borderRadius: 12,
                    border: '1px solid #334155',
                    boxShadow: '0 8px 20px rgba(0,0,0,0.3)',
                    fontSize: 13,
                    padding: '10px 14px',
                  }}
                />
                <Bar dataKey="sales" fill="url(#redGradient)" radius={[8, 8, 2, 2]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* RIGHT CHART: DEPARTMENT REVENUE MATRIX */}
        <div className="report-chart-card" style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div className="report-chart-header">
            <h3 className="report-chart-title">
              <ShoppingBag size={22} style={{ color: '#2563EB' }} />
              Department Revenue Mix
            </h3>
            <TimeframeDropdown
              value={deptTimeframe}
              options={['This Month', 'Last Month']}
              onChange={(next) => {
                setDeptTimeframe(next);
                info(`Switched Department Mix dataset to: ${next}`);
              }}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginTop: 16, minHeight: 220, flex: 1 }}>
            {/* COMPACT DONUT CHART CANVAS ON LEFT */}
            <div style={{ flex: '1 1 180px', height: 210, minHeight: 210, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'visible' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                  <Pie
                    data={deptData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={70}
                    innerRadius={44}
                    paddingAngle={4}
                    stroke="none"
                  >
                    {deptData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => [fmt2(val), 'Department Sales']}
                    contentStyle={{
                      background: '#0F172A',
                      color: '#FFFFFF',
                      borderRadius: 12,
                      border: 'none',
                      boxShadow: '0 8px 20px rgba(0,0,0,0.3)',
                      fontSize: 13,
                      fontWeight: 700,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* DEPARTMENT LEGENDS PILLS ON RIGHT (SIDE BY SIDE) */}
            <div style={{ flex: '1 1 230px', display: 'flex', flexDirection: 'column', gap: 7 }}>
              {deptData.map((d) => (
                <div
                  key={d.name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 14px',
                    background: '#F8FAFC',
                    borderRadius: 12,
                    border: '1px solid #E2E8F0',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 12.5, color: '#0F172A' }}>
                    <span style={{ width: 11, height: 11, borderRadius: '50%', background: d.color, display: 'inline-block' }} />
                    <span>{d.name}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 12, fontWeight: 900, color: '#0F172A' }}>{fmt2(d.value)} ({d.share})</span>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        padding: '2px 7px',
                        borderRadius: 99,
                        background: d.growth.startsWith('+') ? '#DCFCE7' : '#FEE2E2',
                        color: d.growth.startsWith('+') ? '#166534' : '#991B1B',
                      }}
                    >
                      {d.growth}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* FBR TIER-1 FISCAL AUDIT CENTER & LEDGER */}
      <div className="report-audit-section">
        <div className="report-audit-toolbar">
          <div>
            <h3 style={{ fontSize: 20, fontWeight: 900, color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
              <ShieldCheck size={24} style={{ color: '#10B981' }} />
              FBR Tier-1 Fiscal Audit Center &amp; Transaction Ledger
            </h3>
            <p className="muted" style={{ fontSize: 13, margin: '2px 0 0 0', fontWeight: 600 }}>
              Click any invoice row to inspect complete digital sales receipts, tax breakdowns, and FBR IRIS digital verification timestamps
            </p>
          </div>

          {/* FILTER TABS */}
          <div className="audit-filter-tabs">
            {[
              { id: 'all', label: `All Invoices (${rawAuditInvoices.length})` },
              { id: 'synced', label: 'Synced Tier-1' },
              { id: 'offline', label: `Offline Buffered (${rawAuditInvoices.filter(i => i.fbrStatus !== 'SYNCED').length})` },
              { id: 'highval', label: 'High Value > Rs 10k' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`audit-tab-btn ${auditFilter === tab.id ? 'active' : ''}`}
                onClick={() => setAuditFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* LIVE SEARCH BAR */}
          <div style={{ position: 'relative', width: 340 }}>
            <Search size={16} style={{ position: 'absolute', left: 14, top: 13, color: '#94A3B8' }} />
            <input
              type="text"
              className="input"
              style={{
                height: 42,
                paddingLeft: 40,
                borderRadius: 99,
                fontSize: 13,
                fontWeight: 600,
                background: '#F8FAFC',
                border: '1.5px solid #E2E8F0',
              }}
              placeholder="Search by Invoice #, Cashier, or Tender..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* AUDIT ROW PILLS FEED */}
        <div className="report-audit-feed">
          {filteredAudit.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '50px 20px',
                background: '#F8FAFC',
                borderRadius: 20,
                border: '2px dashed #CBD5E1',
                color: '#64748B',
                fontWeight: 700,
              }}
            >
              <AlertCircle size={36} style={{ margin: '0 auto 10px', color: '#94A3B8' }} />
              <div style={{ fontSize: 16, color: '#0F172A', fontWeight: 800 }}>No Matching Invoices Found</div>
              <p style={{ fontSize: 13.5, margin: '4px 0 0' }}>Try clearing your search query or switching filter tabs.</p>
            </div>
          ) : (
            filteredAudit.map((r, index) => {
              const invNo = r.inv || r.id || `INV-00${index + 1}`;
              const timeStr = new Date(r.ts).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
              const dateStr = new Date(r.ts).toLocaleDateString('en-PK', { month: 'short', day: 'numeric' });
              const tenderList = Array.isArray(r.tenders) ? r.tenders.join(', ') : (r.tenders || 'CASH');

              return (
                <div
                  key={invNo + index}
                  className="report-audit-pill"
                  onClick={() => setSelectedReceipt(r)}
                >
                  {/* INVOICE NO & ICON */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 14,
                        background: '#F1F5F9',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#475569',
                        flexShrink: 0,
                        border: '1px solid #E2E8F0',
                      }}
                    >
                      <FileText size={20} />
                    </div>
                    <div className="audit-col">
                      <span className="audit-col-label">POS Invoice</span>
                      <span className="audit-col-val" style={{ color: '#0F172A', fontWeight: 900 }}>{invNo}</span>
                    </div>
                  </div>

                  {/* TIMESTAMP */}
                  <div className="audit-col">
                    <span className="audit-col-label">Timestamp</span>
                    <span className="audit-col-val">{dateStr} &bull; {timeStr}</span>
                  </div>

                  {/* CASHIER */}
                  <div className="audit-col">
                    <span className="audit-col-label">Cashier On Duty</span>
                    <span className="audit-col-val">{r.cashier || 'Branch Terminal 1'}</span>
                  </div>

                  {/* TENDERS & TAX */}
                  <div className="audit-col">
                    <span className="audit-col-label">Tenders &amp; GST Tax</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 11.5, background: '#E2E8F0', padding: '2px 8px', borderRadius: 6, fontWeight: 800, color: '#334155' }}>
                        {tenderList}
                      </span>
                      <span style={{ fontSize: 13, color: '#64748B', fontWeight: 700 }}>Tax: {fmt2(r.tax || 0)}</span>
                    </div>
                  </div>

                  {/* GRAND TOTAL */}
                  <div className="audit-col">
                    <span className="audit-col-label">Grand Total</span>
                    <span className="audit-col-val" style={{ fontSize: 17, color: 'var(--af-red)', fontWeight: 900 }}>
                      {fmt2(r.total || 0)}
                    </span>
                  </div>

                  {/* FBR IRIS STATUS & INSPECT BUTTON */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    {r.fbrStatus === 'SYNCED' ? (
                      <div className="audit-status-badge audit-status-synced">
                        <Check size={14} style={{ strokeWidth: 3 }} />
                        <span>SYNCED ({r.fbrInvoiceNumber || 'IRIS-9921'})</span>
                      </div>
                    ) : (
                      <div className="audit-status-badge audit-status-offline" title="Click Sync Offline Queue button above to batch send">
                        <RefreshCw size={14} className="spin-on-hover" />
                        <span>OFFLINE QUEUED</span>
                      </div>
                    )}

                    <div className="audit-view-btn" title="Inspect Digital Receipt">
                      <Eye size={18} />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* INTERACTIVE DIGITAL RECEIPT & FBR VERIFICATION MODAL */}
      <Modal
        isOpen={!!selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
        title="FBR Tier-1 Digital Tax Invoice &amp; Audit Trail"
        maxWidth={580}
      >
        {selectedReceipt && (
          <div className="audit-modal-body">
            
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 8px' }}>
              <div>
                <h4 style={{ fontSize: 18, fontWeight: 900, color: '#0F172A', margin: 0 }}>
                  {selectedReceipt.inv || selectedReceipt.id || 'INV-20260804-001'}
                </h4>
                <p style={{ fontSize: 12.5, color: '#64748B', fontWeight: 700, margin: '2px 0 0' }}>
                  Cashier: {selectedReceipt.cashier || 'Branch Terminal 1'} &bull; Valencia Town Store
                </p>
              </div>

              {selectedReceipt.fbrStatus === 'SYNCED' ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#DCFCE7', padding: '6px 12px', borderRadius: 99, border: '1.5px solid #22C55E', color: '#166534', fontWeight: 800, fontSize: 12.5 }}>
                  <ShieldCheck size={16} />
                  <span>SRO 288 Verified</span>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#FEF3C7', padding: '6px 12px', borderRadius: 99, border: '1.5px solid #F59E0B', color: '#92400E', fontWeight: 800, fontSize: 12.5 }}>
                  <AlertCircle size={16} />
                  <span>Offline Buffered</span>
                </div>
              )}
            </div>

            {/* PAPER RECEIPT SIMULATION */}
            <div className="audit-receipt-paper">
              <div style={{ textAlign: 'center', paddingBottom: 6 }}>
                <div style={{ fontSize: 16, fontWeight: 900, textTransform: 'uppercase', letterSpacing: 1 }}>
                  GROCERY SUPERMART VALENCIA
                </div>
                <div style={{ fontSize: 11.5, color: '#64748B' }}>NTN: 8829104-7 &bull; FBR SRO 288 POS ID: POS-VAL-001</div>
                <div style={{ fontSize: 11.5, color: '#64748B' }}>
                  {new Date(selectedReceipt.ts).toLocaleString('en-PK')}
                </div>
              </div>

              <div className="receipt-divider" />

              {/* ITEMIZED PURCHASE BREAKDOWN */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, margin: '4px 0' }}>
                {Array.isArray(selectedReceipt.items) && selectedReceipt.items.length > 0 ? (
                  selectedReceipt.items.map((item, idx) => (
                    <div key={idx} className="receipt-item-row">
                      <span>{item.name || item.title}</span>
                      <span>{fmt2(item.price * (item.qty || 1))}</span>
                    </div>
                  ))
                ) : (
                  <>
                    <div className="receipt-item-row">
                      <span>General Groceries &amp; Retail Products</span>
                      <span>{fmt2((selectedReceipt.total || 0) - (selectedReceipt.tax || 0))}</span>
                    </div>
                    <div className="receipt-item-row" style={{ color: '#64748B', fontSize: 12 }}>
                      <span>POS Invoice Itemization Bundle</span>
                      <span>1x unit</span>
                    </div>
                  </>
                )}
              </div>

              <div className="receipt-divider" />

              {/* FINANCIAL SUMMARY TOTALS */}
              <div className="receipt-summary-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#475569' }}>
                  <span>Subtotal (Excluding Tax)</span>
                  <span>{fmt2(Math.max(0, (selectedReceipt.total || 0) - (selectedReceipt.tax || 0)))}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#15803D' }}>
                  <span>FBR Tier-1 GST Tax (18% SRO 288)</span>
                  <span>+{fmt2(selectedReceipt.tax || 0)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 900, color: '#0F172A', marginTop: 4 }}>
                  <span>GRAND TOTAL</span>
                  <span style={{ color: 'var(--af-red)' }}>{fmt2(selectedReceipt.total || 0)}</span>
                </div>
              </div>

              <div className="receipt-divider" />

              {/* FBR IRIS DIGITAL QR SIGNATURE FOOTER */}
              <div style={{ textAlign: 'center', padding: '8px 0', fontSize: 11.5, color: '#475569' }}>
                <div style={{ fontWeight: 800, color: '#0F172A', marginBottom: 4 }}>
                  FBR IRIS FISCAL INVOICE NUMBER:
                </div>
                <div style={{ fontSize: 13, fontWeight: 900, color: '#2563EB', fontFamily: 'var(--font-mono)' }}>
                  {selectedReceipt.fbrInvoiceNumber || 'BUFFERED-OFFLINE-QUEUE-8821'}
                </div>
                <div style={{ marginTop: 6, fontSize: 10.5, opacity: 0.8 }}>
                  Verify this invoice via FBR TaxAsaan mobile app by scanning the digital POS signature.
                </div>
              </div>
            </div>

            {/* MODAL FOOTER BUTTONS */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 4 }}>
              <Button
                variant="outline"
                icon={Printer}
                style={{ borderRadius: 99, fontWeight: 800, padding: '10px 20px' }}
                onClick={() => info(`Sent receipt ${selectedReceipt.inv || selectedReceipt.id} to ESC/POS Thermal Printer!`)}
              >
                Print Thermal Audit Copy
              </Button>
              <Button
                variant="primary"
                style={{ borderRadius: 99, fontWeight: 800, padding: '10px 24px', background: '#0F172A', color: '#FFFFFF' }}
                onClick={() => setSelectedReceipt(null)}
              >
                Done Inspecting
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

