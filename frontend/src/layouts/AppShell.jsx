import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useSessionStore } from '../store/useSessionStore';
import { useNetworkStore } from '../store/useNetworkStore';
import { useCartStore } from '../store/useCartStore';
import { useCatalogStore } from '../store/useCatalogStore';
import { useStoreNotifications } from '../hooks/useStoreNotifications';
import { useTranslation } from '../i18n';
import { ToastContainer } from '../components/common/Toast';
import { PinModal } from '../components/common/PinModal';
import { ROLE_PERMS } from '../data/employees';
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
  AlertTriangle,
  Lock,
  Server,
  Truck,
  Info,
  Layers,
  X
} from 'lucide-react';

export function AppShell() {
  const { branch, register, employee, logout } = useSessionStore();
  const { online, toggleOnline, fbrQueue } = useNetworkStore();
  const { heldOrders } = useCartStore();
  const { products = [], fetchProducts } = useCatalogStore();
  const { lang, toggleLang } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [clock, setClock] = useState(new Date().toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  const [currentDate, setCurrentDate] = useState(new Date().toLocaleDateString('en-PK', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }));
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [activeAlertTab, setActiveAlertTab] = useState('all');
  const { allAlerts, stockAlerts, registerAlerts, orderAlerts, systemAlerts, counts } = useStoreNotifications();

  const getAlertIcon = (name) => {
    switch (name) {
      case 'Box': return <Boxes size={18} />;
      case 'Truck': return <Truck size={18} />;
      case 'DollarSign': return <DollarSign size={18} />;
      case 'Lock': return <Lock size={18} />;
      case 'ShoppingCart': return <ShoppingCart size={18} />;
      case 'Package': return <Package size={18} />;
      case 'WifiOff': return <WifiOff size={18} />;
      case 'Server': return <Server size={18} />;
      case 'ShieldCheck': return <ShieldCheck size={18} />;
      default: return <AlertTriangle size={18} />;
    }
  };

  useEffect(() => {
    if (fetchProducts && (!products || products.length === 0)) {
      fetchProducts();
    }
  }, [fetchProducts, products.length]);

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

  const role = employee?.role || 'Cashier';
  const perms = ROLE_PERMS[role] || {};
  const allowedNavItems = navItems.filter((item) => {
    const key = item.path.replace('/', '');
    return perms[key] !== false;
  });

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
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 18 }}>🍰</span>
          <span style={{ fontWeight: 900, fontSize: 15, color: 'var(--af-red)', letterSpacing: '-0.3px' }}>So-Sweet Bakers</span>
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
            <div className="brand-logo-box" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--af-red)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, boxShadow: '0 4px 12px rgba(200, 16, 46, 0.25)', flexShrink: 0 }}>
                🍰
              </div>
              <span style={{ fontWeight: 900, fontSize: 19, color: 'var(--af-red)', letterSpacing: '-0.5px', whiteSpace: 'nowrap' }}>So-Sweet Bakers</span>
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
            {allowedNavItems.map((item) => {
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
            {showNotifications && (
              <div
                style={{ position: 'fixed', inset: 0, zIndex: 9998 }}
                onClick={() => setShowNotifications(false)}
              />
            )}
            <div style={{ position: 'relative' }}>
              <div
                style={{ width: 48, height: 48, background: showNotifications ? '#FEF2F2' : '#F8FAFC', border: '1.5px solid', borderColor: showNotifications ? 'var(--af-red)' : '#E2E8F0', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', position: 'relative', transition: '0.15s' }}
                title="POS Operations Hub & Multi-Module Alerts"
                onClick={() => setShowNotifications(!showNotifications)}
                onMouseOver={(e) => { if (!showNotifications) { e.currentTarget.style.borderColor = '#CBD5E1'; e.currentTarget.style.background = '#F1F5F9'; } }}
                onMouseOut={(e) => { if (!showNotifications) { e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.background = '#F8FAFC'; } }}
              >
                <Bell size={20} style={{ color: showNotifications ? 'var(--af-red)' : '#475569' }} />
                {counts.all > 0 && (
                  <span style={{ position: 'absolute', top: 6, right: 6, minWidth: 18, height: 18, borderRadius: 99, background: counts.critical > 0 ? 'var(--af-red)' : '#2563EB', color: '#FFFFFF', fontSize: 10, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px', boxShadow: '0 2px 6px rgba(220, 38, 38, 0.4)' }}>
                    {counts.all}
                  </span>
                )}
              </div>

              {showNotifications && (
                <div
                  style={{ position: 'absolute', top: 58, right: 0, width: 420, background: '#FFFFFF', border: '1.5px solid #E2E8F0', borderRadius: 22, boxShadow: '0 20px 48px -6px rgba(15, 23, 42, 0.22)', zIndex: 9999, overflow: 'hidden' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1.5px solid #F1F5F9', background: '#F8FAFC' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Layers size={20} style={{ color: 'var(--af-red)' }} />
                      <span style={{ fontSize: 15, fontWeight: 900, color: '#0F172A' }}>POS Operations Hub</span>
                    </div>
                    <span style={{ fontSize: 11.5, fontWeight: 800, background: counts.critical > 0 ? '#FEF2F2' : '#F1F5F9', color: counts.critical > 0 ? 'var(--af-red)' : '#475569', padding: '4px 10px', borderRadius: 99 }}>
                      {counts.critical > 0 ? `${counts.critical} Critical Alert${counts.critical === 1 ? '' : 's'}` : 'All System Normal'}
                    </span>
                  </div>

                  {/* FILTER TABS */}
                  <div style={{ display: 'flex', gap: 6, padding: '10px 14px', background: '#F8FAFC', borderBottom: '1.5px solid #F1F5F9', overflowX: 'auto', scrollbarWidth: 'none' }}>
                    {[
                      { id: 'all', label: `All (${counts.all})` },
                      { id: 'stock', label: `📦 Stock (${counts.stock})` },
                      { id: 'register', label: `💵 Register (${counts.register})` },
                      { id: 'orders', label: `🛒 Orders (${counts.orders})` },
                      { id: 'system', label: `📡 System (${counts.system})` },
                    ].map((tab) => {
                      const isActive = activeAlertTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setActiveAlertTab(tab.id); }}
                          style={{
                            background: isActive ? '#0F172A' : '#FFFFFF',
                            color: isActive ? '#FFFFFF' : '#475569',
                            border: '1px solid',
                            borderColor: isActive ? '#0F172A' : '#E2E8F0',
                            borderRadius: 99,
                            padding: '6px 12px',
                            fontSize: 12,
                            fontWeight: 800,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                            transition: '0.15s'
                          }}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ maxHeight: 380, overflowY: 'auto', padding: '8px 12px' }}>
                    {(() => {
                      const list = activeAlertTab === 'stock' ? stockAlerts
                        : activeAlertTab === 'register' ? registerAlerts
                        : activeAlertTab === 'orders' ? orderAlerts
                        : activeAlertTab === 'system' ? systemAlerts
                        : allAlerts;

                      if (list.length === 0) {
                        return (
                          <div style={{ padding: '36px 16px', textAlign: 'center', color: '#64748B' }}>
                            <CheckCircle2 size={36} style={{ color: '#10B981', margin: '0 auto 10px', display: 'block' }} />
                            <div style={{ fontSize: 14, fontWeight: 900, color: '#0F172A', marginBottom: 4 }}>No {activeAlertTab !== 'all' ? activeAlertTab.toUpperCase() : ''} Alerts!</div>
                            <div style={{ fontSize: 12, fontWeight: 600, color: '#64748B' }}>Every operation in this domain is operating within normal safety limits.</div>
                          </div>
                        );
                      }

                      return list.map((item) => {
                        const isCritical = item.priority === 'critical';
                        const isWarn = item.priority === 'warning';
                        const isSuccess = item.priority === 'success';

                        const iconBg = isCritical ? '#FEF2F2' : isWarn ? '#FEF3C7' : isSuccess ? '#D1FAE5' : '#EFF6FF';
                        const iconColor = isCritical ? 'var(--af-red)' : isWarn ? '#D97706' : isSuccess ? '#059669' : '#2563EB';
                        const btnBg = isCritical ? 'var(--af-red)' : isWarn ? '#D97706' : isSuccess ? '#059669' : '#2563EB';

                        return (
                          <div key={item.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', borderBottom: '1px solid #F1F5F9', gap: 12, borderRadius: 12, transition: '0.15s', cursor: 'default' }}>
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: 1, minWidth: 0 }}>
                              <div style={{ width: 42, height: 42, background: iconBg, color: iconColor, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: `1px solid ${iconColor}33`, marginTop: 2 }}>
                                {getAlertIcon(item.icon)}
                              </div>
                              <div style={{ minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                                  <span style={{ fontSize: 13.5, fontWeight: 900, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {item.title}
                                  </span>
                                  {item.badge && (
                                    <span style={{ fontSize: 10, fontWeight: 800, padding: '1px 6px', borderRadius: 6, background: iconBg, color: iconColor, flexShrink: 0 }}>
                                      {item.badge}
                                    </span>
                                  )}
                                </div>
                                <div style={{ fontSize: 12, fontWeight: 600, color: '#64748B', lineHeight: 1.3 }}>
                                  {item.description}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setShowNotifications(false);
                                navigate(item.route || '/');
                              }}
                              style={{ background: btnBg, color: '#FFFFFF', border: 'none', borderRadius: 12, padding: '8px 14px', fontSize: 11.5, fontWeight: 800, cursor: 'pointer', flexShrink: 0, transition: '0.15s', boxShadow: `0 2px 8px ${iconColor}44` }}
                            >
                              {item.actionLabel}
                            </button>
                          </div>
                        );
                      });
                    })()}
                  </div>

                  <div style={{ padding: '12px 18px', background: '#F8FAFC', borderTop: '1.5px solid #F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setShowNotifications(false);
                        navigate('/reports');
                      }}
                      style={{ background: 'transparent', color: '#475569', border: 'none', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}
                    >
                      View All Reports &rarr;
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowNotifications(false);
                        navigate('/admin');
                      }}
                      style={{ background: 'transparent', color: '#64748B', border: 'none', fontSize: 12, fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      System Settings
                    </button>
                  </div>
                </div>
              )}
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
