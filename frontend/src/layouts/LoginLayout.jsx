import React, { useEffect } from 'react';
import { useSessionStore } from '../store/useSessionStore';
import { useToast } from '../hooks/useToast';
import { MapPin, User, Mail, Lock, ArrowLeft, ShieldCheck } from 'lucide-react';

// Import the local POS checkout image asset for the left banner
import leftsidePosImg from '../assets/leftside-POS-image.png';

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

  const isPortal = branch?.id === 'ADMIN-PORTAL';
  const branchEmployees = employees.filter((emp) => {
    if (isPortal) {
      return (
        emp.role === 'Owner/Executive' ||
        emp.role === 'Regional/Multi-branch Admin' ||
        emp.role === 'System Administrator'
      );
    }
    return (
      emp.role !== 'Owner/Executive' &&
      emp.role !== 'Regional/Multi-branch Admin' &&
      emp.role !== 'System Administrator' &&
      (emp.branchId || emp.branch || 'BR-VAL') === (branch?.id || 'BR-VAL')
    );
  });

  useEffect(() => {
    fetchSessionData();
  }, [fetchSessionData]);

  useEffect(() => {
    // Set initial state representation in history
    if (window.history.state?.step === undefined) {
      window.history.replaceState({ step: 'branch' }, '');
    }

    const handlePopState = (event) => {
      if (loginStep !== 'loggedIn') {
        const state = event.state;
        if (state && state.step) {
          if (state.step === 'branch') {
            useSessionStore.setState({ loginStep: 'branch', branch: null, pendingEmployee: null });
          } else if (state.step === 'employee') {
            useSessionStore.setState({ loginStep: 'employee', pendingEmployee: null });
          } else if (state.step === 'pin') {
            useSessionStore.setState({ loginStep: 'pin' });
          }
        } else {
          useSessionStore.setState({ loginStep: 'branch', branch: null, pendingEmployee: null });
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [loginStep]);

  const handleSelectBranch = (branchId) => {
    selectBranch(branchId);
    window.history.pushState({ step: 'employee' }, '');
  };

  const handleSelectAdminPortal = () => {
    useSessionStore.setState({
      branch: { id: 'ADMIN-PORTAL', name: 'Executive Portal', city: 'System', format: 'Admin' },
      loginStep: 'employee',
      pendingEmployee: null,
      pinEntry: ''
    });
    window.history.pushState({ step: 'employee' }, '');
  };

  const handleSelectEmployee = (empId) => {
    selectEmployee(empId);
    window.history.pushState({ step: 'pin' }, '');
  };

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
            alt="So-Sweet Bakers POS Checkout"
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
              So-Sweet Bakers &middot; Fast, reliable omnichannel processing.
            </div>
          </div>
        </div>

        {/* RIGHT PILLAR: WHITE SIGN-IN CARD */}
        <div className="login-form-column">
          <div className="login-card-white">
            
            {/* BRAND LOGO HEADER */}
            <div className="login-header">
              <div style={{ marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--af-red)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, boxShadow: '0 4px 12px rgba(200, 16, 46, 0.25)' }}>
                  🍰
                </div>
                <div style={{ fontWeight: 900, fontSize: 30, color: 'var(--af-red-dark)', letterSpacing: '-0.5px' }}>
                  So-Sweet Bakers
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
                    <>
                      {/* Special Admin/Executive Portal login card */}
                      <div
                        className="login-input-row"
                        style={{
                          borderColor: '#BFDBFE',
                          background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
                          boxShadow: '0 4px 12px rgba(37, 99, 235, 0.05)',
                          marginBottom: 8
                        }}
                        onClick={handleSelectAdminPortal}
                      >
                        <div>
                          <div className="title" style={{ color: '#1E40AF', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900 }}>
                            🛡️ Admin / Executive Portal
                          </div>
                          <div className="sub" style={{ color: '#2563EB', fontWeight: 600 }}>Enterprise dashboard & settings management</div>
                        </div>
                        <ShieldCheck size={22} style={{ color: '#2563EB' }} />
                      </div>

                      <div style={{ margin: '14px 0 10px', fontSize: 10.5, fontWeight: 800, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'center' }}>
                        — Or Select Store Branch Terminal —
                      </div>

                      {branches.map((b) => (
                        <div
                          key={b.id}
                          className="login-input-row"
                          onClick={() => handleSelectBranch(b.id)}
                        >
                          <div>
                            <div className="title">{b.name} Branch</div>
                            <div className="sub">{b.city} &middot; {b.format}</div>
                          </div>
                          <MapPin size={22} className="login-input-icon" />
                        </div>
                      ))}
                    </>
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
                  {branchEmployees.length === 0 ? (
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
                  ) : (
                    branchEmployees.map((emp) => (
                      <div
                        key={emp.id}
                        className="login-input-row"
                        onClick={() => handleSelectEmployee(emp.id)}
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
                            <div className="sub">{emp.id}@sosweetbakers.com &middot; {emp.role}</div>
                          </div>
                        </div>
                        <Mail size={20} className="login-input-icon" />
                      </div>
                    ))
                  )}
                </div>
              </>
            )}

            {/* STEP 3: PIN / PASSWORD AUTHENTICATION */}
            {loginStep === 'pin' && pendingEmployee && (
              <>
                {/* Selected employee dropdown */}
                <div className="login-input-row" style={{ background: '#F8FAFC', padding: '10px 18px', borderColor: '#CBD5E1', display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: '#64748B' }}>Selected Account</span>
                    <a onClick={backStep} style={{ fontSize: 11, color: 'var(--af-red)', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <ArrowLeft size={12} /> Go Back
                    </a>
                  </div>
                  
                  {/* Select Dropdown to switch accounts easily */}
                  <select
                    value={pendingEmployee.id}
                    onChange={(e) => selectEmployee(e.target.value)}
                    style={{
                      width: '100%',
                      height: 38,
                      border: '1px solid #CBD5E1',
                      borderRadius: 8,
                      padding: '0 10px',
                      fontSize: 13.5,
                      fontWeight: 800,
                      color: '#0F172A',
                      background: '#FFFFFF',
                      cursor: 'pointer',
                      outline: 'none'
                    }}
                  >
                    {branchEmployees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.role})
                      </option>
                    ))}
                  </select>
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
                New to So-Sweet Bakers? <b>Contact Store Admin / HR</b>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
