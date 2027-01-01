"use client";

import { type Product, type Transaction, calcTotals } from "@onepay/types";
import { useState } from "react";
import { DashboardLayout } from "../../../components/layout/dashboard-layout";
import { Button } from "../../../components/ui/button";
import { CartSidebar } from "../../../features/pos/components/CartSidebar";
import { OptionsDialog } from "../../../features/pos/components/OptionsDialog";
import { PaymentModal } from "../../../features/pos/components/PaymentModal";
import { ProductGrid } from "../../../features/pos/components/ProductGrid";
import { ReceiptModal } from "../../../features/pos/components/ReceiptModal";
import { useCart } from "../../../features/pos/hooks/useCart";
import { usePosProducts } from "../../../features/pos/hooks/usePosProducts";
import { useCurrentShift } from "../../../features/shift/hooks/useShift";
import { useTenant } from "../../../features/tenant/hooks/useTenant";
import { formatRupiah } from "../../../lib/utils";

export default function POSDashboardPage() {
  const { tenant } = useTenant();
  const [search, setSearch] = useState("");
  const { products, isLoading } = usePosProducts(search);
  const { cart, addToCart, updateQty, removeFromCart, clearCart, totalQty } =
    useCart();
  const shift = useCurrentShift();

  const [choosing, setChoosing] = useState<Product | null>(null);
  const [orderType, setOrderType] = useState<"dine_in" | "takeaway">("dine_in");
  const [tableNumber, setTableNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "cash" | "qris" | "transfer"
  >("cash");
  const [isCartOpen, setCartOpen] = useState(false);
  const [isPaying, setPaying] = useState(false);
  const [receipt, setReceipt] = useState<Transaction | null>(null);

  const totals = calcTotals(
    cart,
    Number(tenant?.taxPercent ?? 0),
    Number(tenant?.servicePercent ?? 0),
  );

  const order = {
    customerName,
    customerPhone: customerPhone.trim() || undefined,
    paymentMethod,
    orderType,
    tableNumber,
    items: cart.map((item) => ({
      productId: item.productId,
      qty: item.qty,
      options: (item.options ?? []).map((o) => o.name),
      note: item.note || undefined,
    })),
  };

  const select = (product: Product) =>
    product.options?.length ? setChoosing(product) : addToCart(product);

  const finish = (transaction: Transaction) => {
    setReceipt(transaction);
    setPaying(false);
    setCartOpen(false);
    clearCart();
    setCustomerName("");
    setCustomerPhone("");
    setTableNumber("");
  };

  return (
    <DashboardLayout requiredPermission="pos:access" defaultCollapsed>
      <div className="relative flex h-full w-full overflow-hidden">
        <main className="min-w-0 flex-1 overflow-y-auto p-4 pb-24 sm:p-6">
          <h1 className="mb-4 text-2xl tracking-tight">Kasir</h1>
          <ProductGrid
            products={products}
            search={search}
            isLoading={isLoading}
            onSearchChange={setSearch}
            onSelect={select}
          />
        </main>

        <CartSidebar
          isOpen={isCartOpen}
          onClose={() => setCartOpen(false)}
          cart={cart}
          totals={totals}
          orderType={orderType}
          tableNumber={tableNumber}
          hasShift={!!shift.data}
          onOrderTypeChange={setOrderType}
          onTableNumberChange={setTableNumber}
          onUpdateQty={updateQty}
          onRemoveItem={removeFromCart}
          onCheckout={() => setPaying(true)}
        />

        {!isCartOpen && (
          <Button
            size="lg"
            onClick={() => setCartOpen(true)}
            className="fixed bottom-4 right-4 z-40 lg:hidden"
          >
            Pesanan ({totalQty}) · {formatRupiah(totals.totalAmount)}
          </Button>
        )}

        {choosing && (
          <OptionsDialog
            product={choosing}
            onClose={() => setChoosing(null)}
            onAdd={addToCart}
          />
        )}

        <PaymentModal
          isOpen={isPaying}
          onOpenChange={setPaying}
          order={order}
          totalAmount={totals.totalAmount}
          onCustomerNameChange={setCustomerName}
          onCustomerPhoneChange={setCustomerPhone}
          onPaymentMethodChange={setPaymentMethod}
          onSuccessTransaction={finish}
        />

        {receipt && (
          <ReceiptModal
            transaction={receipt}
            merchant={{
              name: tenant?.name || "Cantum OnePay",
              phone: tenant?.phone || "-",
              address: tenant?.address || "-",
              receiptFooter: tenant?.receiptFooter || "Terima kasih!",
            }}
            onClose={() => setReceipt(null)}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
