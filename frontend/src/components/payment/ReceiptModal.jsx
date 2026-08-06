import React from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { useSessionStore } from '../../store/useSessionStore';
import { useToast } from '../../hooks/useToast';
import { apiResendReceipt } from '../../services/api';
import { fmt, fmt2 } from '../../utils/currency';
import { Printer, Mail, CheckCircle2, ShieldCheck, ArrowRight } from 'lucide-react';
import QRCode from 'react-qr-code';

export function ReceiptModal({ isOpen, transaction, onClose, onNewSale }) {
  const { branch, employee, register } = useSessionStore();
  const { success, info, error } = useToast();

  if (!isOpen || !transaction) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleResend = async () => {
    const defaultDest = transaction.customer?.email || transaction.customer?.phone || "customer@example.com";
    const dest = window.prompt("Enter destination Email or SMS Phone number for e-Receipt:", defaultDest);
    if (dest) {
      try {
        const method = dest.includes('@') ? 'Email' : 'SMS / WhatsApp';
        await apiResendReceipt(transaction.inv, method, dest);
        success(`e-Receipt successfully transmitted via ${method} to ${dest}!`);
      } catch (err) {
        info(`Offline Mode: Buffered e-Receipt delivery via to ${dest}`);
      }
    }
  };

  const isOffline = transaction.fbrStatus !== 'SYNCED';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Transaction Completed & FBR Invoice Registered"
      wide
      footer={
        <>
          <Button variant="default" icon={Printer} onClick={handlePrint} style={{ borderColor: 'var(--af-text)' }}>
            Print 80mm Receipt
          </Button>
          <Button variant="ghost" icon={Mail} onClick={handleResend}>
            Email / SMS e-Receipt
          </Button>
          <Button variant="primary" icon={ArrowRight} onClick={onNewSale} style={{ fontWeight: 800 }}>
            Start Next Sale
          </Button>
        </>
      }
    >
      <div className="receipt-viewer-container" style={{ padding: '4px 0', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div className="hstack gap-8" style={{ marginBottom: 12, color: 'var(--af-green)', fontWeight: 800, fontSize: 16 }}>
          <CheckCircle2 size={22} />
          <span>Payment Authorized & Registered Successfully</span>
        </div>

        {/* 80mm THERMAL RECEIPT PREVIEW BOX */}
        <div
          id="thermal-receipt-box"
          style={{
            width: 340,
            background: '#fff',
            color: '#111',
            padding: '24px 20px',
            fontFamily: "'Courier New', Courier, monospace",
            fontSize: 12,
            lineHeight: 1.4,
            boxShadow: '0 8px 30px rgba(0,0,0,0.18)',
            border: '1px solid #ddd',
            borderRadius: 2,
          }}
        >
          {/* HEADER */}
          <div style={{ textAlign: 'center', marginBottom: 14 }}>
            <div style={{ fontWeight: 900, fontSize: 18, letterSpacing: 0.5 }}>SO-SWEET BAKERS STORE</div>
            <div style={{ fontSize: 11, marginTop: 2 }}>{branch?.name || 'Valencia Town'} &middot; {branch?.city || 'Lahore'}</div>
            <div style={{ fontSize: 10 }}>UAN: 042-111-SOSWEET (767-933)</div>
            <div style={{ fontSize: 10.5, fontWeight: 700, marginTop: 4 }}>STRN: 03-09-9999-881-23 &middot; NTN: 4392810-7</div>
            <div style={{ fontSize: 10, borderBottom: '1px dashed #444', paddingBottom: 8, marginTop: 4 }}>
              POS ID: SSB-POS-{register || '01'} &middot; Cashier: {employee?.name || 'Ahmed'}
            </div>
          </div>

          {/* META INFO */}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 10, borderBottom: '1px dashed #444', paddingBottom: 6 }}>
            <span>INV: <b>{transaction.inv}</b></span>
            <span>{new Date(transaction.ts).toLocaleString('en-PK', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
          </div>

          {/* CUSTOMER HEADER */}
          {transaction.customer && (
            <div style={{ fontSize: 11, marginBottom: 10, borderBottom: '1px dashed #444', paddingBottom: 6 }}>
              <div>Customer: <b>{transaction.customer.name}</b> ({transaction.customer.phone})</div>
              <div>Loyalty Tier: {transaction.customer.tier} &middot; Points Gained: +{Math.floor(transaction.total / 100)}</div>
            </div>
          )}

          {/* ITEM LINES */}
          <div style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, borderBottom: '1px solid #666', paddingBottom: 4, marginBottom: 6 }}>
              <span>ITEM / DESCRIPTION</span>
              <span>TOTAL</span>
            </div>
            {transaction.lines && transaction.lines.map((line, idx) => (
              <div key={idx} style={{ marginBottom: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                  <span>{line.name}</span>
                  <span>{fmt(line.price * line.qty)}</span>
                </div>
                <div style={{ fontSize: 10.5, color: '#444' }}>
                  {line.kind === 'weighed' ? `${line.qty.toFixed(3)} kg @ Rs ${line.price}/kg` : `${line.qty} x Rs ${line.price}`}
                  {line.variant ? ` (${line.variant})` : ''}
                  {line.serial ? ` [IMEI: ${line.serial}]` : ''}
                </div>
              </div>
            ))}
          </div>

          {/* TOTALS AND TAXES */}
          <div style={{ borderTop: '1px dashed #333', paddingTop: 8, marginTop: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
              <span>SUBTOTAL:</span>
              <span>{fmt2(transaction.subtotal || transaction.total)}</span>
            </div>
            {transaction.discountAmount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#B91C1C', marginBottom: 2 }}>
                <span>DISCOUNT DEDUCTION:</span>
                <span>- {fmt2(transaction.discountAmount)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#333', marginBottom: 2 }}>
              <span>INCL. GST TAXES:</span>
              <span>{fmt2(transaction.tax || 0)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 900, borderTop: '1.5px solid #000', borderBottom: '1.5px solid #000', padding: '6px 0', margin: '6px 0' }}>
              <span>GRAND TOTAL:</span>
              <span>{fmt2(transaction.total)}</span>
            </div>
          </div>

          {/* TENDERS & CHANGE */}
          <div style={{ fontSize: 11, marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
              <span>TENDER MODE:</span>
              <span>{Array.isArray(transaction.tenders) ? transaction.tenders.join(', ') : transaction.tenders || 'Cash'}</span>
            </div>
            {typeof transaction.tendered !== 'undefined' && transaction.tendered > 0 && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>CASH TENDERED:</span>
                  <span>{fmt2(transaction.tendered)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
                  <span>CHANGE RETURNED:</span>
                  <span>{fmt2(Math.max(0, transaction.tendered - transaction.total))}</span>
                </div>
              </>
            )}
          </div>

          {/* FBR FISCAL QR BOX */}
          <div style={{ borderTop: '1px dashed #444', paddingTop: 14, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ fontWeight: 800, fontSize: 12, marginBottom: 6 }}>FBR TIER-1 FISCAL INVOICE</div>
            <div style={{ background: '#fff', padding: 6, border: '1px solid #ccc', marginBottom: 6 }}>
              <QRCode
                value={`https://iris.fbr.gov.pk/verify?inv=${transaction.fbrInvoiceNumber}&ntn=4392810-7&amt=${transaction.total}`}
                size={112}
              />
            </div>
            <div style={{ fontWeight: 800, fontSize: 11 }}>FBR INV: {transaction.fbrInvoiceNumber}</div>
            <div style={{ fontSize: 10, color: isOffline ? '#D97706' : '#16A34A', fontWeight: 700, marginTop: 2 }}>
              {isOffline ? '⚠ BUFFERED IN OFFLINE QUEUE (SRO 288 COMPLIANT)' : '✔ TRANSMITTED TO FBR IRIS SERVERS'}
            </div>
          </div>

          {/* FOOTER */}
          <div style={{ textAlign: 'center', fontSize: 10, borderTop: '1px dashed #444', paddingTop: 10, marginTop: 12, color: '#555' }}>
            <div>Thank you for shopping at So-Sweet Bakers!</div>
            <div>Exchange within 14 days with receipt (excluding food/groceries).</div>
            <div>Shop Online: <b>www.sosweetbakers.com</b></div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
