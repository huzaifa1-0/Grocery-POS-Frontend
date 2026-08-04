import React from 'react';
import { fmt } from '../../utils/currency';
import { Badge } from '../common/Badge';

export function ProductCard({ product, onClick }) {
  const isOOS = product.stock <= 0;

  const getBadge = () => {
    if (product.kind === 'weighed') return <Badge color="green">Weighed (PLU)</Badge>;
    if (product.kind === 'variant') return <Badge color="blue">Variants</Badge>;
    if (product.kind === 'serial') return <Badge color="amber">Serialized / IMEI</Badge>;
    if (product.tax === 'zero') return <Badge color="grey">Zero Tax</Badge>;
    return null;
  };

  return (
    <div
      className="product-card"
      onClick={!isOOS ? () => onClick(product) : undefined}
      style={{ opacity: isOOS ? 0.5 : 1, cursor: isOOS ? 'not-allowed' : 'pointer' }}
    >
      <div className="thumb">
        <span style={{ fontSize: 32 }}>{product.icon || '🛍️'}</span>
      </div>

      <div style={{ flex: 1 }}>
        <div className="pname">{product.name}</div>
        <div className="pprice">{fmt(product.price)} {product.unit ? `/ ${product.unit}` : ''}</div>
      </div>

      <div className="hstack flex-between" style={{ marginTop: 8 }}>
        <div>{getBadge()}</div>
        <div className="stockbar" style={{ margin: 0, fontWeight: 700, color: isOOS ? 'var(--af-red)' : 'var(--af-muted)' }}>
          {isOOS ? 'Out of stock' : `${product.stock} left`}
        </div>
      </div>

      {product.brand && (
        <div style={{ fontSize: 10, color: 'var(--af-muted)', marginTop: 2, fontWeight: 600 }}>
          {product.brand}
        </div>
      )}
    </div>
  );
}
