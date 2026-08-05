import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useSessionStore } from '../store/useSessionStore';
import { useNetworkStore } from '../store/useNetworkStore';
import { useCartStore } from '../store/useCartStore';
import { useTranslation } from '../i18n';
import { ToastContainer } from '../components/common/Toast';
import { PinModal } from '../components/common/PinModal';
import {
  ShoppingCart,
  CreditCard,
  Package,
  Boxes,
  Users,
  BarChart3,
  DollarSign,
  Settings,
  Globe,
  Wifi,
  WifiOff,
  LogOut,
  Clock,
  Calendar,
  ShieldCheck,
  MapPin,
  ChevronDown,
  Bell,
  User,
  Menu,
  CheckCircle2,
  X
} from 'lucide-react';

const LOGO_URL = "https://alfatah.pk/cdn/shop/files/logo_white_1.png";

export function AppShell() {
  const { branch, register, employee, logout } = useSessionStore();
  const { online, toggleOnline, fbrQueue } = useNetworkStore();
  const { heldOrders } = useCartStore();
  const { lang, toggleLang } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [clock, setClock] = useState(new Date().toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  const [currentDate, setCurrentDate] = useState(new Date().toLocaleDateString('en-PK', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }));
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      setClock(now.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setCurrentDate(now.toLocaleDateString('en-PK', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { path: '/checkout', label: 'Checkout', icon: ShoppingCart, badge: heldOrders.length > 0 ? heldOrders.length : null },
    { path: '/payment', label: 'Payment', icon: CreditCard },
    { path: '/orders', label: 'Orders', icon: Package },
    { path: '/inventory', label: 'Inventory', icon: Boxes },
    { path: '/customers', label: 'Customers', icon: Users },
    { path: '/reports', label: 'Reports', icon: BarChart3, badge: fbrQueue.length > 0 ? fbrQueue.length : null },
    { path: '/drawer', label: 'Drawer', icon: DollarSign },
    { path: '/admin', label: 'Admin & Settings', icon: Settings },
  ];

  return (
    <div className={`app-container ${isMobileMenuOpen ? 'mobile-menu-active' : ''}`}>

      {/* MOBILE HEADER BAR */}
      <div className="mobile-header-bar">
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="mobile-menu-toggle"
          title="Toggle Navigation Menu"
        >
          {isMobileMenuOpen ? <X size={22} style={{ color: 'var(--af-red)' }} /> : <Menu size={22} style={{ color: '#475569' }} />}
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <img
            src={LOGO_URL}
            alt="Al-Fatah"
            style={{
              height: 22,
              objectFit: 'contain',
              filter: 'brightness(0) saturate(100%) invert(14%) sepia(87%) saturate(6012%) hue-rotate(346deg) brightness(91%) contrast(97%)'
            }}
          />
        </div>
        <div style={{ background: 'rgba(200, 16, 46, 0.08)', color: 'var(--af-red)', padding: '4px 10px', borderRadius: 99, fontSize: 11, fontWeight: 900 }}>
          REG #{register || 1}
        </div>
      </div>

      {/* MOBILE DRAWER OVERLAY */}
      {isMobileMenuOpen && (
        <div className="mobile-drawer-overlay" onClick={() => setIsMobileMenuOpen(false)} />
      )}

      {/* LEFT NAVIGATION SIDEBAR CARD */}
      <div className={`sidenav-card-white ${isMobileMenuOpen ? 'mobile-open' : ''}`}>
        <div>
          {/* BRAND LOGO HEADER */}
          <div className="sidenav-brand-header" onClick={() => { window.location.reload(); setIsMobileMenuOpen(false); }} style={{ cursor: 'pointer' }} title="Reload POS System">
            <div className="brand-logo-box">
              <img
                src={LOGO_URL}
                alt="Al-Fatah"
                style={{
                  height: 32,
                  objectFit: 'contain',
                  filter: 'brightness(0) saturate(100%) invert(14%) sepia(87%) saturate(6012%) hue-rotate(346deg) brightness(91%) contrast(97%)'
                }}
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            </div>
            {/* Close button inside sidebar on mobile */}
            <button
              type="button"
              className="mobile-close-btn"
              onClick={(e) => { e.stopPropagation(); setIsMobileMenuOpen(false); }}
              style={{ display: 'none', background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}
            >
              <X size={18} style={{ color: '#64748B' }} />
            </button>
          </div>

          {/* STORE BRANCH LOCATION CARD BOX */}
          <div className="store-location-card" title="Active Store Branch & Register Location">
            <div className="left-grp" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(200, 16, 46, 0.08)', color: 'var(--af-red)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <MapPin size={18} strokeWidth={2.5} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {branch?.name || 'Valencia Market'}
                </div>
                <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>
                  {branch?.city || 'Lahore'} &middot; Reg #{register || 1}
                </div>
              </div>
            </div>
          </div>

          {/* NAVIGATION PILLS LIST */}
          <div className="nav-pills-stack">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname.startsWith(item.path);
              return (
                <div
                  key={item.path}
                  className={`nav-pill-btn ${isActive ? 'active' : ''}`}
                  onClick={() => { navigate(item.path); setIsMobileMenuOpen(false); }}
                >
                  <div className="left-grp">
                    <Icon size={19} strokeWidth={2.2} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && <span className="nav-badge">{item.badge}</span>}
                </div>
              );
            })}
          </div>
        </div>

        {/* BOTTOM SIDEBAR CONTROLS */}
        <div className="sidenav-footer-controls">

          {/* FBR ONLINE / OFFLINE TOGGLE CHIP */}
          <div className="sidenav-status-chip" onClick={() => { toggleOnline(); setIsMobileMenuOpen(false); }} title="Click to test real-time online / offline FBR switching">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {online ? (
                <>
                  <Wifi size={16} style={{ color: '#10B981' }} />
                  <span style={{ color: '#10B981' }}>FBR ONLINE</span>
                </>
              ) : (
                <>
                  <WifiOff size={16} style={{ color: '#F59E0B' }} />
                  <span style={{ color: '#D97706' }}>OFFLINE QUEUE</span>
                </>
              )}
            </div>
            {!online && <span className="nav-badge" style={{ background: '#F59E0B', color: '#fff' }}>{fbrQueue.length}</span>}
          </div>

          {/* BILINGUAL EN/UR DUO TOGGLE CHIP */}
          <div className="sidenav-status-chip" onClick={() => { toggleLang(); setIsMobileMenuOpen(false); }} title="Switch Interface Language (English / Urdu)">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Globe size={16} style={{ color: 'var(--af-gold)' }} />
              <span>{lang === 'en' ? 'EN / English' : 'UR / اردو'}</span>
            </div>
            <span style={{ fontSize: 10.5, fontWeight: 800, color: '#64748B' }}>SWITCH</span>
          </div>

          {/* LOG OUT BUTTON PILL */}
          <div className="logout-btn-pill" onClick={() => { logout(); setIsMobileMenuOpen(false); }} title="Sign Out of Register Console">
            <span>Log Out</span>
            <LogOut size={17} strokeWidth={2.4} />
          </div>

        </div>
      </div>

      {/* MAIN WORKSPACE COLUMN */}
      <div className="main-body-column">

        {/* TOP HEADER STATUS CONTAINER CARD */}
        <div className="top-header-strip">
          {/* LEFT STRIP: FISCAL COMPLIANCE & CLOCK */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ background: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: 16, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 800, color: '#0F172A' }}>
              <ShieldCheck size={18} style={{ color: 'var(--af-gold)' }} />
              <span>Tier-1 FBR Integrated &middot; SRO 288(I)/2026</span>
            </div>

            {/* LIVE CURRENT DATE CHIP */}
            <div style={{ background: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: 16, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 800, color: '#334155' }}>
              <Calendar size={16} style={{ color: '#0EA5E9' }} />
              <span>{currentDate}</span>
            </div>

            {/* LIVE CLOCK WITH SECONDS CHIP */}
            <div style={{ background: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: 16, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 800, color: '#0F172A', minWidth: 125, fontVariantNumeric: 'tabular-nums' }}>
              <Clock size={16} style={{ color: 'var(--af-red)' }} />
              <span className="mono" style={{ fontVariantNumeric: 'tabular-nums' }}>{clock}</span>
            </div>
          </div>

          {/* RIGHT STRIP: ALERTS & CASHIER PROFILE CHIP */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{ width: 48, height: 48, background: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', position: 'relative', transition: '0.15s' }}
              title="POS Register Notifications & FBR Fiscal Log"
              onMouseOver={(e) => { e.currentTarget.style.borderColor = '#CBD5E1'; e.currentTarget.style.background = '#F1F5F9'; }}
              onMouseOut={(e) => { e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.background = '#F8FAFC'; }}
            >
              <Bell size={20} style={{ color: '#475569' }} />
              <span style={{ position: 'absolute', top: 11, right: 12, width: 8, height: 8, borderRadius: '50%', background: 'var(--af-red)' }} />
            </div>

            {/* CASHIER PROFILE CARD (JAMES LUBIN COUNTER 1 STYLE) */}
            <div className="employee-profile-chip">
              <div style={{ width: 38, height: 38, borderRadius: 14, background: 'var(--af-red)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 15 }}>
                <User size={19} strokeWidth={2.4} />
              </div>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 900, color: '#0F172A', lineHeight: 1.2 }}>
                  {employee?.name || 'Staff Cashier'}
                </div>
                <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600 }}>
                  Counter {register || 1} &middot; {employee?.role ? employee.role.toUpperCase() : 'CASHIER'}
                </div>
              </div>
              <ChevronDown size={15} style={{ color: '#94A3B8', marginLeft: 2 }} />
            </div>
          </div>
        </div>

        {/* ACTIVE ROUTE VIEW AREA */}
        <div className="view">
          <div className="view-scroll" id="viewRoot">
            <Outlet />
          </div>
        </div>

      </div>

      {/* GLOBAL OVERLAYS */}
      <ToastContainer />
      <PinModal />
    </div>
  );
}
