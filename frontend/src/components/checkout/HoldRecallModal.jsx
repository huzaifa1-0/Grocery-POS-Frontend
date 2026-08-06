import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { useCartStore } from '../../store/useCartStore';
import { useToast } from '../../hooks/useToast';
import { Bookmark, RefreshCw, Clock } from 'lucide-react';
import { fmt } from '../../utils/currency';

export function HoldRecallModal({ isOpen, onClose, mode = 'hold' }) {
  const { holdCart, recallCart, deleteHeldOrder, heldOrders, lines } = useCartStore();
  const { success, error } = useToast();
  const [note, setNote] = useState('Customer stepped away to grab wallet');

  if (!isOpen) return null;

  const handleHold = () => {
    if (lines.length === 0) {
      error('Cannot park an empty transaction');
      return;
    }
    if (holdCart(note)) {
      success('Transaction suspended & parked successfully');
      onClose();
    }
  };

  const handleRecall = (id) => {
    if (recallCart(id)) {
      success('Recalled transaction to active register screen');
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === 'hold' ? 'Park & Hold Current Transaction' : 'Recall Parked Transactions'}
      wide={mode === 'recall'}
      footer={
        mode === 'hold' ? (
          <>
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button variant="primary" icon={Bookmark} onClick={handleHold}>Park Transaction ({lines.length} items)</Button>
          </>
        ) : (
          <Button variant="ghost" onClick={onClose}>Close Queue</Button>
        )
      }
    >
      <div className="vstack gap-14" style={{ padding: '6px 0' }}>
        {mode === 'hold' ? (
          <>
            <p className="muted" style={{ margin: 0, fontSize: 13.5 }}>
              Holding this cart will clear the screen for the next waiting customer and preserve all line items, customer attachments, and discounts in the Hold Queue.
            </p>
            <div className="field" style={{ marginBottom: 0 }}>
              <label className="field-label">Reference Note / Table Number</label>
              <input
                type="text"
                className="input"
                placeholder="e.g. Customer picking another item"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </>
        ) : (
          <>
            <div className="vstack gap-10" style={{ maxHeight: 380, overflowY: 'auto' }}>
              {heldOrders.map((item) => (
                <div key={item.id} className="card card-pad hstack flex-between" style={{ padding: '12px 16px' }}>
                  <div>
                    <div className="hstack gap-8">
                      <span style={{ fontWeight: 800, fontSize: 15 }}>{item.id}</span>
                      <span className="badge badge-amber">Parked</span>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, marginTop: 4 }}>Note: "{item.note}"</div>
                    <div className="muted hstack gap-6" style={{ fontSize: 11.5, marginTop: 4 }}>
                      <Clock size={13} />
                      <span>Parked at {new Date(item.ts).toLocaleTimeString()}</span>
                      <span>&middot; {item.lines.length} line items</span>
                      {item.customer && <span>&middot; Customer: <b>{item.customer.name}</b></span>}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <Button variant="outline" size="sm" onClick={() => {
                      if (window.confirm('Are you sure you want to discard and delete this parked transaction?')) {
                        deleteHeldOrder(item.id);
                        success('Discarded parked transaction from queue');
                      }
                    }} style={{ borderColor: '#FCA5A5', color: '#DC2626', fontWeight: 800 }}>
                      Discard
                    </Button>
                    <Button variant="gold" size="sm" icon={RefreshCw} onClick={() => handleRecall(item.id)}>
                      Recall to Register
                    </Button>
                  </div>
                </div>
              ))}
              {heldOrders.length === 0 && (
                <div className="empty-state">No transactions parked in the queue.</div>
              )}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
