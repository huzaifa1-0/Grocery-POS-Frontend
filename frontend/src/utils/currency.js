/**
 * Format number as Pakistani Rupee string (e.g. Rs 1,450 or Rs 1,450.50)
 */
export function fmt(n) {
  return (
    'PKR ' +
    Number(n || 0).toLocaleString('en-PK', {
      maximumFractionDigits: 2,
      minimumFractionDigits: Number(n) % 1 !== 0 ? 2 : 0,
    })
  );
}

/**
 * Format number with exact 2 decimal places (e.g. Rs 5,000.00)
 */
export function fmt2(n) {
  return (
    'PKR ' +
    Number(n || 0).toLocaleString('en-PK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

/**
 * Generate a unique ID with prefix (e.g. ORD-8D7F21)
 */
export function uid(prefix = 'ID') {
  return prefix + '-' + Math.random().toString(36).slice(2, 8).toUpperCase();
}
