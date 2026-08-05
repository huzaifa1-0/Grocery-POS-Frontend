import React, { useEffect } from 'react';
import { useSessionStore } from '../store/useSessionStore';
import { useToast } from '../hooks/useToast';
import { MapPin, User, Mail, Lock, ArrowLeft, ShieldCheck } from 'lucide-react';

// Import the local POS checkout image asset for the left banner
import leftsidePosImg from '../assets/leftside-POS-image.jpg';

const LOGO_URL = "https://alfatah.pk/cdn/shop/files/logo_white_1.png";

export function LoginLayout() {
  const {
    branches,
    employees,
    fetchSessionData,
    loginStep,
    branch,
    pendingEmployee,
    pinEntry,
    selectBranch,
    selectEmployee,
    appendPin,
    clearPin,
    backStep,
  } = useSessionStore();
  const { error } = useToast();

  useEffect(() => {
    fetchSessionData();
  }, [fetchSessionData]);

  const handleDigitClick = (digit) => {
    appendPin(
      digit,
      () => {},
      (err) => error(err)
    );
  };

  return (
    <div className="login-screen">
      <div className="login-split-container">
        
        {/* LEFT PILLAR: SUPERMARKET POS CHECKOUT IMAGERY */}
        <div className="login-image-column">
          <img
            src={leftsidePosImg}
            alt="Al-Fatah Supermarket POS Checkout"
            className="login-image-banner"
          />
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              background: 'linear-gradient(to top, rgba(15, 23, 42, 0.95) 0%, rgba(15, 23, 42, 0.6) 55%, transparent 100%)',
              padding: '50px 40px 38px',
              color: '#fff',
            }}
          >
            <div className="hstack gap-8" style={{ color: 'var(--af-gold)', fontWeight: 800, fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 8 }}>
              <ShieldCheck size={18} /> Tier-1 FBR Integrated Retailer
            </div>
            <div style={{ fontSize: 28, fontWeight: 900, lineHeight: 1.2, letterSpacing: '-0.02em', color: '#FFFFFF', textShadow: '0 2px 10px rgba(0,0,0,0.3)' }}>
              Seamless Point of Sale &amp; Enterprise Retail Checkout.
            </div>
            <div style={{ fontSize: 14.5, color: '#CBD5E1', marginTop: 8, fontWeight: 500 }}>
              Al-Fatah Departmental Store &middot; Fast, reliable omnichannel processing.
            </div>
          </div>
        </div>

        {/* RIGHT PILLAR: WHITE SIGN-IN CARD */}
        <div className="login-form-column">
          <div className="login-card-white">
            
            {/* BRAND LOGO HEADER */}
            <div className="login-header">
              <div style={{ marginBottom: 4, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <img
                  src={LOGO_URL}
                  alt="Al-Fatah"
                  style={{
                    height: 56,
                    objectFit: 'contain',
                    // CSS Filter converting white PNG to Al-Fatah Brand Crimson Red (#C8102E)
                    filter: 'brightness(0) saturate(100%) invert(14%) sepia(87%) saturate(6012%) hue-rotate(346deg) brightness(91%) contrast(97%)'
                  }}
                  onError={(e) => {
                    e.target.style.display = 'none';
                    if (e.target.nextSibling) e.target.nextSibling.style.display = 'block';
                  }}
                />
                <div className="fallback-text-logo" style={{ display: 'none', fontWeight: 900, fontSize: 32, color: 'var(--af-red-dark)' }}>
                  AL-FATAH
                </div>
              </div>
              <div className="login-subhead">Point Of Sale</div>
              <div className="login-title">Sign-In</div>
            </div>

            {/* STEP 1: SELECT STORE BRANCH */}
            {loginStep === 'branch' && (
              <>
                <div style={{ fontSize: 13, fontWeight: 800, color: '#475569', marginBottom: 2, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Select Store Branch Location:
                </div>
                <div className="branch-list-clean">
                  {branches.length === 0 ? (
                    <div
                      style={{
                        padding: '24px 18px',
                        textAlign: 'center',
                        background: '#EFF6FF',
                        border: '1.5px dashed #3B82F6',
                        borderRadius: 14,
                        margin: '12px 0',
                        color: '#1E40AF',
                      }}
                    >
                      <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 6 }}>
                        🏢 No Store Branches Found
                      </div>
                      <p style={{ fontSize: 13, margin: '0 0 16px 0', color: '#334155', lineHeight: 1.5 }}>
                        All mock branches have been removed. Use the button below to log in directly to the Admin Dashboard and deploy your custom retail locations & staff members.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          useSessionStore.setState({
                            employee: { id: 'SYS-ADMIN', name: 'Executive Admin', role: 'Owner/Executive', branch: 'Setup' },
                            branch: { id: 'SETUP', name: 'Enterprise Setup Hub', city: 'System', format: 'Admin' },
                            loginStep: 'loggedIn',
                            pinEntry: '',
                            pendingEmployee: null,
                          });
                        }}
                        style={{
                          background: '#2563EB',
                          color: '#FFFFFF',
                          fontWeight: 800,
                          fontSize: 14,
                          padding: '12px 20px',
                          borderRadius: 99,
                          border: 'none',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)',
                          transition: 'all 0.2s',
                        }}
                      >
                        <ShieldCheck size={18} />
                        ⚡ Launch Admin Setup Dashboard
                      </button>
                    </div>
                  ) : (
                    branches.map((b) => (
                      <div
                        key={b.id}
                        className="login-input-row"
                        onClick={() => selectBranch(b.id)}
                      >
                        <div>
                          <div className="title">{b.name} Branch</div>
                          <div className="sub">{b.city} &middot; {b.format}</div>
                        </div>
                        <MapPin size={22} className="login-input-icon" />
                      </div>
                    ))
                  )}
                </div>
              </>
            )}

            {/* STEP 2: SELECT CASHIER / STAFF ACCOUNT */}
            {loginStep === 'employee' && (
              <>
                <div className="hstack flex-between" style={{ marginBottom: 4 }}>
                  <span style={{ fontSize: 13, fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Select Staff Employee Email:
                  </span>
                  <a
                    onClick={backStep}
                    style={{ fontSize: 13, color: 'var(--af-red)', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <ArrowLeft size={14} /> Change Branch
                  </a>
                </div>

                <div className="login-employees-clean">
                  {(() => {
                    const branchEmployees = employees.filter(
                      (emp) => (emp.branchId || emp.branch || 'BR-VAL') === (branch?.id || 'BR-VAL')
                    );
                    if (branchEmployees.length === 0) {
                      return (
                        <div
                          style={{
                            padding: '24px 16px',
                            textAlign: 'center',
                            background: '#FEF2F2',
                            border: '1.5px dashed #F87171',
                            borderRadius: 14,
                            color: '#991B1B',
                            fontWeight: 700,
                            fontSize: 14,
                            marginTop: 10
                          }}
                        >
                          ⚠️ No staff personnel are currently assigned to {branch?.name || 'this store branch'}.<br />
                          Please reassign or register staff via the Admin Dashboard.
                        </div>
                      );
                    }
                    return branchEmployees.map((emp) => (
                      <div
                        key={emp.id}
                        className="login-input-row"
                        onClick={() => selectEmployee(emp.id)}
                      >
                        <div className="hstack gap-12">
                          <div
                            style={{
                              width: 40,
                              height: 40,
                              borderRadius: '50%',
                              background: 'var(--af-red-light)',
                              color: 'var(--af-red-dark)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 800,
                              fontSize: 15,
                              flexShrink: 0,
                              border: '1.5px solid rgba(200, 16, 46, 0.2)'
                            }}
                          >
                            {emp.name.charAt(0)}
                          </div>
                          <div>
                            <div className="title">{emp.name}</div>
                            <div className="sub">{emp.id}@alfatah.pk &middot; {emp.role}</div>
                          </div>
                        </div>
                        <Mail size={20} className="login-input-icon" />
                      </div>
                    ));
                  })()}
                </div>
              </>
            )}

            {/* STEP 3: PIN / PASSWORD AUTHENTICATION */}
            {loginStep === 'pin' && pendingEmployee && (
              <>
                {/* Selected employee email display */}
                <div className="login-input-row" style={{ cursor: 'default', background: '#F8FAFC', padding: '12px 18px', borderColor: '#CBD5E1' }}>
                  <div>
                    <div className="sub" style={{ margin: 0, fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: '#64748B' }}>Selected Account</div>
                    <div className="title" style={{ fontSize: 15, marginTop: 2 }}>{pendingEmployee.name} ({pendingEmployee.id}@alfatah.pk)</div>
                  </div>
                  <User size={20} style={{ color: 'var(--af-red)' }} />
                </div>

                {/* Password / PIN Input display Box */}
                <div className="pin-display-box">
                  <span>
                    {pinEntry.length > 0
                      ? '•'.repeat(pinEntry.length)
                      : <span style={{ fontSize: 15.5, color: '#94A3B8', fontWeight: 600, letterSpacing: 'normal' }}>Enter 4-Digit Password / PIN...</span>}
                  </span>
                  <Lock size={22} style={{ color: pinEntry.length > 0 ? 'var(--af-red-dark)' : '#94A3B8' }} />
                </div>

                <div className="hstack flex-between" style={{ fontSize: 12.5, marginTop: -4 }}>
                  <a onClick={backStep} style={{ color: '#64748B', fontWeight: 800, cursor: 'pointer', textDecoration: 'underline' }}>
                    Switch Staff User
                  </a>
                  <span style={{ color: '#64748B', fontWeight: 600 }}>
                    Enter your configured 4-digit PIN
                  </span>
                </div>

                {/* Clean Light PIN Keypad */}
                <div className="pin-pad-light">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '←'].map((key, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="pin-key-light"
                      onClick={() => {
                        if (key === 'C' || key === '←') clearPin();
                        else handleDigitClick(String(key));
                      }}
                    >
                      {key}
                    </button>
                  ))}
                </div>

                {/* Primary Red Login Action Button */}
                <button
                  type="button"
                  className="login-btn-red"
                  disabled={pinEntry.length < 4}
                  onClick={() => handleDigitClick('')}
                >
                  Login
                </button>
              </>
            )}

            {/* FOOTER CALL TO ACTION & SYSTEM BOOTSTRAP */}
            <div style={{ marginTop: 24, textAlign: 'center' }}>
              <div className="login-footer-link" style={{ marginBottom: 12 }}>
                New to Al-Fatah? <b>Contact Store Admin / HR</b>
              </div>
              <button
                type="button"
                onClick={() => {
                  useSessionStore.setState({
                    employee: { id: 'SYS-ADMIN', name: 'Executive Admin', role: 'Owner/Executive', branch: 'Setup' },
                    branch: { id: 'SETUP', name: 'Enterprise Setup Hub', city: 'System', format: 'Admin' },
                    loginStep: 'loggedIn',
                    pinEntry: '',
                    pendingEmployee: null,
                  });
                }}
                style={{
                  background: 'transparent',
                  color: '#2563EB',
                  border: '1px solid #BFDBFE',
                  padding: '6px 14px',
                  borderRadius: 99,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 0.2s',
                }}
              >
                <ShieldCheck size={14} /> ⚡ Direct Admin Setup (Bypass PIN)
              </button>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
