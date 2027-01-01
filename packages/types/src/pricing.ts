export interface PricedLine {
  price: number; // harga satuan sudah termasuk tambahan
  qty: number;
}

/** Satu rumus untuk kasir dan server: subtotal, service, lalu pajak atas keduanya. */
export function calcTotals(
  lines: PricedLine[],
  taxPercent: number,
  servicePercent: number,
) {
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const serviceAmount = Math.round((subtotal * servicePercent) / 100);
  const taxAmount = Math.round(((subtotal + serviceAmount) * taxPercent) / 100);
  return {
    subtotal,
    serviceAmount,
    taxAmount,
    totalAmount: subtotal + serviceAmount + taxAmount,
  };
}
