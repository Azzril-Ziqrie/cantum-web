import type { Transaction } from "@onepay/types";

/** Baris di bawah daftar item; dipakai struk layar, thermal, dan WhatsApp. */
export function receiptRows(t: Partial<Transaction>): [string, number][] {
  const rows: [string, number][] = [];
  if (t.serviceAmount || t.taxAmount) rows.push(["Subtotal", t.subtotal ?? 0]);
  if (t.serviceAmount) rows.push(["Service", t.serviceAmount]);
  if (t.taxAmount) rows.push(["Pajak", t.taxAmount]);
  return rows;
}

export function cashRows(t: Partial<Transaction>): [string, number][] {
  if (t.cashReceived == null) return [];
  return [
    ["Tunai", t.cashReceived],
    ["Kembali", t.cashReceived - (t.totalAmount ?? 0)],
  ];
}

export function orderLabel(t: Partial<Transaction>): string {
  if (t.orderType === "takeaway") return "Bawa pulang";
  return t.tableNumber ? `Meja ${t.tableNumber}` : "Makan di sini";
}
