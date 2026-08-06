import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { fmt } from '../../utils/currency';
import { apiGetProductVariants } from '../../services/api';

export function VariantModal({ isOpen, product, onClose, onConfirm }) {
  const [selected, setSelected] = useState(null);
  const [serverVariants, setServerVariants] = useState([]);
  const [stockMap, setStockMap] = useState({});

  useEffect(() => {
    if (isOpen && product) {
      setSelected(null);
      setStockMap(product.variantStock || {});
      if (product.id && navigator.onLine) {
        apiGetProductVariants(product.id)
          .then((data) => {
            if (Array.isArray(data) && data.length > 0) {
              setServerVariants(data);
              const nextStock = { ...(product.variantStock || {}) };
              data.forEach((v) => {
                const k = v.color && v.size ? `${v.color}-${v.size}` : v.name || v.id;
                nextStock[k] = typeof v.stock !== 'undefined' ? v.stock : 5;
              });
              setStockMap(nextStock);
            }
          })
          .catch((err) => console.warn('Could not fetch real-time variants from backend:', err.message));
      }
    }
  }, [isOpen, product]);

  if (!isOpen || !product) return null;

  const sizes = product.sizes || ['S', 'M', 'L', 'XL'];
  const colors = product.colors || ['Black', 'White', 'Navy'];

  const handleSelect = (variantKey) => {
    if (stockMap[variantKey] > 0) {
      setSelected(variantKey);
    }
  };

  const handleAdd = () => {
    if (!selected) return;
    const formattedVariant = selected.replace('-', ' / ');
    let finalProduct = { ...product };
    if (serverVariants && serverVariants.length > 0) {
      const matched = serverVariants.find((v) => (v.color && v.size ? `${v.color}-${v.size}` : v.name) === selected || v.name === selected || v.id === selected);
      if (matched) {
        if (matched.price) finalProduct.price = Number(matched.price);
        if (matched.sku) finalProduct.sku = matched.sku;
      }
    }
    onConfirm(finalProduct, 1, formattedVariant);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Select Size & Color Variant"
      wide
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleAdd} disabled={!selected}>
            Confirm Variant {selected ? `(${selected.replace('-', ' / ')})` : ''} &middot; {fmt(product.price)}
          </Button>
        </>
      }
    >
      <div className="vstack gap-12" style={{ padding: '8px 0' }}>
        <div className="hstack gap-12">
          <span style={{ fontSize: 32 }}>{product.icon}</span>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800 }}>{product.name}</div>
            <div className="muted" style={{ fontSize: 13 }}>Brand: {product.brand || 'Apparel'} &middot; {fmt(product.price)}</div>
          </div>
        </div>

        <div style={{ margin: '10px 0' }}>
          <div
            className="variant-grid"
            style={{
              '--cols': sizes.length,
              gridTemplateColumns: `80px repeat(${sizes.length}, 1fr)`,
            }}
          >
            {/* Header row */}
            <div className="vh">Color \ Size</div>
            {sizes.map((s) => (
              <div key={s} className="vh" style={{ fontSize: 13, color: 'var(--af-ink)' }}>{s}</div>
            ))}

            {/* Matrix rows */}
            {colors.map((c) => (
              <React.Fragment key={c}>
                <div className="vh" style={{ textAlign: 'left', color: 'var(--af-text)' }}>{c}</div>
                {sizes.map((s) => {
                  const key = `${c}-${s}`;
                  const qty = typeof stockMap[key] !== 'undefined' ? stockMap[key] : 2;
                  const isOos = qty <= 0;
                  const isSel = selected === key;
                  return (
                    <div
                      key={key}
                      className={`variant-cell ${isOos ? 'oos' : ''} ${isSel ? 'selected' : ''}`}
                      onClick={() => handleSelect(key)}
                    >
                      <div>{isOos ? 'X' : qty}</div>
                      <small>{isOos ? 'Out' : 'In stock'}</small>
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className="help-hint">
          Click an active matrix box to pick variant combination. Grey dashed cells represent out-of-stock sizes.
        </div>
      </div>
    </Modal>
  );
}
