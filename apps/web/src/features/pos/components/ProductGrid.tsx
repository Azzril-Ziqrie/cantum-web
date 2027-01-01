"use client";

import type { Product } from "@onepay/types";
import { Search } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { ProductCard } from "./ProductCard";

interface ProductGridProps {
  products: Product[];
  search: string;
  isLoading?: boolean;
  onSearchChange: (val: string) => void;
  onSelect: (product: Product) => void;
}

export function ProductGrid({
  products,
  search,
  isLoading,
  onSearchChange,
  onSelect,
}: ProductGridProps) {
  const [category, setCategory] = useState("Semua");
  const categories = ["Semua", ...new Set(products.map((p) => p.category))];
  const shown = categories.includes(category) ? category : "Semua";
  const visible = products.filter(
    (p) => shown === "Semua" || p.category === shown,
  );

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-4 top-3.5 h-4 w-4 text-slate-500" />
        <Input
          aria-label="Cari menu"
          placeholder="Cari menu"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-11"
        />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {categories.map((name) => (
          <Button
            key={name}
            variant={shown === name ? "primary" : "outline"}
            aria-pressed={shown === name}
            onClick={() => setCategory(name)}
            className="shrink-0 text-xs uppercase"
          >
            {name}
          </Button>
        ))}
      </div>
      {isLoading ? (
        <p className="py-16 text-center text-sm text-slate-500">Memuat menu…</p>
      ) : visible.length === 0 ? (
        <p className="py-16 text-center text-sm text-slate-500">
          Menu tidak ditemukan.
        </p>
      ) : (
        <section className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
          {visible.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelect={onSelect}
            />
          ))}
        </section>
      )}
    </div>
  );
}
