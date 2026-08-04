import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { useCatalogStore } from '../../store/useCatalogStore';
import { useCartStore } from '../../store/useCartStore';
import { useToast } from '../../hooks/useToast';
import { UserPlus, Search, Gift, Shield, Check } from 'lucide-react';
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

  const handleCreateNew = (e) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    const newCust = addCustomer({ name: name.trim(), phone: phone.trim(), email: email.trim() });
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
              <label className="field-label">Full Name *</label>
              <input type="text" className="input" required placeholder="e.g. Bilal Farooq" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="field-row">
              <div className="field">
                <label className="field-label">Mobile Number *</label>
                <input type="text" className="input" required placeholder="e.g. 0300-9876543" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="field">
                <label className="field-label">Email Address (Optional)</label>
                <input type="email" className="input" placeholder="bilal@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
            </div>
            <div className="hstack gap-10" style={{ justifyContent: 'flex-end', marginTop: 10 }}>
              <Button type="button" variant="ghost" onClick={() => setShowNewForm(false)}>Back to List</Button>
              <Button type="submit" variant="primary" icon={Check}>Save & Attach Customer</Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
