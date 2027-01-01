"use client";

import type { CreateTransactionInput, Transaction } from "@onepay/types";
import { Loader2 } from "lucide-react";
import { Button } from "../../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog";
import { FormGroup, FormLabel } from "../../../components/ui/form";
import { Input } from "../../../components/ui/input";
import { formatRupiah } from "../../../lib/utils";
import { usePaymentForm } from "../hooks/usePaymentForm";
import { PaymentCashCalculator } from "./PaymentCashCalculator";
import { PaymentMethodSelector } from "./PaymentMethodSelector";

interface PaymentModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  order: Omit<CreateTransactionInput, "cashReceived">;
  totalAmount: number;
  onCustomerNameChange: (val: string) => void;
  onCustomerPhoneChange: (val: string) => void;
  onPaymentMethodChange: (val: "cash" | "qris" | "transfer") => void;
  onSuccessTransaction: (transaction: Transaction) => void;
}

export function PaymentModal({
  isOpen,
  onOpenChange,
  order,
  totalAmount,
  onCustomerNameChange,
  onCustomerPhoneChange,
  onPaymentMethodChange,
  onSuccessTransaction,
}: PaymentModalProps) {
  const form = usePaymentForm(order, totalAmount, onSuccessTransaction);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader className="mb-4">
          <DialogTitle>Pembayaran</DialogTitle>
          <p className="text-3xl tabular-nums text-slate-900">
            {formatRupiah(totalAmount)}
          </p>
        </DialogHeader>

        <div className="mb-4 grid grid-cols-2 gap-3">
          <FormGroup>
            <FormLabel htmlFor="customer-name">Nama (opsional)</FormLabel>
            <Input
              id="customer-name"
              value={order.customerName ?? ""}
              onChange={(e) => onCustomerNameChange(e.target.value)}
            />
          </FormGroup>
          <FormGroup>
            <FormLabel htmlFor="customer-phone">WhatsApp (opsional)</FormLabel>
            <Input
              id="customer-phone"
              inputMode="tel"
              value={order.customerPhone ?? ""}
              onChange={(e) => onCustomerPhoneChange(e.target.value)}
            />
          </FormGroup>
        </div>

        <PaymentMethodSelector
          paymentMethod={order.paymentMethod}
          onPaymentMethodChange={onPaymentMethodChange}
        />

        {order.paymentMethod === "cash" ? (
          <PaymentCashCalculator
            totalAmount={totalAmount}
            cashReceivedInput={form.cashReceivedInput}
            onCashReceivedChange={form.setCashReceivedInput}
            onPresetCash={form.handlePresetCash}
            changeAmount={form.changeAmount}
            isCashValid={form.isCashValid}
          />
        ) : (
          <p className="mb-4 rounded-2xl bg-emerald-50 p-4 text-xs text-slate-700">
            Pastikan dana sudah masuk sebelum menyelesaikan. Sistem belum
            memverifikasi pembayaran ini otomatis.
          </p>
        )}

        <Button
          size="lg"
          onClick={form.handleProcessPayment}
          disabled={!form.isCashValid || form.isPending}
          className="w-full"
        >
          {form.isPending && <Loader2 className="h-5 w-5 animate-spin" />}
          Selesaikan Pembayaran
        </Button>
      </DialogContent>
    </Dialog>
  );
}
