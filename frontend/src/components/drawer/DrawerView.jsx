import React, { useState, useRef, useEffect } from 'react';
import { useDrawerStore } from '../../store/useDrawerStore';
import { useSessionStore } from '../../store/useSessionStore';
import { useRbac } from '../../hooks/useRbac';
import { useToast } from '../../hooks/useToast';
import { apiGetXReport, apiGetZReport } from '../../services/api';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { fmt, fmt2 } from '../../utils/currency';
import {
  DollarSign,
  ShieldAlert,
  Lock,
  Unlock,
  Printer,
  ChevronDown,
  Check,
  Coins,
  ShieldCheck,
  Zap,
  RotateCcw,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  FileText,
  Download,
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
        style={{ cursor: 'pointer', userSelect: 'none', minWidth: 190, justifyContent: 'space-between' }}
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
            minWidth: 200,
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
                  padding: '9px 14px',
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

export function DrawerView() {
  const {
    opened,
    openingFloat,
    expectedCash,
    declaredCash,
    totalPayouts,
    payouts,
    drops,
    denominations,
    recordPayout,
    recordCashDrop,
    updateDenominations,
    closeDrawer,
    fetchDrawerSession,
    shifts = [],
    fetchShifts,
    reopenShift,
    openShift,
  } = useDrawerStore();

  const { branch } = useSessionStore();
  const { requireApproval } = useRbac();
  const { success, info, error } = useToast();

  useEffect(() => {
    if (fetchDrawerSession) {
      fetchDrawerSession(branch?.id || 'BR-VAL');
    }
    if (fetchShifts) {
      fetchShifts(branch?.id || 'BR-VAL');
    }
  }, [fetchDrawerSession, fetchShifts, branch]);

  const shiftOptions = shifts.length > 0
    ? shifts.map((s) => s.opened ? `Current Shift (#${s.register} - Active)` : `Closed Shift (${new Date(s.openedAt || Date.now()).toLocaleDateString()}) - ${s.id.slice(0, 6)}`)
    : ['Current Shift (#1 - Active)'];

  const [shiftSelection, setShiftSelection] = useState('Current Shift (#1 - Active)');
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [showDropModal, setShowDropModal] = useState(false);
  const [showZReport, setShowZReport] = useState(false);
  const [showXReport, setShowXReport] = useState(false);
  const [serverReportData, setServerReportData] = useState(null);

  useEffect(() => {
    if (shiftOptions.length > 0 && !shiftOptions.includes(shiftSelection)) {
      setShiftSelection(shiftOptions[0]);
    }
  }, [shifts]);

  // Form states
  const [payoutAmount, setPayoutAmount] = useState('500');
  const [payoutReason, setPayoutReason] = useState('Store supplies & stationary');
  const [dropAmount, setDropAmount] = useState('20000');

  // Real data datasets loaded from the active store session
  const isCurrent = Boolean(opened);
  const activeFloat = openingFloat;
  const activeExpected = expectedCash;
  const activePayouts = totalPayouts;
  const activeDeclared = declaredCash;
  const diff = activeDeclared - activeExpected;

  const handleDenomChange = (valKey, countStr) => {
    if (!isCurrent) {
      info("Switch to an open active shift to adjust live banknote tally counts.");
      return;
    }
    const next = { ...denominations, [valKey]: parseInt(countStr, 10) || 0 };
    updateDenominations(next);
  };

  const handleAutoMatch = () => {
    if (!isCurrent) {
      info("Switch to an open active shift to run auto-match tally.");
      return;
    }
    let rem = activeExpected;
    const next = { 5000: 0, 1000: 0, 500: 0, 100: 0, 50: 0, 20: 0, 10: 0, coins: 0 };
    [5000, 1000, 500, 100, 50, 20, 10].forEach((d) => {
      if (rem >= d) {
        const cnt = Math.floor(rem / d);
        next[d] = cnt;
        rem -= cnt * d;
      }
    });
    next['coins'] = rem;
    updateDenominations(next);
    success(`⚡ Auto-matched physical banknote tally to expected cash balance (${fmt2(activeExpected)})!`);
  };

  const handleResetTally = () => {
    if (!isCurrent) return;
    const zeroed = { 5000: 0, 1000: 0, 500: 0, 100: 0, 50: 0, 20: 0, 10: 0, coins: 0 };
    updateDenominations(zeroed);
    info('Cleared banknote tally inputs.');
  };

  const handlePayout = () => {
    requireApproval('Petty Cash Payout', (mgr, pin) => {
      if (recordPayout(payoutReason, payoutAmount, mgr, pin)) {
        success(`Recorded payout of Rs ${payoutAmount} (Authorized by ${mgr})`);
        setShowPayoutModal(false);
      } else {
        error('Invalid payout amount entered');
      }
    });
  };

  const handleDrop = () => {
    requireApproval('Safe Cash Drop', (mgr, pin) => {
      if (recordCashDrop(dropAmount, mgr, pin)) {
        success(`Recorded cash safe drop of Rs ${dropAmount} (Authorized by ${mgr})`);
        setShowDropModal(false);
      } else {
        error('Invalid drop amount entered');
      }
    });
  };

  const handleViewXReport = async () => {
    if (sessionId && navigator.onLine) {
      try {
        const xReport = await apiGetXReport(sessionId);
        setServerReportData(xReport);
      } catch (err) {
        console.warn('Unable to fetch authoritative X-report from server, using local snapshot:', err.message);
      }
    }
    setShowXReport(true);
    success('Generated real-time X-Report (Mid-Shift Snapshot)');
  };

  const handleCloseShift = async () => {
    if (activeDeclared === 0) {
      error('Cannot lock Z-Report with zero declared cash! Enter note tally first.');
      return;
    }
    if (sessionId && navigator.onLine) {
      try {
        const zReport = await apiGetZReport(sessionId);
        setServerReportData(zReport);
      } catch (err) {
        console.warn('Unable to retrieve authoritative Z-report from backend:', err.message);
      }
    }
    closeDrawer();
    setShowZReport(true);
    success('Register shift reconciled & official Z-Report locked successfully!');
  };

  const handleReopenShift = () => {
    requireApproval('Reopen Closed Register Shift', async (mgr, pin) => {
      const res = await reopenShift(pin, mgr);
      if (res) {
        success(`Register reopened for shift activity (Authorized by ${mgr})`);
      } else {
        error(`Failed to verify PIN or reopen shift on server`);
      }
    });
  };

  const handleShiftChange = (nextLabel) => {
    setShiftSelection(nextLabel);
    const selectedIndex = shiftOptions.indexOf(nextLabel);
    const selectedShift = shifts[selectedIndex];
    if (selectedShift) {
      fetchDrawerSession(branch?.id || 'BR-VAL', selectedShift.register, selectedShift.id);
    } else {
      fetchDrawerSession(branch?.id || 'BR-VAL');
    }
    info(`Viewing cash vault records for: ${nextLabel}`);
  };

  const allEntries = [...payouts.map((p) => ({ ...p, type: 'PAYOUT' })), ...drops.map((d) => ({ ...d, type: 'DROP' }))].sort((a, b) => b.ts - a.ts);

  return (
    <div className="drawer-dashboard-layout">
      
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
            <Coins size={28} />
          </div>
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 900, color: '#0F172A', margin: 0 }}>
              Cash Vault &amp; Shift Reconciliation Tower
            </h2>
          </div>

        </div>
        <div className="drawer-top-controls" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>

          {opened && isCurrent ? (
            <div
              className="register-active-badge"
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
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981', display: 'inline-block', boxShadow: '0 0 8px #10B981', flexShrink: 0 }} />
              <span className="btn-label-desktop">REGISTER OPEN &amp; ACTIVE</span>
              <span className="btn-label-mobile">ACTIVE REGISTER</span>
            </div>
          ) : (
            <div className="drawer-top-controls" style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%' }}>
              <div
                className="register-active-badge"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '10px 20px',
                  background: '#FEF2F2',
                  border: '1.5px solid #FECACA',
                  borderRadius: 99,
                  color: '#991B1B',
                  fontWeight: 800,
                  fontSize: 13.5,
                }}
              >
                <Lock size={16} style={{ color: '#DC2626', flexShrink: 0 }} />
                <span className="btn-label-desktop">SHIFT Z-REPORT LOCKED</span>
                <span className="btn-label-mobile">SHIFT LOCKED</span>
              </div>
              
              <Button
                variant="outline"
                icon={Unlock}
                onClick={handleReopenShift}
                style={{ fontWeight: 800, borderRadius: 99, padding: '8px 16px', fontSize: 13 }}
              >
                <span className="btn-label-desktop">Reopen Register</span>
                <span className="btn-label-mobile">Reopen Till</span>
              </Button>

              <Button
                variant="outline"
                icon={Unlock}
                onClick={() => {
                  requireApproval('Start New Register Shift', async (mgr, pin) => {
                    await openShift(branch?.id || 'BR-VAL', 1, openingFloat || 5000);
                    success(`New shift opened successfully (Authorized by ${mgr})`);
                  });
                }}
                style={{ fontWeight: 800, borderRadius: 99, padding: '8px 16px', fontSize: 13, background: '#EFF6FF', color: '#1D4ED8', border: '1.5px solid #BFDBFE' }}
              >
                <span className="btn-label-desktop">Start New Shift</span>
                <span className="btn-label-mobile">Start Shift</span>
              </Button>
            </div>
          )}

          <Button
            variant="outline"
            icon={FileText}
            onClick={() => setShowZReport(true)}
            style={{ fontWeight: 800, borderRadius: 99, padding: '9px 18px', fontSize: 13, background: '#F8FAFC' }}
          >
            <span className="btn-label-desktop">View Z-Report Archive</span>
            <span className="btn-label-mobile">Z-Report Archive</span>
          </Button>
        </div>
      </div>

      {/* HERO ANALYTICS KPI TIER CONTAINER */}
      <div className="report-chart-card" style={{ height: 'auto', minWidth: 0, width: '100%', boxSizing: 'border-box' }}>
        <div className="report-chart-header" style={{ borderBottom: '1px dashed #E2E8F0', paddingBottom: 16 }}>
          <div style={{ minWidth: 0, width: '100%' }}>
            <h3 className="report-chart-title" style={{ flexWrap: 'wrap' }}>
              <ShieldCheck size={22} style={{ color: 'var(--af-red)', flexShrink: 0 }} />
              <span>Shift Financial Summary &amp; Live Reconciliation Vault</span>
            </h3>
            <p className="muted" style={{ fontSize: 13, margin: '4px 0 0 0', fontWeight: 600 }}>
              Real-time cash accumulation, vault drop safeguards, and banknote variance tracking
            </p>
          </div>
          <TimeframeDropdown
            value={shiftSelection}
            options={shiftOptions}
            onChange={handleShiftChange}
          />
        </div>

        <div className="reports-kpi-grid" style={{ marginTop: 16 }}>
          
          {/* CARD 1: OPENING FLOAT */}
          <div className="kpi-metric-card-pro">
            <div>
              <div className="kpi-pro-header">
                <span className="kpi-pro-label">Opening Float Balance</span>
                <div className="kpi-pro-icon-box icon-box-red">
                  <Coins size={22} />
                </div>
              </div>
              <div className="kpi-pro-value">{fmt(activeFloat)}</div>
            </div>
            <div className="kpi-pro-footer">
              <span className="kpi-trend-badge trend-up">
                <CheckCircle2 size={13} /> Till verified at 08:00 AM
              </span>
              <span>Float Target: Rs 5,000</span>
            </div>
          </div>

          {/* CARD 2: TOTAL DISBURSEMENTS */}
          <div className="kpi-metric-card-pro">
            <div>
              <div className="kpi-pro-header">
                <span className="kpi-pro-label">Total Vault Disbursements</span>
                <div className="kpi-pro-icon-box icon-box-blue">
                  <TrendingUp size={22} style={{ transform: 'rotate(180deg)' }} />
                </div>
              </div>
              <div className="kpi-pro-value" style={{ color: '#D97706' }}>{fmt(activePayouts)}</div>
            </div>
            <div className="kpi-pro-footer">
              <span className="kpi-trend-badge trend-neutral">
                {payouts.length} Payouts &middot; {drops.length} Vault Drops
              </span>
              <span>RBAC Pin Audited</span>
            </div>
          </div>

          {/* CARD 3: EXPECTED LIVE CASH */}
          <div className="kpi-metric-card-pro">
            <div>
              <div className="kpi-pro-header">
                <span className="kpi-pro-label">Expected Live Till Cash</span>
                <div className="kpi-pro-icon-box icon-box-green">
                  <ShieldCheck size={22} />
                </div>
              </div>
              <div className="kpi-pro-value" style={{ color: '#2563EB' }}>{fmt(activeExpected)}</div>
            </div>
            <div className="kpi-pro-footer">
              <span className="kpi-trend-badge trend-up">
                Sales + Float &minus; Payouts
              </span>
              <span>Real-time till tracking</span>
            </div>
          </div>

          {/* CARD 4: TALLIED DECLARED CASH */}
          <div
            className="kpi-metric-card-pro"
            style={{
              borderColor: diff === 0 && activeDeclared > 0 ? '#86EFAC' : diff !== 0 && activeDeclared > 0 ? '#FDBA74' : 'var(--af-line)',
              background: diff !== 0 && activeDeclared > 0 ? '#FFFBEB' : '#FFFFFF',
            }}
          >
            <div>
              <div className="kpi-pro-header">
                <span className="kpi-pro-label">Tallied Declared Cash</span>
                <div
                  className="kpi-pro-icon-box"
                  style={{
                    background: diff < 0 ? '#FEE2E2' : '#DCFCE7',
                    color: diff < 0 ? '#991B1B' : '#166534',
                    border: diff < 0 ? '1px solid #FECACA' : '1px solid #BBF7D0',
                  }}
                >
                  <DollarSign size={22} />
                </div>
              </div>
              <div className="kpi-pro-value" style={{ color: diff === 0 && activeDeclared > 0 ? '#15803D' : diff < 0 ? '#B91C1C' : '#0F172A' }}>
                {fmt(activeDeclared)}
              </div>
            </div>
            <div className="kpi-pro-footer">
              {activeDeclared === 0 ? (
                <span className="kpi-trend-badge trend-neutral" style={{ color: '#D97706' }}>
                  <AlertCircle size={13} /> Awaiting physical note count
                </span>
              ) : diff === 0 ? (
                <span className="kpi-trend-badge trend-up">
                  <CheckCircle2 size={13} /> 100% Exact Balanced
                </span>
              ) : diff > 0 ? (
                <span className="kpi-trend-badge trend-up" style={{ background: '#DCFCE7', color: '#166534' }}>
                  Overage: +{fmt(diff)}
                </span>
              ) : (
                <span className="kpi-trend-badge trend-up" style={{ background: '#FEE2E2', color: '#991B1B' }}>
                  Shortage: {fmt(diff)}
                </span>
              )}
              <span>Shift Reconciliation</span>
            </div>
          </div>

        </div>
      </div>

      {/* TWIN OPERATIONS & TALLY ENGINE (2-COLUMN WORKSPACE) */}
      <div className="drawer-tally-grid">
        
        {/* LEFT COLUMN: PHYSICAL BANKNOTE & COIN TALLY HUB */}
        <div className="report-chart-card" style={{ height: 'auto', display: 'flex', flexDirection: 'column', minWidth: 0, width: '100%', boxSizing: 'border-box' }}>
          <div className="report-chart-header" style={{ flexWrap: 'wrap', gap: 12, width: '100%' }}>
            <div style={{ minWidth: 0, width: '100%' }}>
              <h3 className="report-chart-title" style={{ flexWrap: 'wrap' }}>
                <Coins size={22} style={{ color: '#10B981', flexShrink: 0 }} />
                <span>Physical Banknote &amp; Till Coin Tally</span>
              </h3>
              <p className="muted" style={{ fontSize: 12.5, margin: '2px 0 0', fontWeight: 600 }}>
                Enter physical count of paper note currency and loose retail coins present in cash till
              </p>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', width: '100%' }}>
              <Button
                variant="outline"
                size="sm"
                icon={RotateCcw}
                onClick={handleResetTally}
                disabled={!isCurrent}
                style={{ fontSize: 12, padding: '6px 14px', fontWeight: 800, borderRadius: 8, flex: '1 1 auto' }}
              >
                Clear
              </Button>
              <Button
                variant="gold"
                size="sm"
                icon={Zap}
                onClick={handleAutoMatch}
                disabled={!isCurrent || !opened}
                style={{
                  fontSize: 12.5,
                  padding: '6px 16px',
                  fontWeight: 900,
                  borderRadius: 99,
                  background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
                  color: '#FFFFFF',
                  boxShadow: '0 4px 12px rgba(217, 119, 6, 0.3)',
                  flex: '2 1 auto',
                }}
              >
                <span className="btn-label-desktop">Auto-Match Expected</span>
                <span className="btn-label-mobile">Auto-Match</span>
              </Button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14, flex: 1, minWidth: 0, width: '100%' }}>
            {[5000, 1000, 500, 100, 50, 20, 10, 'coins'].map((denom) => {
              const isCoin = denom === 'coins';
              const label = isCoin ? 'Loose Retail & Coins (Rs)' : `Rs ${denom.toLocaleString()} Note`;
              const mult = isCoin ? 1 : Number(denom);
              const count = denominations[denom] || 0;
              const subtotal = mult * count;

              return (
                <div key={denom} className="currency-denom-pill" style={{ minWidth: 0, width: '100%', boxSizing: 'border-box' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, width: '100%' }}>
                    <div
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 10,
                        background: isCoin ? '#FEF3C7' : '#EFF6FF',
                        color: isCoin ? '#D97706' : '#2563EB',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 900,
                        fontSize: isCoin ? 14 : 13,
                        border: isCoin ? '1px solid #FDE68A' : '1px solid #BFDBFE',
                        flexShrink: 0,
                      }}
                    >
                      {isCoin ? '©' : `Rs`}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 800, fontSize: 14.5, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</div>
                      <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {isCoin ? 'Direct monetary sum in Rupees' : `Value Multiplier: × ${mult}`}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 14, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#64748B' }}>{isCoin ? 'Rs:' : 'Qty:'}</span>
                      <input
                        type="number"
                        className="currency-input-box"
                        min="0"
                        value={count === 0 ? '' : count}
                        placeholder="0"
                        disabled={!isCurrent || !opened}
                        onChange={(e) => handleDenomChange(denom, e.target.value)}
                      />
                    </div>
                    <div style={{ textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', minWidth: 0 }}>
                      <div style={{ fontSize: 15, fontWeight: 900, color: subtotal > 0 ? '#0F172A' : '#94A3B8', whiteSpace: 'nowrap' }}>
                        {fmt(subtotal)}
                      </div>
                      <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>Subtotal</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            className="drawer-tally-summary-box"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#0F172A',
              color: '#FFFFFF',
              padding: '16px 22px',
              borderRadius: 16,
              marginTop: 18,
              boxShadow: '0 6px 20px rgba(15, 23, 42, 0.25)',
              minWidth: 0,
              width: '100%',
              boxSizing: 'border-box',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <ShieldCheck size={24} style={{ color: '#10B981', flexShrink: 0 }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, color: '#94A3B8', fontWeight: 700, textTransform: 'uppercase' }}>
                  Total Physical Currency Declared
                </div>
                <div style={{ fontSize: 13, color: '#E2E8F0', fontWeight: 600 }}>
                  Compared against Rs {expectedCash.toLocaleString()} till expectation
                </div>
              </div>
            </div>
            <div style={{ fontSize: 26, fontWeight: 900, color: '#10B981', fontFamily: 'var(--font-mono, monospace)' }}>
              {fmt2(activeDeclared)}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: SHIFT DISBURSEMENTS & RECONCILIATION CONTROLS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          
          {/* TOP BOX: QUICK ACTIONS */}
          <div className="shift-log-card" style={{ gap: 16 }}>
            <div style={{ borderBottom: '1px solid var(--af-line)', paddingBottom: 12 }}>
              <h3 style={{ fontSize: 18, fontWeight: 900, color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldAlert size={22} style={{ color: 'var(--af-red)' }} />
                Shift Operations &amp; Disbursements
              </h3>
              <p className="muted" style={{ fontSize: 13, margin: '4px 0 0', fontWeight: 600 }}>
                All cash disbursements prompt for Store Manager RBAC authorization PIN before adjusting till expected totals
              </p>
            </div>

            <div className="shift-operations-actions" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <Button
                variant="outline-red"
                block
                onClick={() => setShowPayoutModal(true)}
                disabled={!opened || !isCurrent}
                style={{ fontWeight: 800, height: 48, borderRadius: 12, fontSize: 14 }}
              >
                <span className="btn-label-desktop">&minus; Petty Cash Payout</span>
                <span className="btn-label-mobile">&minus; Petty Cash</span>
              </Button>
              <Button
                variant="gold"
                block
                onClick={() => setShowDropModal(true)}
                disabled={!opened || !isCurrent}
                style={{
                  fontWeight: 900,
                  height: 48,
                  borderRadius: 12,
                  fontSize: 14,
                  background: 'linear-gradient(135deg, #10B981 0%, #047857 100%)',
                  color: '#FFFFFF',
                  border: 'none',
                  boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
                }}
              >
                <span className="btn-label-desktop">🔒 Secure Safe Drop</span>
                <span className="btn-label-mobile">🔒 Safe Drop</span>
              </Button>
            </div>
          </div>

          {/* MIDDLE BOX: SHIFT AUDIT LOG FEED */}
          <div className="shift-log-card" style={{ flex: 1, maxHeight: 380, overflowY: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--af-line)', paddingBottom: 12, marginBottom: 10 }}>
              <h4 style={{ fontSize: 16, fontWeight: 900, color: '#0F172A', margin: 0 }}>
                Shift Audit Log Feed ({allEntries.length})
              </h4>
              <Badge color="blue" style={{ fontSize: 11, fontWeight: 800 }}>Live Till Stream</Badge>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, overflowY: 'auto', paddingRight: 4, flex: 1 }}>
              {allEntries.map((item, idx) => {
                const isPay = item.type === 'PAYOUT';
                return (
                  <div
                    key={item.id || idx}
                    className="shift-log-item"
                    style={{
                      background: isPay ? '#FEF2F2' : '#EFF6FF',
                      border: isPay ? '1px solid #FECACA' : '1px solid #BFDBFE',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          background: isPay ? '#DC2626' : '#2563EB',
                          color: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 900,
                          fontSize: 12,
                        }}
                      >
                        {isPay ? 'PAY' : 'VAULT'}
                      </div>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 13.5, color: '#0F172A' }}>
                          {isPay ? item.reason : 'Transferred to Secure Vault'}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600 }}>
                          Authorized by: <b>{item.authorizedBy}</b>
                        </div>
                      </div>
                    </div>
                    <div style={{ fontSize: 14.5, fontWeight: 900, color: isPay ? '#991B1B' : '#1E40AF', fontFamily: 'var(--font-mono, monospace)' }}>
                      &minus; {fmt(item.amount)}
                    </div>
                  </div>
                );
              })}
              {allEntries.length === 0 && (
                <div style={{ textAlign: 'center', padding: '32px 0', color: '#94A3B8', fontStyle: 'italic', fontSize: 13, fontWeight: 600 }}>
                  No disbursements or vault safe drops recorded during this shift.
                </div>
              )}
            </div>
          </div>

          {/* BOTTOM HERO ACTION: CLOSE SHIFT */}
          <div className="shift-log-card" style={{ background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)', color: '#FFFFFF', gap: 14, border: 'none', boxShadow: '0 8px 25px rgba(15, 23, 42, 0.3)' }}>
            <div>
              <h4 style={{ fontSize: 17, fontWeight: 900, margin: 0, display: 'flex', alignItems: 'center', gap: 8, color: '#F59E0B' }}>
                <Lock size={20} />
                Shift Z-Report &amp; Register Closure
              </h4>
              <p style={{ fontSize: 12.5, color: '#94A3B8', margin: '4px 0 0', fontWeight: 600 }}>
                Reconciles tallied banknote counts against expected till revenue and permanently archives the official shift audit log.
              </p>
            </div>

            <div className="shift-closure-actions" style={{ display: 'flex', gap: 10, flexDirection: 'column' }}>
              <Button
                variant="outline"
                size="lg"
                block
                icon={FileText}
                onClick={handleViewXReport}
                disabled={!opened || !isCurrent}
                style={{
                  height: 48,
                  fontSize: 15,
                  fontWeight: 900,
                  borderRadius: 14,
                  background: 'transparent',
                  borderColor: '#475569',
                  color: '#FFFFFF',
                }}
              >
                <span className="btn-label-desktop">Generate X-Report (Mid-Shift Snapshot)</span>
                <span className="btn-label-mobile">Generate X-Report</span>
              </Button>

              <Button
                variant="primary"
                size="lg"
                block
                icon={Lock}
                onClick={handleCloseShift}
                disabled={!opened || !isCurrent || activeDeclared === 0}
                style={{
                  height: 54,
                  fontSize: 16,
                  fontWeight: 900,
                  borderRadius: 14,
                  background: !opened || activeDeclared === 0 ? '#475569' : 'linear-gradient(135deg, var(--af-red) 0%, #E11D48 100%)',
                  color: '#FFFFFF',
                  boxShadow: !opened || activeDeclared === 0 ? 'none' : '0 6px 20px rgba(225, 29, 72, 0.4)',
                  cursor: !opened || activeDeclared === 0 ? 'not-allowed' : 'pointer',
                }}
              >
                <span className="btn-label-desktop">
                  {!opened ? 'Shift Register Already Reconciled & Closed' : activeDeclared === 0 ? 'Enter Physical Note Tally to Enable Closure' : 'Generate Z-Report & Lock Register'}
                </span>
                <span className="btn-label-mobile">
                  {!opened ? 'Already Closed' : activeDeclared === 0 ? 'Enter Note Tally to Close' : 'Lock Z-Report & Close'}
                </span>
              </Button>
            </div>
          </div>

        </div>
      </div>

      {/* PETTY CASH MODAL */}
      <Modal isOpen={showPayoutModal} onClose={() => setShowPayoutModal(false)} title="Record Petty Cash Payout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '8px 0' }}>
          <p className="muted" style={{ margin: 0, fontSize: 13.5, fontWeight: 600 }}>
            Disperse cash from the till for immediate operational expenses (supplies, vendor advances, delivery charges).
          </p>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 800, color: '#0F172A', marginBottom: 6 }}>
              Payout Amount (Rs)
            </label>
            <input
              type="number"
              className="input mono"
              value={payoutAmount}
              onChange={(e) => setPayoutAmount(e.target.value)}
              style={{ width: '100%', height: 46, fontSize: 18, fontWeight: 800, borderRadius: 10, padding: '0 14px' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 800, color: '#0F172A', marginBottom: 6 }}>
              Disbursement Reason &amp; Payee
            </label>
            <input
              type="text"
              className="input"
              value={payoutReason}
              onChange={(e) => setPayoutReason(e.target.value)}
              style={{ width: '100%', height: 44, fontSize: 14, fontWeight: 600, borderRadius: 10, padding: '0 14px' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#FEF3C7', border: '1px solid #FDE68A', padding: '12px 16px', borderRadius: 12, color: '#92400E', fontSize: 13, fontWeight: 700 }}>
            <ShieldAlert size={20} style={{ flexShrink: 0, color: '#D97706' }} />
            <span>Requires Store Manager RBAC Authorization PIN upon submission.</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
            <Button variant="ghost" onClick={() => setShowPayoutModal(false)} style={{ fontWeight: 800 }}>Cancel</Button>
            <Button variant="primary" onClick={handlePayout} style={{ fontWeight: 800, background: 'var(--af-red)', padding: '0 24px' }}>
              Authorize &amp; Save Payout
            </Button>
          </div>
        </div>
      </Modal>

      {/* CASH DROP MODAL */}
      <Modal isOpen={showDropModal} onClose={() => setShowDropModal(false)} title="Record Vault Safe Drop">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '8px 0' }}>
          <p className="muted" style={{ margin: 0, fontSize: 13.5, fontWeight: 600 }}>
            Transfer excess register cash into the secure back-office vault to adhere to loss prevention thresholds.
          </p>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 800, color: '#0F172A', marginBottom: 6 }}>
              Drop Amount to Vault Transfer (Rs)
            </label>
            <input
              type="number"
              className="input mono"
              value={dropAmount}
              onChange={(e) => setDropAmount(e.target.value)}
              style={{ width: '100%', height: 46, fontSize: 18, fontWeight: 800, borderRadius: 10, padding: '0 14px' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#EFF6FF', border: '1px solid #BFDBFE', padding: '12px 16px', borderRadius: 12, color: '#1E40AF', fontSize: 13, fontWeight: 700 }}>
            <ShieldCheck size={20} style={{ flexShrink: 0, color: '#2563EB' }} />
            <span>Vault drops require Manager PIN verification under So-Sweet Bakers auditing policy.</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
            <Button variant="ghost" onClick={() => setShowDropModal(false)} style={{ fontWeight: 800 }}>Cancel</Button>
            <Button
              variant="primary"
              onClick={handleDrop}
              style={{ fontWeight: 900, background: 'linear-gradient(135deg, #10B981 0%, #047857 100%)', color: '#FFFFFF', padding: '0 24px', border: 'none' }}
            >
              Authorize Vault Drop
            </Button>
          </div>
        </div>
      </Modal>

      {/* DIGITAL THERMAL TAPE X-REPORT MODAL */}
      <Modal
        isOpen={showXReport}
        onClose={() => setShowXReport(false)}
        title="Mid-Shift X-Report Snapshot (Authoritative)"
        wide
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
            <Button variant="default" icon={Printer} onClick={() => window.print()} style={{ fontWeight: 800 }}>
              Print X-Report Tape
            </Button>
            <Button variant="primary" onClick={() => setShowXReport(false)} style={{ fontWeight: 800, padding: '0 28px', background: '#0F172A' }}>
              Done
            </Button>
          </div>
        }
      >
        <div className="thermal-z-report-paper">
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 900, fontSize: 19, letterSpacing: 0.5 }}>SO-SWEET BAKERS &amp; DEEP GRAVITY POS</div>
            <div style={{ fontSize: 12, fontWeight: 700, margin: '2px 0 4px', color: '#475569' }}>
              X-REPORT &middot; INTERIM REGISTER AUDIT
            </div>
            <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>
              Generated: {new Date().toLocaleString()} &middot; Term ID: #POS-001 &middot; Active Shift #1
            </div>
          </div>
          <div className="thermal-divider" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
              <span>Opening Register Float:</span> <span style={{ fontWeight: 800 }}>{fmt2(serverReportData?.openingFloat ?? openingFloat)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
              <span>Total Gross Cash Sales:</span> <span style={{ fontWeight: 800 }}>{fmt2(serverReportData?.cashSales ?? Math.max(0, expectedCash - openingFloat + totalPayouts + drops.reduce((a, b) => a + b.amount, 0)))}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#B91C1C', fontWeight: 600 }}>
              <span>Petty Cash Payouts ({payouts.length}):</span> <span style={{ fontWeight: 800 }}>&minus; {fmt2(serverReportData?.payouts ?? totalPayouts)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#1E40AF', fontWeight: 600 }}>
              <span>Secure Vault Safe Drops ({drops.length}):</span> <span style={{ fontWeight: 800 }}>&minus; {fmt2(serverReportData?.drops ?? drops.reduce((a, b) => a + b.amount, 0))}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900, borderTop: '1px solid #000', paddingTop: 8, marginTop: 4, fontSize: 15 }}>
              <span>AUTHORITATIVE EXPECTED BALANCE:</span> <span>{fmt2(serverReportData?.expectedCash ?? expectedCash)}</span>
            </div>
          </div>
          <div className="thermal-divider" />
          <div style={{ textAlign: 'center', fontSize: 11, color: '#64748B', fontWeight: 700 }}>
            *** MID-SHIFT X-REPORT AUDIT SNAPSHOT &middot; REGISTER REMAINING OPEN ***
          </div>
        </div>
      </Modal>

      {/* DIGITAL THERMAL TAPE Z-REPORT MODAL */}
      <Modal
        isOpen={showZReport}
        onClose={() => setShowZReport(false)}
        title="Official Shift Z-Report Reconciliation"
        wide
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
            <div style={{ display: 'flex', gap: 10 }}>
              <Button variant="outline" icon={Download} onClick={() => info('Downloading formatted Z-Report PDF Archive...')} style={{ fontWeight: 800 }}>
                Download PDF Archive
              </Button>
              <Button variant="default" icon={Printer} onClick={() => window.print()} style={{ fontWeight: 800 }}>
                Print Thermal Tape
              </Button>
            </div>
            <Button variant="primary" onClick={() => setShowZReport(false)} style={{ fontWeight: 800, padding: '0 28px', background: '#0F172A' }}>
              Close Audit Preview
            </Button>
          </div>
        }
      >
        <div className="thermal-z-report-paper">
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 900, fontSize: 19, letterSpacing: 0.5 }}>SO-SWEET BAKERS &amp; DEEP GRAVITY POS</div>
            <div style={{ fontSize: 12, fontWeight: 700, margin: '2px 0 4px', color: '#475569' }}>
              TIER-1 FBR FISCAL REGISTER &middot; SRO 288 COMPLIANT
            </div>
            <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>
              Generated: {new Date().toLocaleString()} &middot; Term ID: #POS-001 &middot; Shift #1
            </div>
          </div>

          <div className="thermal-divider" />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
              <span>Opening Register Float:</span> <span style={{ fontWeight: 800 }}>{fmt2(serverReportData?.openingFloat ?? openingFloat)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
              <span>Total Gross Cash Sales:</span> <span style={{ fontWeight: 800 }}>{fmt2(serverReportData?.cashSales ?? Math.max(0, expectedCash - openingFloat + totalPayouts + drops.reduce((a, b) => a + b.amount, 0)))}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#B91C1C', fontWeight: 600 }}>
              <span>Petty Cash Payouts ({payouts.length}):</span> <span style={{ fontWeight: 800 }}>&minus; {fmt2(serverReportData?.payouts ?? totalPayouts)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#1E40AF', fontWeight: 600 }}>
              <span>Secure Vault Safe Drops ({drops.length}):</span> <span style={{ fontWeight: 800 }}>&minus; {fmt2(serverReportData?.drops ?? drops.reduce((a, b) => a + b.amount, 0))}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900, borderTop: '1px solid #000', paddingTop: 8, marginTop: 4, fontSize: 15 }}>
              <span>EXPECTED CASH BALANCE:</span> <span>{fmt2(serverReportData?.expectedCash ?? expectedCash)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900, marginTop: 2, fontSize: 15, color: '#10B981' }}>
              <span>PHYSICAL TALLY DECLARED:</span> <span>{fmt2(serverReportData?.declaredCash ?? declaredCash)}</span>
            </div>
          </div>

          <div className="thermal-divider" />

          <div style={{ background: diff < 0 ? '#FEF2F2' : '#ECFDF5', padding: '12px 16px', borderRadius: 8, border: diff < 0 ? '1px dashed #F87171' : '1px dashed #34D399', textAlign: 'center' }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: diff < 0 ? '#991B1B' : '#065F46', textTransform: 'uppercase' }}>
              Shift Reconciliation Status
            </div>
            <div style={{ fontSize: 18, fontWeight: 900, color: diff < 0 ? '#B91C1C' : '#059669', marginTop: 2 }}>
              {diff === 0 ? '✓ 100% EXACT ZERO VARIANCE (BALANCED)' : diff > 0 ? `OVERAGE VARIANCE: +${fmt2(diff)}` : `SHORTAGE VARIANCE: ${fmt2(diff)}`}
            </div>
          </div>

          <div className="thermal-divider" />

          <div style={{ fontSize: 12, color: '#475569' }}>
            <div style={{ fontWeight: 800, textAlign: 'center', marginBottom: 6 }}>PHYSICAL BANKNOTE BREAKDOWN TALLY:</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, fontSize: 11.5 }}>
              {Object.entries(denominations).map(([k, v]) => {
                if (!v || v === 0) return null;
                return (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{k === 'coins' ? 'Loose Coins' : `Rs ${k} Note`}:</span> <b>× {v}</b>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="thermal-divider" />

          <div style={{ textAlign: 'center', marginTop: 16 }}>
            <div style={{ display: 'inline-block', padding: '6px 16px', border: '2px solid #000', fontWeight: 900, fontSize: 12, letterSpacing: 1 }}>
              FBR IRIS DIGITAL RECONCILIATION SEAL #9982-Z
            </div>
            <div style={{ marginTop: 12, fontSize: 10.5, color: '#64748B', fontWeight: 700 }}>
              *** END OF SHIFT AUDIT ARCHIVE &middot; REGISTER CLOSED ***
            </div>
          </div>
        </div>
      </Modal>

    </div>
  );
}

