import type { Product, ProductOption, TransactionItem } from "@onepay/types";
import { useState } from "react";
import { lineKey } from "../utils/cart";

export function useCart() {
  const [cart, setCart] = useState<TransactionItem[]>([]);

  const addToCart = (
    product: Product,
    options: ProductOption[] = [],
    note = "",
  ) => {
    const price = product.price + options.reduce((s, o) => s + o.price, 0);
    const key = lineKey({ productId: product.id, options, note });
    setCart((prev) => {
      if (prev.some((i) => lineKey(i) === key)) {
        return prev.map((i) =>
          lineKey(i) === key
            ? { ...i, qty: i.qty + 1, subtotal: (i.qty + 1) * i.price }
            : i,
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          productName: product.name,
          price,
          qty: 1,
          subtotal: price,
          options,
          note,
        },
      ];
    });
  };

  const updateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          lineKey(i) === key
            ? { ...i, qty: i.qty + delta, subtotal: (i.qty + delta) * i.price }
            : i,
        )
        .filter((i) => i.qty > 0),
    );
  };

  const removeFromCart = (key: string) => {
    setCart((prev) => prev.filter((i) => lineKey(i) !== key));
  };

  const clearCart = () => setCart([]);
  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);

  return { cart, addToCart, updateQty, removeFromCart, clearCart, totalQty };
}
