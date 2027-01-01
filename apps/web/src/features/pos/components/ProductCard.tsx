"use client";

import type { Product } from "@onepay/types";
import { formatRupiah } from "../../../lib/utils";

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

export function ProductCard({ product, onSelect }: ProductCardProps) {
  const soldOut = !product.isService && product.stock <= 0;

  return (
    <button
      type="button"
      disabled={soldOut}
      onClick={() => onSelect(product)}
      className="flex min-h-[120px] min-w-0 flex-col justify-between rounded-2xl bg-white p-4 text-left shadow-xs transition active:scale-95 disabled:opacity-40"
    >
      <span className="text-sm leading-snug text-slate-900">
        {product.name}
      </span>
      <span className="mt-3 flex flex-wrap items-end justify-between gap-1">
        <span className="tabular-nums">{formatRupiah(product.price)}</span>
        {!product.isService && (
          <span
            className={`text-xs ${product.stock <= 5 ? "text-rose-700" : "text-slate-500"}`}
          >
            {soldOut ? "Habis" : `Sisa ${product.stock}`}
          </span>
        )}
      </span>
    </button>
  );
}
