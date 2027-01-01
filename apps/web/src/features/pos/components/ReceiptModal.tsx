"use client";

import type { Transaction } from "@onepay/types";
import { Printer, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog";
import { formatRupiah } from "../../../lib/utils";
import { useThermalPrinter } from "../hooks/useThermalPrinter";
import { lineLabel } from "../utils/cart";
import { formatEscPosReceipt } from "../utils/escPosFormatter";
import { cashRows, orderLabel, receiptRows } from "../utils/receiptRows";
import { generateWhatsAppReceiptUrl } from "../utils/waReceiptFormatter";
import { ThermalReceiptPrintPortal } from "./ThermalReceiptPrintPortal";

interface ReceiptModalProps {
  transaction: Transaction;
  merchant: {
    name: string;
    phone: string;
    address: string;
    receiptFooter: string;
  };
  onClose: () => void;
}

export function ReceiptModal({
  transaction,
  merchant,
  onClose,
}: ReceiptModalProps) {
  const printer = useThermalPrinter();
  const items = (transaction.items ?? []).map((i) => ({
    ...i,
    productName: lineLabel(i),
  }));
  const rows = [
    ...receiptRows(transaction),
    ["TOTAL", transaction.totalAmount] as [string, number],
    ...cashRows(transaction),
  ];
  const data = {
    merchant,
    cart: items,
    paymentMethod: transaction.paymentMethod,
    totalAmount: transaction.totalAmount,
    orderLabel: orderLabel(transaction),
    rows: receiptRows(transaction),
    cash: cashRows(transaction),
  };

  const handlePrint = async () => {
    const type =
      localStorage.getItem("op_printer_type") || printer.connectionType;
    if (type === "web_usb") {
      await printer.connectUsb(formatEscPosReceipt(data));
    } else {
      window.print();
    }
  };

  const handleSendWA = () => {
    if (!transaction.customerPhone) {
      toast.warning("Nomor WhatsApp pelanggan belum diisi.");
      return;
    }
    window.open(
      generateWhatsAppReceiptUrl(transaction.customerPhone, data),
      "_blank",
    );
  };

  return (
    <>
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-sm space-y-3">
          <DialogHeader>
            <DialogTitle>Pembayaran diterima</DialogTitle>
            <p className="text-xs text-slate-500">
              {orderLabel(transaction)} ·{" "}
              {transaction.paymentMethod.toUpperCase()}
            </p>
          </DialogHeader>
          <div className="space-y-1 rounded-2xl bg-slate-50 p-4 text-xs">
            {items.map((item) => (
              <div key={item.id} className="flex justify-between gap-2">
                <span>
                  {item.qty}x {item.productName}
                </span>
                <span>{formatRupiah(item.subtotal)}</span>
              </div>
            ))}
            <div className="border-t border-dashed border-slate-300 pt-2">
              {rows.map(([label, amount]) => (
                <div key={label} className="flex justify-between">
                  <span>{label}</span>
                  <span>{formatRupiah(amount)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handlePrint} className="flex-1">
              <Printer className="h-4 w-4" />
              Cetak
            </Button>
            <Button variant="outline" onClick={handleSendWA} className="flex-1">
              <Send className="h-4 w-4" />
              WhatsApp
            </Button>
          </div>
          <Button onClick={onClose} className="w-full">
            Pesanan Baru
          </Button>
        </DialogContent>
      </Dialog>
      <ThermalReceiptPrintPortal {...data} />
    </>
  );
}
