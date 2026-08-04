import React from 'react';
import { fmt, fmt2 } from '../../utils/currency';
import { Banknote, CheckCircle, AlertOctagon } from 'lucide-react';

export function CashInput({ total, tendered, onChange }) {
  const numericTender = Number(tendered) || 0;
  const change = Math.max(0, numericTender - total);
  const isSufficient = numericTender >= total;

  const fastNotes = [
    { label: 'Exact Amount', val: Math.ceil(total) },
    { label: 'Rs 500', val: 500 },
    { label: 'Rs 1,000', val: 1000 },
    { label: 'Rs 2,000', val: 2000 },
    { label: 'Rs 5,000', val: 5000 },
    { label: 'Rs 10,000', val: 10000 },
    { label: 'Rs 25,000', val: 25000 },
  ].filter((n, i) => i === 0 || n.val >= total);

  return (
    <div style={{ background: '#FFFFFF', padding: 22, borderRadius: 20, border: '1.5px solid #E2E8F0', boxShadow: '0 4px 16px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', gap: 18, minWidth: 0 }}>
      
      <div>
        <label style={{ display: 'block', fontSize: 13.5, fontWeight: 800, color: '#0F172A', marginBottom: 8 }}>
          Cash Tendered by Customer (Pakistani Rupees)
        </label>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <span style={{ position: 'absolute', left: 16, fontSize: 18, fontWeight: 900, color: isSufficient ? '#16A34A' : '#94A3B8' }}>Rs</span>
          <input
            type="number"
            className="mono"
            style={{ 
              width: '100%', 
              fontSize: 28, 
              fontWeight: 900, 
              height: 64, 
              padding: '0 18px 0 52px', 
              border: `2px solid ${isSufficient ? '#22C55E' : '#CBD5E1'}`, 
              borderRadius: 16, 
              background: isSufficient ? '#F0FDF4' : '#F8FAFC',
              color: '#0F172A',
              outline: 'none',
              transition: 'all 0.2s ease',
              boxSizing: 'border-box'
            }}
            placeholder="0"
            value={tendered === 0 ? '' : tendered}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
      </div>

      <div>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#64748B', marginBottom: 8 }}>
          ⚡ Fast Banknote &amp; Denomination Shortcuts:
        </div>
        <div className="banknote-chips-row">
          {fastNotes.map((note, idx) => (
            <button
              key={idx}
              type="button"
              className={`banknote-chip ${note.label === 'Exact Amount' ? 'exact' : ''}`}
              onClick={() => onChange(String(note.val))}
            >
              {note.label === 'Exact Amount' ? `⚡ Exact: ${fmt2(note.val)}` : note.label}
            </button>
          ))}
        </div>
      </div>

      <div
        style={{
          background: isSufficient ? '#F0FDF4' : '#FEF2F2',
          color: isSufficient ? '#166534' : '#991B1B',
          padding: '16px 22px',
          borderRadius: 16,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          border: `1.5px solid ${isSufficient ? '#86EFAC' : '#FCA5A5'}`,
          boxShadow: isSufficient ? '0 6px 18px rgba(22, 163, 74, 0.12)' : '0 6px 18px rgba(239, 68, 68, 0.12)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {isSufficient ? <CheckCircle size={22} style={{ color: '#16A34A' }} /> : <AlertOctagon size={22} style={{ color: '#DC2626' }} />}
          <span style={{ fontWeight: 900, fontSize: 15 }}>
            {isSufficient ? 'CHANGE DUE TO CUSTOMER:' : 'CASH TENDER SHORTFALL:'}
          </span>
        </div>
        <span className="mono" style={{ fontSize: 28, fontWeight: 900, color: isSufficient ? '#15803D' : '#DC2626' }}>
          {isSufficient ? fmt(change) : fmt(total - numericTender)}
        </span>
      </div>

    </div>
  );
}
