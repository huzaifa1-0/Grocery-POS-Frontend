import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { useCatalogStore } from '../../store/useCatalogStore';
import { useCartStore } from '../../store/useCartStore';
import { useToast } from '../../hooks/useToast';
import { UserPlus, Search, Gift, Shield, Check, AlertCircle } from 'lucide-react';
import { fmt } from '../../utils/currency';

export function CustomerAttachModal({ isOpen, onClose }) {
  const { customers, addCustomer } = useCatalogStore();
  const { attachCustomer } = useCartStore();
  const { success } = useToast();

  const [search, setSearch] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [nameError, setNameError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [emailError, setEmailError] = useState('');

  useEffect(() => {
    setNameError('');
    setPhoneError('');
    setEmailError('');
    if (!isOpen || !showNewForm) {
      setName('');
      setPhone('');
      setEmail('');
    }
  }, [isOpen, showNewForm]);

  if (!isOpen) return null;

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search) ||
      (c.email && c.email.toLowerCase().includes(search.toLowerCase()))
  );

  const handleSelect = (customer) => {
    attachCustomer(customer);
    success(`Attached loyalty customer: ${customer.name}`);
    onClose();
  };

  const validateName = (val) => {
    const trimmed = val.trim();
    if (!trimmed) return 'Full Name is required.';
    const nameRegex = /^[a-zA-Z\s.]+$/;
    if (!nameRegex.test(trimmed)) {
      return 'Name must only contain letters, spaces, and dots.';
    }
    const parts = trimmed.split(/\s+/).filter(Boolean);
    if (parts.length < 2) {
      return 'Please enter both first name and last name.';
    }
    if (trimmed.length < 5) {
      return 'Full Name must be at least 5 characters long.';
    }
    return '';
  };

  const validatePhone = (val) => {
    const trimmed = val.trim();
    if (!trimmed) return 'Mobile Number is required.';
    
    // Strip hyphens, spaces, brackets
    const cleaned = trimmed.replace(/[\s\-()]/g, '');
    
    // Check if it has any characters other than + and numbers
    const validChars = /^\+?[0-9]+$/;
    if (!validChars.test(cleaned)) {
      return 'Mobile Number must contain only digits, hyphens, and optionally +92.';
    }
    
    // Check Pakistani format rules
    if (cleaned.startsWith('+92')) {
      if (cleaned.length !== 13) {
        return 'International mobile number (+92...) must be exactly 13 characters long.';
      }
      if (cleaned[3] !== '3') {
        return 'Mobile number must start with 3 after country code (+923...).';
      }
    } else if (cleaned.startsWith('92')) {
      if (cleaned.length !== 12) {
        return 'Mobile number starting with 92 must be exactly 12 digits long.';
      }
      if (cleaned[2] !== '3') {
        return 'Mobile number must start with 3 after country code (923...).';
      }
    } else if (cleaned.startsWith('0')) {
      if (cleaned.length !== 11) {
        return 'Mobile number starting with 0 must be exactly 11 digits long.';
      }
      if (cleaned[1] !== '3') {
        return 'Mobile number must start with 03 (e.g., 0300).';
      }
    } else {
      return 'Mobile number must start with 03, 923, or +923.';
    }
    
    return '';
  };

  const validateEmail = (val) => {
    const trimmed = val.trim();
    if (!trimmed) return ''; // Optional
    
    const emailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;
    if (!emailRegex.test(trimmed)) {
      return 'Email must be a valid Gmail address (ending with @gmail.com).';
    }
    return '';
  };

  const handleCreateNew = async (e) => {
    e.preventDefault();
    const nErr = validateName(name);
    const pErr = validatePhone(phone);
    const eErr = validateEmail(email);
    
    if (nErr || pErr || eErr) {
      setNameError(nErr);
      setPhoneError(pErr);
      setEmailError(eErr);
      return;
    }
    
    const newCust = await addCustomer({ name: name.trim(), phone: phone.trim(), email: email.trim() });
    attachCustomer(newCust);
    success(`Registered & attached new VIP customer: ${newCust.name}`);
    setShowNewForm(false);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={showNewForm ? 'Register New VIP Customer' : 'Select Loyalty Customer CRM'}
      wide
    >
      <div className="vstack gap-14" style={{ padding: '4px 0' }}>
        {!showNewForm ? (
          <>
            <div className="hstack flex-between">
              <div style={{ position: 'relative', flex: 1, marginRight: 12 }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--af-muted)' }} />
                <input
                  type="text"
                  className="input"
                  style={{ paddingLeft: 36 }}
                  placeholder="Search by customer name or phone number..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Button variant="gold" size="sm" icon={UserPlus} onClick={() => setShowNewForm(true)}>
                New VIP Member
              </Button>
            </div>

            <div className="vstack gap-8" style={{ maxHeight: 320, overflowY: 'auto' }}>
              {filtered.map((c) => (
                <div
                  key={c.id}
                  className="card card-pad hstack flex-between"
                  style={{ padding: '12px 14px', cursor: 'pointer' }}
                  onClick={() => handleSelect(c)}
                >
                  <div>
                    <div className="hstack gap-6">
                      <span style={{ fontWeight: 800, fontSize: 14 }}>{c.name}</span>
                      <span className={`badge badge-${c.tier === 'Platinum' ? 'blue' : c.tier === 'Gold' ? 'gold' : 'grey'}`}>
                        {c.tier} Tier
                      </span>
                    </div>
                    <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                      Phone: <b>{c.phone}</b> {c.email ? `&middot; ${c.email}` : ''}
                    </div>
                  </div>

                  <div className="tar">
                    <div className="hstack gap-4" style={{ color: 'var(--af-gold)', fontWeight: 800 }}>
                      <Gift size={15} />
                      <span>{c.loyalty.toLocaleString()} pts</span>
                    </div>
                    {c.giftCards?.length > 0 && (
                      <div style={{ fontSize: 11, color: 'var(--af-green)', fontWeight: 700 }}>
                        Gift Vault: {fmt(c.giftCards[0].balance)}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {filtered.length === 0 && (
                <div className="empty-state">No matching CRM customer found. Click "New VIP Member" to register.</div>
              )}
            </div>
          </>
        ) : (
          <form onSubmit={handleCreateNew} className="vstack gap-12">
            <div className="field">
              <label className="field-label" style={{ fontWeight: 800, fontSize: 13 }}>Full Name *</label>
              <input 
                type="text" 
                className="input" 
                required 
                placeholder="e.g. Bilal Farooq" 
                value={name} 
                onChange={(e) => {
                  const val = e.target.value.replace(/[^a-zA-Z\s.]/g, ''); // Deny non-letters/spaces/dots
                  setName(val);
                  if (nameError) {
                    setNameError(validateName(val));
                  }
                }} 
                onBlur={() => setNameError(validateName(name))}
                style={{
                  height: 44,
                  borderRadius: 12,
                  borderColor: nameError ? '#EF4444' : 'var(--af-line)',
                  boxShadow: nameError ? '0 0 0 1px #EF4444' : 'none'
                }}
              />
              {nameError && (
                <span style={{ fontSize: 12, color: '#EF4444', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                  <AlertCircle size={14} /> {nameError}
                </span>
              )}
            </div>
            <div className="field-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div className="field">
                <label className="field-label" style={{ fontWeight: 800, fontSize: 13 }}>Mobile Number *</label>
                <input 
                  type="text" 
                  className="input" 
                  required 
                  placeholder="e.g. 0300-9876543" 
                  value={phone} 
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9+\-]/g, ''); // Deny non-digits/+/hyphens
                    setPhone(val);
                    if (phoneError) {
                      setPhoneError(validatePhone(val));
                    }
                  }} 
                  onBlur={() => setPhoneError(validatePhone(phone))}
                  style={{
                    height: 44,
                    borderRadius: 12,
                    borderColor: phoneError ? '#EF4444' : 'var(--af-line)',
                    boxShadow: phoneError ? '0 0 0 1px #EF4444' : 'none'
                  }}
                />
                {phoneError && (
                  <span style={{ fontSize: 12, color: '#EF4444', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                    <AlertCircle size={14} /> {phoneError}
                  </span>
                )}
              </div>
              <div className="field">
                <label className="field-label" style={{ fontWeight: 800, fontSize: 13 }}>Email Address (Optional)</label>
                <input 
                  type="email" 
                  className="input" 
                  placeholder="bilal@example.com" 
                  value={email} 
                  onChange={(e) => {
                    const val = e.target.value;
                    setEmail(val);
                    if (emailError) {
                      setEmailError(validateEmail(val));
                    }
                  }} 
                  onBlur={() => setEmailError(validateEmail(email))}
                  style={{
                    height: 44,
                    borderRadius: 12,
                    borderColor: emailError ? '#EF4444' : 'var(--af-line)',
                    boxShadow: emailError ? '0 0 0 1px #EF4444' : 'none'
                  }}
                />
                {emailError && (
                  <span style={{ fontSize: 12, color: '#EF4444', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                    <AlertCircle size={14} /> {emailError}
                  </span>
                )}
              </div>
            </div>
            <div className="hstack gap-10" style={{ justifyContent: 'flex-end', marginTop: 10 }}>
              <Button type="button" variant="ghost" onClick={() => setShowNewForm(false)}>Back to List</Button>
              <Button type="submit" variant="primary" icon={Check} style={{ background: 'var(--af-red)', color: '#FFFFFF', fontWeight: 800, padding: '10px 24px', borderRadius: 99 }}>
                Save &amp; Attach Customer
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
