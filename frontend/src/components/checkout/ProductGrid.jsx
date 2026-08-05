import React, { useState } from 'react';
import { useCatalogStore } from '../../store/useCatalogStore';
import { useCartStore } from '../../store/useCartStore';
import { useToast } from '../../hooks/useToast';
import { ProductCard } from './ProductCard';
import { ScaleModal } from './ScaleModal';
import { VariantModal } from './VariantModal';
import { SerialModal } from './SerialModal';
import { Inbox } from 'lucide-react';

export function ProductGrid({ brandFilter = 'all', sortBy = 'default' }) {
  const { products } = useCatalogStore();
  const { activeDept, search, addLine } = useCartStore();
  const { success } = useToast();

  const [scaleProduct, setScaleProduct] = useState(null);
  const [variantProduct, setVariantProduct] = useState(null);
  const [serialProduct, setSerialProduct] = useState(null);

  // Filter products by department, search and brand
  let filtered = products.filter((p) => {
    const matchesDept = activeDept === 'all' || p.dept === activeDept;
    const matchesSearch =
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      (p.barcode && p.barcode.includes(search));
    const matchesBrand = brandFilter === 'all' || p.brand === brandFilter;
    return matchesDept && matchesSearch && matchesBrand;
  });

  // Sort
  if (sortBy === 'name_asc')   filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  if (sortBy === 'name_desc')  filtered = [...filtered].sort((a, b) => b.name.localeCompare(a.name));
  if (sortBy === 'price_asc')  filtered = [...filtered].sort((a, b) => a.price - b.price);
  if (sortBy === 'price_desc') filtered = [...filtered].sort((a, b) => b.price - a.price);
  if (sortBy === 'stock_asc')  filtered = [...filtered].sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0));

  const handleProductClick = (product) => {
    if (product.kind === 'weighed') {
      setScaleProduct(product);
    } else if (product.kind === 'variant') {
      setVariantProduct(product);
    } else if (product.kind === 'serial') {
      setSerialProduct(product);
    } else {
      // Standard packaged grocery/item
      addLine(product, 1);
      success(`Added ${product.name} to transaction`);
    }
  };

  const handleModalConfirm = (product, qty, variant = null, serial = null) => {
    addLine(product, qty, variant, serial);
    const detail = variant ? ` (${variant})` : serial ? ` [IMEI: ${serial}]` : qty !== 1 ? ` (${qty} kg)` : '';
    success(`Added ${product.name}${detail}`);
  };

  return (
    <div className="product-grid-wrap">
      {filtered.length === 0 ? (
        <div className="empty-state">
          <Inbox size={42} />
          <div className="t">No Catalog Products Matched Criteria</div>
          <div className="muted">Try choosing another department chip or modifying your barcode search string.</div>
        </div>
      ) : (
        <div className="product-grid">
          {filtered.map((p) => (
            <ProductCard key={p.sku} product={p} onClick={handleProductClick} />
          ))}
        </div>
      )}

      {/* COMPLEX ITEM WORKFLOW DIALOGS (FR2, FR3, FR4) */}
      <ScaleModal
        isOpen={Boolean(scaleProduct)}
        product={scaleProduct}
        onClose={() => setScaleProduct(null)}
        onConfirm={handleModalConfirm}
      />

      <VariantModal
        isOpen={Boolean(variantProduct)}
        product={variantProduct}
        onClose={() => setVariantProduct(null)}
        onConfirm={handleModalConfirm}
      />

      <SerialModal
        isOpen={Boolean(serialProduct)}
        product={serialProduct}
        onClose={() => setSerialProduct(null)}
        onConfirm={handleModalConfirm}
      />
    </div>
  );
}
