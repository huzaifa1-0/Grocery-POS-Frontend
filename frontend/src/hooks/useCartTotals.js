import { useCartStore } from '../store/useCartStore';
import { TAX_RATES } from '../data/taxRates';

export function useCartTotals() {
  const { lines, discount } = useCartStore();

  let subtotal = 0;
  let stdTaxable = 0;
  let redTaxable = 0;
  let zeroTaxable = 0;

  lines.forEach((line) => {
    const lineTotal = line.price * line.qty;
    subtotal += lineTotal;
    if (line.tax === 'standard') stdTaxable += lineTotal;
    else if (line.tax === 'reduced') redTaxable += lineTotal;
    else zeroTaxable += lineTotal;
  });

  // Calculate discounts
  let discountAmount = 0;
  if (discount) {
    if (discount.type === 'pct') {
      discountAmount = (subtotal * discount.val) / 100;
    } else if (discount.type === 'fixed') {
      discountAmount = Number(discount.val);
    }
  }

  // Tax breakdown (calculated after discount proportionality or straight on taxable lines)
  const stdTax = stdTaxable * TAX_RATES.standard;
  const redTax = redTaxable * TAX_RATES.reduced;
  const totalTax = stdTax + redTax;

  const grandTotal = Math.max(0, subtotal - discountAmount + totalTax);

  return {
    subtotal,
    discountAmount,
    stdTaxable,
    stdTax,
    redTaxable,
    redTax,
    totalTax,
    grandTotal,
    itemCount: lines.reduce((acc, l) => acc + (l.kind === 'weighed' ? 1 : l.qty), 0),
    lineCount: lines.length,
  };
}
