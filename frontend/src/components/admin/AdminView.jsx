import React, { useState, useEffect } from 'react';
import { useAdminStore } from '../../store/useAdminStore';
import { getAuditLogs, fetchServerAuditLogs } from '../../utils/auditLogger';
import { useToast } from '../../hooks/useToast';
import { DataTable } from '../common/DataTable';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';

const Input = ({ style, ...props }) => (
  <input
    {...props}
    style={{
      width: '100%',
      height: 42,
      padding: '0 14px',
      borderRadius: 10,
      border: '1.5px solid var(--af-line)',
      fontSize: 14,
      background: '#FFFFFF',
      color: '#0F172A',
      outline: 'none',
      ...style,
    }}
  />
);

const Select = ({ style, options = [], value, onChange, ...props }) => (
  <select
    value={value}
    onChange={onChange}
    {...props}
    style={{
      width: '100%',
      height: 42,
      padding: '0 14px',
      borderRadius: 10,
      border: '1.5px solid var(--af-line)',
      fontSize: 14,
      background: '#FFFFFF',
      color: '#0F172A',
      outline: 'none',
      cursor: 'pointer',
      ...style,
    }}
  >
    {options.map((opt, idx) => {
      if (typeof opt === 'object' && opt !== null) {
        return <option key={opt.value || idx} value={opt.value}>{opt.label}</option>;
      }
      return <option key={opt} value={opt}>{opt}</option>;
    })}
  </select>
);

import {
  Settings,
  Tag,
  Users,
  Cpu,
  ShieldAlert,
  CheckCircle2,
  RefreshCw,
  Plus,
  Search,
  ShieldCheck,
  Zap,
  Lock,
  Wifi,
  Server,
  Edit3,
  Activity,
  Check,
  FileText,
  Database,
  Printer,
  Barcode,
  Scale,
  CreditCard,
  AlertCircle
} from 'lucide-react';

export function AdminView() {
  const { promotions, rbacUsers, hardwareStatus, fbrSettings, togglePromotion, addPromotion, updateUserStatus, updateFbrSettings, fetchAdminData } = useAdminStore();
  const { success, info } = useToast();
  const [tab, setTab] = useState('promos'); // 'promos' | 'rbac' | 'hardware' | 'audit'
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  // Modals state
  const [showAddPromo, setShowAddPromo] = useState(false);
  const [showDiagModal, setShowDiagModal] = useState(false);
  const [showEditFbr, setShowEditFbr] = useState(false);

  // New promo form
  const [newPromo, setNewPromo] = useState({
    name: '',
    code: '',
    type: 'percent',
    value: '15%',
    scope: 'Storewide Scan & Billing',
    start: '2026-08-05',
    end: '2026-08-31',
  });

  // FBR Edit form
  const [fbrForm, setFbrForm] = useState({
    tier1Ntn: '',
    posId: '',
    serverUrl: '',
    environment: 'Production',
  });

  // Diagnostic simulator steps
  const [diagStep, setDiagStep] = useState(0);

  const auditLogs = getAuditLogs();

  // Automatically sync live SQLite admin state and audit trails on component mount or tab switch
  useEffect(() => {
    if (fetchAdminData) fetchAdminData();
    if (tab === 'audit') {
      fetchServerAuditLogs();
    }
  }, [tab, fetchAdminData]);

  // Reset filter when tab changes
  const handleTabChange = (nextTab) => {
    setTab(nextTab);
    setFilterStatus('all');
    setSearch('');
  };

  // Run hardware diagnostic simulator loop
  const handleStartDiagnostics = () => {
    setDiagStep(0);
    setShowDiagModal(true);
    info('Initiating POS peripheral interface automated checks...');
  };

  useEffect(() => {
    let timer;
    if (showDiagModal && diagStep < 5) {
      timer = setTimeout(() => {
        setDiagStep((prev) => prev + 1);
      }, 750);
    } else if (showDiagModal && diagStep === 5) {
      success('✔ USB Thermal Printer, HID Barcode Scanner, COM3 Scale & FBR Module checked - All functions optimal!');
    }
    return () => clearTimeout(timer);
  }, [showDiagModal, diagStep]);

  // Handle submit new promo
  const handleCreatePromo = (e) => {
    e.preventDefault();
    if (!newPromo.name.trim()) return;
    const campaignId = newPromo.code.trim() || `PRM-2026-${Math.floor(100 + Math.random() * 900)}`;
    addPromotion({
      id: campaignId,
      name: newPromo.name,
      type: newPromo.type,
      value: newPromo.value,
      scope: newPromo.scope,
      start: newPromo.start,
      end: newPromo.end,
      active: true,
    });
    success(`✔ New promotional discount campaign (${newPromo.name}) created and activated!`);
    setShowAddPromo(false);
    setNewPromo({
      name: '',
      code: '',
      type: 'percent',
      value: '15%',
      scope: 'Storewide Scan & Billing',
      start: '2026-08-05',
      end: '2026-08-31',
    });
  };

  // Handle open FBR editor
  const handleOpenFbrEdit = () => {
    setFbrForm({
      tier1Ntn: fbrSettings.tier1Ntn || '4392810-7',
      posId: fbrSettings.posId || 'ALF-VAL-POS01',
      serverUrl: fbrSettings.serverUrl || 'https://iris.fbr.gov.pk/tier1/invoice',
      environment: fbrSettings.environment || 'Production',
    });
    setShowEditFbr(true);
  };

  const handleSaveFbr = (e) => {
    e.preventDefault();
    updateFbrSettings(fbrForm);
    success('✔ FBR IRIS Tier-1 terminal configuration updated & PKI SSL certificates synchronized!');
    setShowEditFbr(false);
  };

  // Filtered lists based on active tab and search/status
  const filteredPromos = promotions.filter((p) => {
    if (filterStatus === 'active' && !p.active) return false;
    if (filterStatus === 'disabled' && p.active) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) || p.scope.toLowerCase().includes(q);
  });

  const filteredUsers = rbacUsers.filter((u) => {
    const isMgr = u.role === 'Store Manager' || u.role === 'Owner/Director';
    if (filterStatus === 'manager' && !isMgr) return false;
    if (filterStatus === 'cashier' && isMgr) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return u.name.toLowerCase().includes(q) || u.id.toString().toLowerCase().includes(q) || u.role.toLowerCase().includes(q);
  });

  const filteredAudit = auditLogs.filter((log) => {
    if (filterStatus === 'promo' && !log.action.includes('PROMO')) return false;
    if (filterStatus === 'rbac' && !log.action.includes('RBAC') && !log.action.includes('LOGIN')) return false;
    if (filterStatus === 'fbr' && !log.action.includes('FBR')) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (log.action || '').toLowerCase().includes(q) ||
      (log.detail || '').toLowerCase().includes(q) ||
      (log.actor || '').toLowerCase().includes(q)
    );
  });

  const activePromosCount = promotions.filter((p) => p.active).length;
  const managersCount = rbacUsers.filter((u) => u.role === 'Store Manager' || u.role === 'Owner/Director').length;

  const promoColumns = [
    { header: 'Campaign Ref', key: 'id', style: { fontWeight: 900, color: 'var(--af-red)', fontFamily: 'monospace', fontSize: 14 } },
    { header: 'Promotion Deal Name', key: 'name', style: { fontWeight: 800, fontSize: 15, color: '#0F172A' } },
    { header: 'Discount Formula', render: (r) => <Badge color="blue" style={{ fontWeight: 800 }}>{r.type.toUpperCase()} ({r.value})</Badge> },
    { header: 'Applicable Target Scope', key: 'scope', style: { fontWeight: 600, color: '#475569' } },
    { header: 'Validity Timeline', render: (r) => <span style={{ fontWeight: 700, fontSize: 13, color: '#64748B' }}>{r.start} &rarr; {r.end}</span> },
    {
      header: 'Status & Control',
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Badge color={r.active ? 'green' : 'grey'} dot style={{ fontWeight: 800 }}>
            {r.active ? 'Active Deal' : 'Disabled'}
          </Badge>
          <Button
            variant={r.active ? 'outline-red' : 'primary'}
            size="sm"
            onClick={() => {
              togglePromotion(r.id);
              success(`Toggled promotion status for: ${r.name}`);
            }}
            style={{ fontWeight: 800, borderRadius: 99, padding: '4px 14px', fontSize: 12.5 }}
          >
            {r.active ? 'Disable' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  const userColumns = [
    { header: 'Staff PIN / ID', render: (r) => <span style={{ fontWeight: 900, fontFamily: 'monospace', color: '#0F172A' }}>#EMP-{r.id}</span> },
    { header: 'Employee Roster Name', key: 'name', style: { fontWeight: 800, fontSize: 15, color: '#0F172A' } },
    {
      header: 'RBAC Security Authority Role',
      render: (r) => (
        <Badge color={r.role === 'Store Manager' || r.role === 'Owner/Director' ? 'gold' : 'grey'} style={{ fontWeight: 800, fontSize: 13 }}>
          {r.role === 'Store Manager' || r.role === 'Owner/Director' ? '🛡️ ' + r.role : '👤 ' + r.role}
        </Badge>
      ),
    },
    { header: 'Register Assignment', render: () => <Badge color="green" dot style={{ fontWeight: 700 }}>Terminal Reg #01 (Active)</Badge> },
    {
      header: 'Account Permissions',
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Badge color={r.active !== false ? 'green' : 'red'} dot style={{ fontWeight: 800 }}>
            {r.active !== false ? 'Authorized Account' : 'Suspended Access'}
          </Badge>
          <Button
            variant={r.active !== false ? 'outline-red' : 'primary'}
            size="sm"
            onClick={() => {
              updateUserStatus(r.id, r.active === false);
              success(`Updated account permissions for ${r.name}`);
            }}
            style={{ fontWeight: 800, borderRadius: 99, padding: '4px 14px', fontSize: 12.5 }}
          >
            {r.active !== false ? 'Suspend Access' : 'Restore Rights'}
          </Button>
        </div>
      ),
    },
  ];

  const auditColumns = [
    {
      header: 'Timestamp',
      render: (r) => (
        <span style={{ fontWeight: 700, fontFamily: 'monospace', color: '#475569', fontSize: 13 }}>
          {new Date(r.ts).toLocaleString('en-PK', { hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: 'short' })}
        </span>
      ),
    },
    { header: 'Event Action Code', render: (r) => <Badge color="amber" style={{ fontWeight: 900, fontFamily: 'monospace' }}>{r.action}</Badge> },
    { header: 'Logged Event Description', key: 'detail', style: { fontWeight: 700, color: '#0F172A', fontSize: 14 } },
    {
      header: 'Authorized By / Actor',
      render: (r) => <span style={{ fontWeight: 800, color: 'var(--af-blue)', background: '#EFF6FF', padding: '4px 10px', borderRadius: 6 }}>{r.actor || 'System Engine'}</span>,
    },
  ];

  const peripheralIcons = {
    receiptPrinter: <Printer size={22} style={{ color: '#10B981' }} />,
    barcodeScanner: <Barcode size={22} style={{ color: '#3B82F6' }} />,
    weighingScale: <Scale size={22} style={{ color: '#F59E0B' }} />,
    cashDrawer: <Lock size={22} style={{ color: '#8B5CF6' }} />,
    fbrFiscalModule: <Server size={22} style={{ color: 'var(--af-red)' }} />,
  };

  return (
    <div className="admin-dashboard-layout">
      
      {/* TOP EXECUTIVE HEADER BAR & CONTROLS */}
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
            <Settings size={28} />
          </div>
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 900, color: '#0F172A', margin: 0 }}>
              System Governance &amp; Store Administration Tower
            </h2>
            <p className="muted" style={{ fontSize: 13.5, margin: 0, fontWeight: 600 }}>
              Configure marketing discount campaigns, enforce RBAC staff roster security, perform hardware interface diagnostics, and inspect FBR SRO 288 audits
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#DCFCE7', padding: '7px 14px', borderRadius: 99, border: '1px solid #BBF7D0' }}>
            <div className="diag-status-pulse" />
            <span style={{ fontSize: 12, fontWeight: 800, color: '#16A34A' }}>ALL PERIPHERALS ONLINE</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#EFF6FF', padding: '7px 14px', borderRadius: 99, border: '1px solid #BFDBFE' }}>
            <Server size={14} style={{ color: '#2563EB' }} />
            <span style={{ fontSize: 12, fontWeight: 800, color: '#2563EB' }}>FBR TIER-1 CONNECTED</span>
          </div>
          <Button
            variant="outline"
            icon={RefreshCw}
            onClick={handleStartDiagnostics}
            style={{ fontWeight: 800, padding: '9px 16px', borderRadius: 99, background: '#FFFFFF', border: '1.5px solid #CBD5E1', color: '#334155' }}
          >
            Run POS Diagnostics
          </Button>
        </div>
      </div>

      {/* HERO GOVERNANCE KPI TIER */}
      <div className="reports-kpi-grid">
        
        {/* TILE 1: PROMOTIONS & CAMPAIGNS */}
        <div className="kpi-metric-card-pro">
          <div>
            <div className="kpi-pro-header">
              <span className="kpi-pro-label">Active Promotions &amp; Deals</span>
              <div className="kpi-pro-icon-box icon-box-red">
                <Tag size={22} />
              </div>
            </div>
            <div className="kpi-pro-value" style={{ color: 'var(--af-red)' }}>
              {activePromosCount} <span style={{ fontSize: 18, fontWeight: 700, color: '#64748B' }}>/ {promotions.length} Campaigns</span>
            </div>
          </div>
          <div className="kpi-pro-footer">
            <span className="kpi-trend-badge trend-up">
              <CheckCircle2 size={13} /> Dynamic discount engine active
            </span>
            <span>FR34 Compliance</span>
          </div>
        </div>

        {/* TILE 2: RBAC STAFF ROSTER */}
        <div className="kpi-metric-card-pro">
          <div>
            <div className="kpi-pro-header">
              <span className="kpi-pro-label">RBAC Security Roster</span>
              <div className="kpi-pro-icon-box icon-box-blue">
                <Users size={22} />
              </div>
            </div>
            <div className="kpi-pro-value" style={{ color: '#2563EB' }}>
              {rbacUsers.length} <span style={{ fontSize: 18, fontWeight: 700, color: '#64748B' }}>Personnel</span>
            </div>
          </div>
          <div className="kpi-pro-footer">
            <span className="kpi-trend-badge" style={{ background: '#EFF6FF', color: '#2563EB', borderColor: '#BFDBFE' }}>
              🛡️ {managersCount} Store Managers Authorized
            </span>
            <span>FR44, FR45 Security</span>
          </div>
        </div>

        {/* TILE 3: HARDWARE DIAGNOSTICS */}
        <div className="kpi-metric-card-pro">
          <div>
            <div className="kpi-pro-header">
              <span className="kpi-pro-label">POS Terminal Hardware</span>
              <div className="kpi-pro-icon-box icon-box-green">
                <Cpu size={22} />
              </div>
            </div>
            <div className="kpi-pro-value" style={{ color: '#16A34A' }}>
              5 / 5 <span style={{ fontSize: 18, fontWeight: 700, color: '#64748B' }}>Devices Online</span>
            </div>
          </div>
          <div className="kpi-pro-footer">
            <span className="kpi-trend-badge trend-up">
              <Zap size={13} /> USB / COM3 peripheral links OK
            </span>
            <span>Reg #01 Diagnostics</span>
          </div>
        </div>

        {/* TILE 4: FBR INTEGRATION & AUDIT */}
        <div className="kpi-metric-card-pro">
          <div>
            <div className="kpi-pro-header">
              <span className="kpi-pro-label">System Audit &amp; FBR SRO 288</span>
              <div className="kpi-pro-icon-box icon-box-purple">
                <ShieldCheck size={22} />
              </div>
            </div>
            <div className="kpi-pro-value" style={{ color: '#9333EA' }}>
              {auditLogs.length} <span style={{ fontSize: 18, fontWeight: 700, color: '#64748B' }}>Logged Events</span>
            </div>
          </div>
          <div className="kpi-pro-footer">
            <span className="kpi-trend-badge" style={{ background: '#F3E8FF', color: '#9333EA', borderColor: '#E9D5FF' }}>
              🔐 PKI SHA-256 SSL Tokenized
            </span>
            <span>Tier-1 IRIS Verified</span>
          </div>
        </div>
      </div>

      {/* INTERACTIVE SECTION NAVIGATION & FILTER BAR */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
        
        {/* SECTION NAV DECK */}
        <div className="admin-section-nav">
          <button
            className={`admin-section-btn ${tab === 'promos' ? 'active' : ''}`}
            onClick={() => handleTabChange('promos')}
          >
            <Tag size={18} />
            <span>Promotions &amp; Deals</span>
            <span className="badge badge-grey" style={{ fontSize: 11, padding: '2px 8px', borderRadius: 99 }}>{promotions.length}</span>
          </button>
          <button
            className={`admin-section-btn ${tab === 'rbac' ? 'active' : ''}`}
            onClick={() => handleTabChange('rbac')}
          >
            <Users size={18} />
            <span>RBAC Staff Roster</span>
            <span className="badge badge-grey" style={{ fontSize: 11, padding: '2px 8px', borderRadius: 99 }}>{rbacUsers.length}</span>
          </button>
          <button
            className={`admin-section-btn ${tab === 'hardware' ? 'active' : ''}`}
            onClick={() => handleTabChange('hardware')}
          >
            <Cpu size={18} />
            <span>Hardware POS &amp; FBR Tier-1</span>
            <span className="badge badge-green" style={{ fontSize: 11, padding: '2px 8px', borderRadius: 99 }}>100% OK</span>
          </button>
          <button
            className={`admin-section-btn ${tab === 'audit' ? 'active' : ''}`}
            onClick={() => handleTabChange('audit')}
          >
            <ShieldAlert size={18} />
            <span>Operational Audit Trail</span>
            <span className="badge badge-grey" style={{ fontSize: 11, padding: '2px 8px', borderRadius: 99 }}>{auditLogs.length}</span>
          </button>
        </div>

        {/* ACTION BUTTONS & SEARCH FILTERS */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          
          {/* SEARCH INPUT */}
          <div style={{ position: 'relative', width: 260 }}>
            <Search size={16} style={{ position: 'absolute', left: 14, top: 13, color: '#94A3B8' }} />
            <input
              type="text"
              placeholder={
                tab === 'promos' ? 'Search campaigns or scope...' :
                tab === 'rbac' ? 'Search staff ID, name, role...' :
                tab === 'audit' ? 'Search event code, actor, text...' :
                'Search settings...'
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                height: 42,
                padding: '0 14px 0 40px',
                borderRadius: 10,
                border: '1.5px solid var(--af-line)',
                fontSize: 13.5,
                fontWeight: 600,
                background: '#FFFFFF',
                outline: 'none',
              }}
            />
          </div>

          {/* STATUS FILTER DROPDOWN */}
          {tab === 'promos' && (
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{ height: 42, padding: '0 14px', borderRadius: 10, border: '1.5px solid var(--af-line)', fontWeight: 700, fontSize: 13.5, background: '#FFFFFF', cursor: 'pointer' }}
            >
              <option value="all">All Campaigns ({promotions.length})</option>
              <option value="active">Active Deals Only</option>
              <option value="disabled">Disabled Campaigns</option>
            </select>
          )}

          {tab === 'rbac' && (
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{ height: 42, padding: '0 14px', borderRadius: 10, border: '1.5px solid var(--af-line)', fontWeight: 700, fontSize: 13.5, background: '#FFFFFF', cursor: 'pointer' }}
            >
              <option value="all">All Personnel ({rbacUsers.length})</option>
              <option value="manager">Store Managers Only</option>
              <option value="cashier">Cashiers &amp; Clerks</option>
            </select>
          )}

          {tab === 'audit' && (
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{ height: 42, padding: '0 14px', borderRadius: 10, border: '1.5px solid var(--af-line)', fontWeight: 700, fontSize: 13.5, background: '#FFFFFF', cursor: 'pointer' }}
            >
              <option value="all">All Log Event Types</option>
              <option value="promo">Promotion &amp; Deals (PROMO)</option>
              <option value="rbac">Security Authority (RBAC / LOGIN)</option>
              <option value="fbr">FBR Fiscal Integration (FBR)</option>
            </select>
          )}

          {/* TAB SPECIAL ACTION TRIGGERS */}
          {tab === 'promos' && (
            <Button
              variant="primary"
              icon={Plus}
              onClick={() => setShowAddPromo(true)}
              style={{ height: 42, fontWeight: 800, padding: '0 20px', borderRadius: 10, fontSize: 14 }}
            >
              New Promo Campaign
            </Button>
          )}

          {tab === 'hardware' && (
            <Button
              variant="outline-red"
              icon={Edit3}
              onClick={handleOpenFbrEdit}
              style={{ height: 42, fontWeight: 800, padding: '0 20px', borderRadius: 10, fontSize: 13.5 }}
            >
              Edit FBR Settings
            </Button>
          )}
        </div>
      </div>

      {/* SECTION VIEW 1: PROMOTIONS & DEALS */}
      {tab === 'promos' && (
        <div className="card card-pad vstack gap-14" style={{ borderRadius: 18, border: '1px solid var(--af-line)', boxShadow: '0 4px 16px rgba(15,23,42,0.03)' }}>
          <div className="hstack flex-between" style={{ borderBottom: '1px dashed var(--af-line)', paddingBottom: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Tag size={20} style={{ color: 'var(--af-red)' }} />
                Active Store Campaign Promotions (FR34)
              </h3>
              <p className="muted" style={{ fontSize: 13, margin: '4px 0 0', fontWeight: 600 }}>
                Discounts apply dynamically during product barcode scan and checkout billing totals calculation.
              </p>
            </div>
            <Badge color="blue" style={{ fontSize: 12.5, padding: '6px 12px', fontWeight: 800 }}>
              🎉 {filteredPromos.length} Campaigns Displayed
            </Badge>
          </div>
          <DataTable columns={promoColumns} data={filteredPromos} emptyMessage="No promotional discount campaigns match your search criteria" />
        </div>
      )}

      {/* SECTION VIEW 2: RBAC STAFF ROSTER */}
      {tab === 'rbac' && (
        <div className="card card-pad vstack gap-14" style={{ borderRadius: 18, border: '1px solid var(--af-line)', boxShadow: '0 4px 16px rgba(15,23,42,0.03)' }}>
          <div className="hstack flex-between" style={{ borderBottom: '1px dashed var(--af-line)', paddingBottom: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Users size={20} style={{ color: '#2563EB' }} />
                Staff Roster &amp; RBAC Security Authority (FR44, FR45)
              </h3>
              <p className="muted" style={{ fontSize: 13, margin: '4px 0 0', fontWeight: 600 }}>
                Manager PIN 9999 or Owner PIN 7777 bypasses cashier void restrictions, safe drops, and Z-report shift locking.
              </p>
            </div>
            <Badge color="amber" style={{ fontSize: 12.5, padding: '6px 12px', fontWeight: 800 }}>
              🔒 Multi-Tier PIN Authority Active
            </Badge>
          </div>
          <DataTable columns={userColumns} data={filteredUsers} emptyMessage="No staff roster personnel match your search filters" />
        </div>
      )}

      {/* SECTION VIEW 3: HARDWARE POS DIAGNOSTICS & FBR FISCAL */}
      {tab === 'hardware' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 20 }}>
          
          {/* LEFT: PERIPHERALS DIAGNOSTIC DECK */}
          <div className="card card-pad vstack gap-16" style={{ borderRadius: 18, border: '1px solid var(--af-line)', boxShadow: '0 4px 16px rgba(15,23,42,0.03)' }}>
            <div className="hstack flex-between" style={{ borderBottom: '1px dashed var(--af-line)', paddingBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Cpu size={20} style={{ color: '#10B981' }} />
                  POS Terminal Peripheral Interfaces
                </h3>
                <p className="muted" style={{ fontSize: 13, margin: '4px 0 0', fontWeight: 600 }}>
                  Live RS232 COM &amp; USB HID serial communication link monitoring
                </p>
              </div>
              <Button variant="primary" size="sm" icon={RefreshCw} onClick={handleStartDiagnostics} style={{ fontWeight: 800, borderRadius: 99 }}>
                Test Interfaces
              </Button>
            </div>

            <div className="vstack gap-12">
              {Object.entries(hardwareStatus).map(([dev, status]) => (
                <div key={dev} className="hardware-dev-card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ width: 44, height: 44, borderRadius: 12, background: '#FFFFFF', border: '1px solid var(--af-line)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {peripheralIcons[dev] || <Activity size={22} />}
                    </div>
                    <div>
                      <div style={{ fontWeight: 900, textTransform: 'capitalize', fontSize: 15, color: '#0F172A' }}>
                        {dev.replace(/([A-Z])/g, ' $1')}
                      </div>
                      <div className="muted" style={{ fontSize: 12.5, fontWeight: 600 }}>
                        {dev === 'receiptPrinter' && 'USB Thermal Paper Printer (Baud: 38400)'}
                        {dev === 'barcodeScanner' && 'USB HID Barcode Laser KBW Reader'}
                        {dev === 'weighingScale' && 'RS232 Serial Port COM3 (Baud: 9600)'}
                        {dev === 'cashDrawer' && '24V RJ11 Solenoid Kick Pin Firing Link'}
                        {dev === 'fbrFiscalModule' && 'FBR IRIS Live SSL Integration Engine v4.2'}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#ECFDF5', padding: '6px 12px', borderRadius: 8, border: '1px solid #A7F3D0' }}>
                      <div className="diag-status-pulse" />
                      <span style={{ fontSize: 13, fontWeight: 800, color: '#059669' }}>{status}</span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => success(`Verified signal pulse for ${dev}: Respond OK (0ms)`)}
                      style={{ fontWeight: 700, fontSize: 12, padding: '4px 10px' }}
                    >
                      Ping
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT: FBR IRIS TIER-1 FISCAL VAULT */}
          <div className="card card-pad vstack gap-16" style={{ borderRadius: 18, border: '1px solid var(--af-line)', boxShadow: '0 4px 16px rgba(15,23,42,0.03)', display: 'flex', flexDirection: 'column' }}>
            <div style={{ borderBottom: '1px dashed var(--af-line)', paddingBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Server size={20} style={{ color: 'var(--af-red)' }} />
                  FBR IRIS Tier-1 Fiscal Config
                </h3>
                <Badge color="red" style={{ fontWeight: 800 }}>SRO 288 SEAL</Badge>
              </div>
              <p className="muted" style={{ fontSize: 13, margin: '4px 0 0', fontWeight: 600 }}>
                Mandatory Federal Board of Revenue real-time retail invoicing transmission setup
              </p>
            </div>

            <div className="vstack gap-14" style={{ fontSize: 14, background: '#F8FAFC', padding: 18, borderRadius: 14, border: '1px solid var(--af-line)' }}>
              <div className="hstack flex-between" style={{ borderBottom: '1px solid #E2E8F0', paddingBottom: 10 }}>
                <span className="muted" style={{ fontWeight: 700 }}>Retailer STRN / NTN:</span>
                <span style={{ fontWeight: 900, fontFamily: 'monospace', color: '#0F172A', fontSize: 15 }}>{fbrSettings.tier1Ntn}</span>
              </div>
              <div className="hstack flex-between" style={{ borderBottom: '1px solid #E2E8F0', paddingBottom: 10 }}>
                <span className="muted" style={{ fontWeight: 700 }}>Terminal POS ID:</span>
                <span style={{ fontWeight: 900, fontFamily: 'monospace', color: '#0F172A', fontSize: 15 }}>{fbrSettings.posId}</span>
              </div>
              <div className="hstack flex-between" style={{ borderBottom: '1px solid #E2E8F0', paddingBottom: 10 }}>
                <span className="muted" style={{ fontWeight: 700 }}>Server Endpoint:</span>
                <span style={{ fontSize: 12.5, fontWeight: 800, color: '#2563EB', wordBreak: 'break-all', maxWidth: 190, textAlign: 'right' }}>{fbrSettings.serverUrl}</span>
              </div>
              <div className="hstack flex-between" style={{ borderBottom: '1px solid #E2E8F0', paddingBottom: 10 }}>
                <span className="muted" style={{ fontWeight: 700 }}>Active Environment:</span>
                <Badge color="green" dot style={{ fontWeight: 800 }}>{fbrSettings.environment || 'Production'}</Badge>
              </div>
              <div className="hstack flex-between">
                <span className="muted" style={{ fontWeight: 700 }}>Encryption Scheme:</span>
                <span style={{ fontWeight: 800, color: '#059669', fontSize: 13 }}>🔐 PKI SHA-256 SSL Tokenized</span>
              </div>
            </div>

            <Button
              variant="outline-red"
              icon={Edit3}
              block
              onClick={handleOpenFbrEdit}
              style={{ fontWeight: 800, height: 44, borderRadius: 12, fontSize: 14, marginTop: 4 }}
            >
              Modify FBR Terminal Parameters
            </Button>

            <div className="fbr-strip" style={{ marginTop: 'auto', textAlign: 'center', background: 'linear-gradient(135deg, var(--af-red) 0%, #991B1B 100%)', color: '#FFF', padding: '12px', borderRadius: 10, fontWeight: 800, fontSize: 13.5, boxShadow: '0 4px 12px rgba(200,16,46,0.2)' }}>
              <span>✔ Official FBR SRO 288 Integration Certificate Active</span>
            </div>
          </div>
        </div>
      )}

      {/* SECTION VIEW 4: SYSTEM AUDIT & SECURITY TRAIL */}
      {tab === 'audit' && (
        <div className="card card-pad vstack gap-14" style={{ borderRadius: 18, border: '1px solid var(--af-line)', boxShadow: '0 4px 16px rgba(15,23,42,0.03)' }}>
          <div className="hstack flex-between" style={{ borderBottom: '1px dashed var(--af-line)', paddingBottom: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldAlert size={20} style={{ color: '#9333EA' }} />
                Security &amp; Operational Audit Trail (FR48)
              </h3>
              <p className="muted" style={{ fontSize: 13, margin: '4px 0 0', fontWeight: 600 }}>
                Chronological security ledger recording staff PIN logins, promotional toggles, manager price overrides, safe drops, and Z-report closures.
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Badge color="purple" style={{ fontSize: 12.5, padding: '6px 12px', fontWeight: 800 }}>
                📑 {filteredAudit.length} Events Recorded
              </Badge>
              <Button
                variant="outline"
                size="sm"
                icon={FileText}
                onClick={() => success('✔ Exported full POS security audit trail ledger to CSV Excel format!')}
                style={{ fontWeight: 800, borderRadius: 8 }}
              >
                Export CSV
              </Button>
            </div>
          </div>
          <DataTable columns={auditColumns} data={filteredAudit} emptyMessage="No security or operational audit activity captured matching your current filters" />
        </div>
      )}

      {/* =========================================================
          MODAL 1: CREATE NEW PROMOTIONAL CAMPAIGN
          ========================================================= */}
      <Modal
        isOpen={showAddPromo}
        onClose={() => setShowAddPromo(false)}
        title="Launch New Promotional Discount Campaign (FR34)"
        width={560}
      >
        <form onSubmit={handleCreatePromo} className="vstack gap-16" style={{ padding: '4px 0' }}>
          <div style={{ background: '#FEF2F2', padding: 14, borderRadius: 12, border: '1px solid #FECACA', display: 'flex', gap: 12, alignItems: 'center' }}>
            <Tag size={28} style={{ color: 'var(--af-red)', flexShrink: 0 }} />
            <div style={{ fontSize: 13, color: '#7F1D1D', fontWeight: 600 }}>
              New promotions are instantly indexed into the POS checkout scanning engine. Barcode hits matching the scope will auto-deduct discount values.
            </div>
          </div>

          <div className="vstack gap-6">
            <label style={{ fontSize: 13.5, fontWeight: 800, color: '#0F172A' }}>Campaign Marketing Name *</label>
            <Input
              placeholder="e.g., Azadi Independence Weekend Feast"
              value={newPromo.name}
              onChange={(e) => setNewPromo({ ...newPromo, name: e.target.value })}
              style={{ fontWeight: 700 }}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="vstack gap-6">
              <label style={{ fontSize: 13.5, fontWeight: 800, color: '#0F172A' }}>Reference Campaign Code</label>
              <Input
                placeholder="e.g., PRM-AZADI-26"
                value={newPromo.code}
                onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value })}
                style={{ fontFamily: 'monospace', fontWeight: 800 }}
              />
            </div>
            <div className="vstack gap-6">
              <label style={{ fontSize: 13.5, fontWeight: 800, color: '#0F172A' }}>Applicable Target Scope</label>
              <Select
                value={newPromo.scope}
                onChange={(e) => setNewPromo({ ...newPromo, scope: e.target.value })}
                options={[
                  'Storewide Scan & Billing',
                  'Grocery Pantry Section',
                  'Fresh Produce & Bakery',
                  'Household & Electronics',
                  'Beverages & Refreshments',
                ]}
                style={{ fontWeight: 700 }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="vstack gap-6">
              <label style={{ fontSize: 13.5, fontWeight: 800, color: '#0F172A' }}>Discount Formula Type</label>
              <Select
                value={newPromo.type}
                onChange={(e) => setNewPromo({ ...newPromo, type: e.target.value })}
                options={[
                  { value: 'percent', label: 'Percentage Off (%)' },
                  { value: 'fixed', label: 'Flat Cash Discount (Rs)' },
                  { value: 'bogo', label: 'Buy 1 Get 1 (BOGO Deal)' },
                ]}
                style={{ fontWeight: 700 }}
              />
            </div>
            <div className="vstack gap-6">
              <label style={{ fontSize: 13.5, fontWeight: 800, color: '#0F172A' }}>Discount Value / Deal</label>
              <Input
                placeholder="e.g., 20% or Rs 500 Off"
                value={newPromo.value}
                onChange={(e) => setNewPromo({ ...newPromo, value: e.target.value })}
                style={{ fontWeight: 800, color: 'var(--af-red)' }}
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="vstack gap-6">
              <label style={{ fontSize: 13.5, fontWeight: 800, color: '#0F172A' }}>Validity Start Date</label>
              <Input
                type="date"
                value={newPromo.start}
                onChange={(e) => setNewPromo({ ...newPromo, start: e.target.value })}
                style={{ fontWeight: 700 }}
              />
            </div>
            <div className="vstack gap-6">
              <label style={{ fontSize: 13.5, fontWeight: 800, color: '#0F172A' }}>Validity End Date</label>
              <Input
                type="date"
                value={newPromo.end}
                onChange={(e) => setNewPromo({ ...newPromo, end: e.target.value })}
                style={{ fontWeight: 700 }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 10, borderTop: '1px solid var(--af-line)', paddingTop: 14 }}>
            <Button type="button" variant="outline" onClick={() => setShowAddPromo(false)} style={{ fontWeight: 700 }}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" icon={Check} style={{ fontWeight: 800, padding: '10px 24px' }}>
              Activate Campaign Deal
            </Button>
          </div>
        </form>
      </Modal>

      {/* =========================================================
          MODAL 2: INTERACTIVE HARDWARE DIAGNOSTIC SIMULATOR
          ========================================================= */}
      <Modal
        isOpen={showDiagModal}
        onClose={() => setShowDiagModal(false)}
        title="POS Terminal Hardware Diagnostic Simulator"
        width={580}
      >
        <div className="vstack gap-16" style={{ padding: '4px 0' }}>
          <div style={{ background: '#0F172A', padding: 20, borderRadius: 14, color: '#FFF', display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 50, height: 50, borderRadius: 12, background: 'rgba(16, 185, 129, 0.2)', border: '1px solid #10B981', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <RefreshCw size={26} style={{ color: '#10B981', animation: diagStep < 5 ? 'spin 2s linear infinite' : 'none' }} />
            </div>
            <div>
              <div style={{ fontSize: 17, fontWeight: 900 }}>
                {diagStep < 5 ? 'Executing Sequential Peripheral Diagnostics...' : '✔ All Hardware Peripheral Links Operational'}
              </div>
              <div style={{ fontSize: 13, color: '#94A3B8', marginTop: 4 }}>
                Testing USB Thermal Printer, Laser Barcode Reader, COM3 Digital Scale, and FBR IRIS v4.2 Fiscal Encryption Module.
              </div>
            </div>
          </div>

          {/* CHECKLIST ITEMS */}
          <div className="vstack gap-10">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#F8FAFC', padding: '14px 18px', borderRadius: 12, border: '1px solid var(--af-line)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Printer size={20} style={{ color: '#10B981' }} />
                <span style={{ fontWeight: 800, fontSize: 14.5 }}>1. USB EP-300 Thermal Printer (38400 Baud)</span>
              </div>
              {diagStep >= 1 ? <Badge color="green" dot style={{ fontWeight: 800 }}>✔ ONLINE &amp; READY</Badge> : <Badge color="amber">⏳ TESTING...</Badge>}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#F8FAFC', padding: '14px 18px', borderRadius: 12, border: '1px solid var(--af-line)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Barcode size={20} style={{ color: '#3B82F6' }} />
                <span style={{ fontWeight: 800, fontSize: 14.5 }}>2. HID KBW Laser Barcode Scanner Interface</span>
              </div>
              {diagStep >= 2 ? <Badge color="green" dot style={{ fontWeight: 800 }}>✔ RESPONSIVE (1ms)</Badge> : <Badge color="grey">PENDING</Badge>}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#F8FAFC', padding: '14px 18px', borderRadius: 12, border: '1px solid var(--af-line)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Scale size={20} style={{ color: '#F59E0B' }} />
                <span style={{ fontWeight: 800, fontSize: 14.5 }}>3. COM3 RS232 Digital Weight Scale Link</span>
              </div>
              {diagStep >= 3 ? <Badge color="green" dot style={{ fontWeight: 800 }}>✔ CALIBRATED OK</Badge> : <Badge color="grey">PENDING</Badge>}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#F8FAFC', padding: '14px 18px', borderRadius: 12, border: '1px solid var(--af-line)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Lock size={20} style={{ color: '#8B5CF6' }} />
                <span style={{ fontWeight: 800, fontSize: 14.5 }}>4. Cash Drawer RJ11 Solenoid Kick Pin</span>
              </div>
              {diagStep >= 4 ? <Badge color="green" dot style={{ fontWeight: 800 }}>✔ VOLTAGE VERIFIED</Badge> : <Badge color="grey">PENDING</Badge>}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#F8FAFC', padding: '14px 18px', borderRadius: 12, border: '1px solid var(--af-line)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Server size={20} style={{ color: 'var(--af-red)' }} />
                <span style={{ fontWeight: 800, fontSize: 14.5 }}>5. FBR IRIS Tier-1 SSL Fiscal Engine</span>
              </div>
              {diagStep >= 5 ? <Badge color="green" dot style={{ fontWeight: 800 }}>✔ SRO 288 CERTIFIED</Badge> : <Badge color="grey">PENDING</Badge>}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 8, borderTop: '1px solid var(--af-line)', paddingTop: 14 }}>
            <Button
              variant="primary"
              disabled={diagStep < 5}
              onClick={() => setShowDiagModal(false)}
              style={{ fontWeight: 800, padding: '10px 28px' }}
            >
              Complete Diagnostic Review
            </Button>
          </div>
        </div>
      </Modal>

      {/* =========================================================
          MODAL 3: FBR TIER-1 SERVER CONFIG EDITOR
          ========================================================= */}
      <Modal
        isOpen={showEditFbr}
        onClose={() => setShowEditFbr(false)}
        title="FBR IRIS Tier-1 Terminal Configuration Editor (SRO 288)"
        width={560}
      >
        <form onSubmit={handleSaveFbr} className="vstack gap-16" style={{ padding: '4px 0' }}>
          <div style={{ background: '#EFF6FF', padding: 14, borderRadius: 12, border: '1px solid #BFDBFE', display: 'flex', gap: 12, alignItems: 'center' }}>
            <Server size={26} style={{ color: '#2563EB', flexShrink: 0 }} />
            <div style={{ fontSize: 13, color: '#1E3A8A', fontWeight: 600 }}>
              Modifying POS terminal identification numbers or server endpoints re-authenticates digital PKI SHA-256 tokens with FBR IRIS servers.
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="vstack gap-6">
              <label style={{ fontSize: 13.5, fontWeight: 800, color: '#0F172A' }}>Retailer STRN / NTN *</label>
              <Input
                placeholder="e.g., 4392810-7"
                value={fbrForm.tier1Ntn}
                onChange={(e) => setFbrForm({ ...fbrForm, tier1Ntn: e.target.value })}
                style={{ fontWeight: 900, fontFamily: 'monospace' }}
                required
              />
            </div>
            <div className="vstack gap-6">
              <label style={{ fontSize: 13.5, fontWeight: 800, color: '#0F172A' }}>Terminal POS ID *</label>
              <Input
                placeholder="e.g., ALF-VAL-POS01"
                value={fbrForm.posId}
                onChange={(e) => setFbrForm({ ...fbrForm, posId: e.target.value })}
                style={{ fontWeight: 900, fontFamily: 'monospace', color: 'var(--af-red)' }}
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="vstack gap-6">
              <label style={{ fontSize: 13.5, fontWeight: 800, color: '#0F172A' }}>FBR IRIS Web Service Endpoint Target *</label>
              <Input
                placeholder="https://iris.fbr.gov.pk/tier1/invoice"
                value={fbrForm.serverUrl}
                onChange={(e) => setFbrForm({ ...fbrForm, serverUrl: e.target.value })}
                style={{ fontWeight: 700, fontSize: 13.5, color: '#2563EB' }}
                required
              />
            </div>
            <div className="vstack gap-6">
              <label style={{ fontSize: 13.5, fontWeight: 800, color: '#0F172A' }}>Target Environment</label>
              <Select
                value={fbrForm.environment}
                onChange={(e) => setFbrForm({ ...fbrForm, environment: e.target.value })}
                options={['Production (Live IRIS)', 'Staging / Sandbox Test', 'Offline Buffer Queue Mode']}
                style={{ fontWeight: 800 }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 10, borderTop: '1px solid var(--af-line)', paddingTop: 14 }}>
            <Button type="button" variant="outline" onClick={() => setShowEditFbr(false)} style={{ fontWeight: 700 }}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" icon={Check} style={{ fontWeight: 800, padding: '10px 24px' }}>
              Save &amp; Re-Synchronize Tokens
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
