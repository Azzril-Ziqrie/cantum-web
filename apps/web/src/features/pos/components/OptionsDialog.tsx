"use client";

import type { Product, ProductOption } from "@onepay/types";
import { useState } from "react";
import { Button } from "../../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog";
import { Input } from "../../../components/ui/input";
import { formatRupiah } from "../../../lib/utils";

interface OptionsDialogProps {
  product: Product;
  onClose: () => void;
  onAdd: (product: Product, options: ProductOption[], note: string) => void;
}

export function OptionsDialog({ product, onClose, onAdd }: OptionsDialogProps) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const options = (product.options ?? []).filter((o) =>
    chosen.includes(o.name),
  );
  const price = product.price + options.reduce((s, o) => s + o.price, 0);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md space-y-3">
        <DialogHeader>
          <DialogTitle>{product.name}</DialogTitle>
        </DialogHeader>
        {(product.options ?? []).map((option) => (
          <label
            key={option.name}
            className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 text-sm"
          >
            <span className="flex items-center gap-3">
              <input
                type="checkbox"
                className="h-5 w-5 accent-emerald-600"
                checked={chosen.includes(option.name)}
                onChange={(e) =>
                  setChosen((prev) =>
                    e.target.checked
                      ? [...prev, option.name]
                      : prev.filter((n) => n !== option.name),
                  )
                }
              />
              {option.name}
            </span>
            {option.price > 0 && <span>+{formatRupiah(option.price)}</span>}
          </label>
        ))}
        <Input
          aria-label="Catatan"
          placeholder="Catatan, misalnya tanpa bawang"
          maxLength={200}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <Button
          size="lg"
          className="w-full"
          onClick={() => {
            onAdd(product, options, note.trim());
            onClose();
          }}
        >
          Tambah · {formatRupiah(price)}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
