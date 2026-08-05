import React from 'react';
import { useCartStore } from '../../store/useCartStore';
import { useCatalogStore } from '../../store/useCatalogStore';
import { useToast } from '../../hooks/useToast';
import { Search, Barcode, PlusCircle, Scale, Sparkles } from 'lucide-react';

export function ScanBar({ onSelectProduct }) {
  const { search, setSearch } = useCartStore();
  const { products } = useCatalogStore();
  const { error } = useToast();

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && search.trim() !== '') {
      const term = search.trim().toLowerCase();
      // Match exact SKU or Barcode first (FR1, FR5)
      const match = products.find(
        (p) => p.sku.toLowerCase() === term || (p.barcode && p.barcode.toLowerCase() === term)
      );
      if (match) {
        onSelectProduct(match);
        setSearch('');
      } else {
        error(`No catalog item matched barcode or SKU: "${term}"`);
      }
    }
  };

  const testQuickScan = (sku) => {
    const p = products.find((item) => item.sku === sku);
    if (p) onSelectProduct(p);
  };

  return (
    <div className="scanbar-container">
      
      {/* WIDE ROUNDED SEARCH BAR (FASTCART DESIGN) */}
      <div className="header-search-box" style={{ flex: 1, height: 52, background: '#FFFFFF', border: '1.5px solid #E2E8F0', borderRadius: 18, padding: '0 20px', display: 'flex', alignItems: 'center', gap: 14, boxShadow: '0 4px 18px rgba(15,23,42,0.02)' }}>
        <Search size={20} style={{ color: '#94A3B8', flexShrink: 0 }} />
        <input
          type="text"
          style={{ border: 'none', background: 'transparent', width: '100%', fontSize: 15, fontWeight: 600, color: '#0F172A', outline: 'none' }}
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={handleKeyDown}
        />
      </div>

      {/* QUICK SIMULATED SCAN / WEIGH PILLES IN RED & GOLD */}
      <div className="scanbar-buttons">
        <button
          type="button"
          onClick={() => testQuickScan('8964000101234')}
          style={{
            height: 52, padding: '0 22px', borderRadius: 18, background: 'var(--af-red)', color: '#FFFFFF', border: 'none',
            fontSize: 14.5, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 10, cursor: 'pointer',
            boxShadow: '0 8px 22px rgba(200, 16, 46, 0.28)', transition: '0.15s'
          }}
          title="Simulate USB laser scanner scanning Olpers Milk barcode (8964000101234)"
          onMouseOver={(e) => e.currentTarget.style.background = 'var(--af-red-dark)'}
          onMouseOut={(e) => e.currentTarget.style.background = 'var(--af-red)'}
        >
          <Barcode size={19} />
          <span className="btn-label-desktop">Scan Barcode (Olpers)</span>
          <span className="btn-label-mobile">Scan</span>
        </button>

        <button
          type="button"
          onClick={() => testQuickScan('PLU-4011')}
          style={{
            height: 52, padding: '0 20px', borderRadius: 18, background: '#FFFFFF', color: '#0F172A', border: '1.5px solid #E2E8F0',
            fontSize: 14.5, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 10, cursor: 'pointer',
            boxShadow: '0 4px 18px rgba(15,23,42,0.02)', transition: '0.15s'
          }}
          title="Simulate entering weighable produce PLU (Bananas PLU-4011)"
          onMouseOver={(e) => { e.currentTarget.style.borderColor = 'var(--af-red)'; e.currentTarget.style.background = '#FEF2F2'; e.currentTarget.style.color = 'var(--af-red)'; }}
          onMouseOut={(e) => { e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.background = '#FFFFFF'; e.currentTarget.style.color = '#0F172A'; }}
        >
          <Scale size={18} style={{ color: 'var(--af-gold)' }} />
          <span className="btn-label-desktop">Weigh Produce (PLU 4011)</span>
          <span className="btn-label-mobile">Weigh</span>
        </button>
      </div>



    </div>
  );
}
