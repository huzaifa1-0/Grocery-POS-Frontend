import React from 'react';
import { Banknote, CreditCard, Gift, Star, QrCode, Split, CheckCircle2 } from 'lucide-react';

export function PaymentModes({ selected, onChange }) {
  const modes = [
    { id: 'cash', label: 'Cash Tender', desc: 'Pakistani Rupee Notes', icon: Banknote, color: '#16A34A', bg: '#F0FDF4' },
    { id: 'card', label: 'Debit / Credit Card', desc: 'EMV Contactless Terminal', icon: CreditCard, color: '#2563EB', bg: '#EFF6FF' },
    { id: 'qr', label: 'Raast & Mobile QR', desc: 'EasyPaisa & JazzCash Scan', icon: QrCode, color: '#0284C7', bg: '#F0F9FF' },
    { id: 'loyalty', label: 'VIP Loyalty Points', desc: 'Redeem Rewards Balance', icon: Star, color: '#D97706', bg: '#FFFBEB' },
    { id: 'gift', label: 'Gift Card Voucher', desc: 'Al-Fatah e-Gift Code', icon: Gift, color: '#9333EA', bg: '#FAF5FF' },
    { id: 'split', label: 'Split Multi-Tender', desc: 'Combine Cash, Card & Points', icon: Split, color: '#E11D48', bg: '#FFF1F2' },
  ];

  return (
    <div className="payment-modes-grid-revamp">
      {modes.map((m) => {
        const Icon = m.icon;
        const active = selected === m.id;
        return (
          <div
            key={m.id}
            className={`pm-card-revamp ${active ? 'active' : ''}`}
            onClick={() => onChange(m.id)}
            style={{
              borderLeft: active ? `5px solid ${m.color}` : '1.5px solid #E2E8F0',
              background: active ? m.bg : '#FFFFFF',
            }}
          >
            <div
              className="pm-icon-revamp"
              style={{
                background: active ? m.color : '#F8FAFC',
                color: active ? '#FFFFFF' : m.color,
                border: `1.5px solid ${active ? m.color : '#E2E8F0'}`,
              }}
            >
              <Icon size={24} strokeWidth={2.3} />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <span style={{ fontWeight: 900, fontSize: 15, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {m.label}
                </span>
                {active && <CheckCircle2 size={18} style={{ color: m.color, flexShrink: 0 }} />}
              </div>
              <div style={{ fontSize: 12, color: '#64748B', fontWeight: 600, marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {m.desc}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
