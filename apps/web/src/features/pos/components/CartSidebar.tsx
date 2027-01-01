"use client";

import type { TransactionItem, calcTotals } from "@onepay/types";
import { X } from "lucide-react";
import Link from "next/link";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { formatRupiah } from "../../../lib/utils";
import { lineKey } from "../utils/cart";
import { CartItemRow } from "./CartItemRow";

interface CartSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  cart: TransactionItem[];
  totals: ReturnType<typeof calcTotals>;
  orderType: "dine_in" | "takeaway";
  tableNumber: string;
  hasShift: boolean;
  onOrderTypeChange: (val: "dine_in" | "takeaway") => void;
  onTableNumberChange: (val: string) => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onCheckout: () => void;
}

export function CartSidebar(props: CartSidebarProps) {
  const { cart, totals, orderType } = props;
  const rows = [
    ["Subtotal", totals.subtotal],
    ["Service", totals.serviceAmount],
    ["Pajak", totals.taxAmount],
  ] as const;

  return (
    <aside
      aria-label="Pesanan"
      className={`${props.isOpen ? "flex" : "hidden"} lg:flex fixed lg:static inset-y-0 right-0 z-50 lg:z-0 w-full sm:w-[380px] shrink-0 flex-col border-l border-slate-200 bg-white`}
    >
      <header className="flex items-center justify-between gap-2 p-4">
        <h2 className="text-lg">Pesanan</h2>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Tutup pesanan"
          onClick={props.onClose}
          className="lg:hidden"
        >
          <X className="h-5 w-5" />
        </Button>
      </header>

      <div className="space-y-2 px-4 pb-3">
        <fieldset className="grid grid-cols-2 gap-2 border-0 p-0">
          <legend className="sr-only">Jenis pesanan</legend>
          {(
            [
              ["dine_in", "Makan di sini"],
              ["takeaway", "Bawa pulang"],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              variant={orderType === value ? "primary" : "outline"}
              aria-pressed={orderType === value}
              onClick={() => props.onOrderTypeChange(value)}
              className="text-xs"
            >
              {label}
            </Button>
          ))}
        </fieldset>
        {orderType === "dine_in" && (
          <Input
            aria-label="Nomor meja"
            placeholder="Nomor meja"
            value={props.tableNumber}
            onChange={(e) => props.onTableNumberChange(e.target.value)}
          />
        )}
      </div>

      <section className="flex-1 space-y-2 overflow-y-auto px-4">
        {cart.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Belum ada pesanan. Ketuk menu untuk menambah.
          </p>
        ) : (
          cart.map((item) => (
            <CartItemRow
              key={lineKey(item)}
              item={item}
              onUpdateQty={props.onUpdateQty}
              onRemoveItem={props.onRemoveItem}
            />
          ))
        )}
      </section>

      <footer className="space-y-2 border-t border-slate-200 p-4">
        {rows.map(([label, amount]) =>
          amount > 0 || label === "Subtotal" ? (
            <div
              key={label}
              className="flex justify-between text-xs text-slate-500"
            >
              <span>{label}</span>
              <span className="tabular-nums">{formatRupiah(amount)}</span>
            </div>
          ) : null,
        )}
        <div className="flex items-baseline justify-between">
          <span className="text-sm">Total</span>
          <span className="text-2xl tabular-nums">
            {formatRupiah(totals.totalAmount)}
          </span>
        </div>
        {props.hasShift ? (
          <Button
            size="lg"
            className="w-full"
            onClick={props.onCheckout}
            disabled={cart.length === 0}
          >
            Bayar
          </Button>
        ) : (
          <Button size="lg" className="w-full" asChild>
            <Link href="/shifts">Buka shift untuk menerima bayaran</Link>
          </Button>
        )}
      </footer>
    </aside>
  );
}
