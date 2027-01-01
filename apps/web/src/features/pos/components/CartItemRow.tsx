"use client";

import type { TransactionItem } from "@onepay/types";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { formatRupiah } from "../../../lib/utils";
import { lineKey, lineLabel } from "../utils/cart";

interface CartItemRowProps {
  item: TransactionItem;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
}

export function CartItemRow({
  item,
  onUpdateQty,
  onRemoveItem,
}: CartItemRowProps) {
  const key = lineKey(item);
  return (
    <article className="rounded-2xl bg-slate-50 p-3">
      <div className="flex justify-between gap-2 text-sm">
        <h4 className="min-w-0 text-slate-900">{lineLabel(item)}</h4>
        <span className="shrink-0 tabular-nums">
          {formatRupiah(item.subtotal)}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label={`Kurangi ${item.productName}`}
          onClick={() => onUpdateQty(key, -1)}
        >
          <Minus className="h-4 w-4" />
        </Button>
        <span className="w-8 text-center text-sm tabular-nums">{item.qty}</span>
        <Button
          variant="outline"
          size="icon"
          aria-label={`Tambah ${item.productName}`}
          onClick={() => onUpdateQty(key, 1)}
        >
          <Plus className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Hapus ${item.productName}`}
          onClick={() => onRemoveItem(key)}
          className="ml-auto hover:text-rose-700"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </article>
  );
}
