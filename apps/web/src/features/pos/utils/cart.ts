import type { ProductOption, TransactionItem } from "@onepay/types";

/** Baris keranjang dibedakan oleh menu, tambahan, dan catatannya. */
export function lineKey(item: {
  productId: string;
  options?: ProductOption[];
  note?: string | null;
}) {
  return [
    item.productId,
    ...(item.options ?? []).map((o) => o.name).sort(),
    item.note ?? "",
  ].join("|");
}

export function lineLabel(item: TransactionItem) {
  const extra = [...(item.options ?? []).map((o) => o.name), item.note]
    .filter(Boolean)
    .join(", ");
  return extra ? `${item.productName} (${extra})` : item.productName;
}
