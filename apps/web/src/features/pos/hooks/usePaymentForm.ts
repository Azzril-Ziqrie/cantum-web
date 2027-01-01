"use client";

import type { CreateTransactionInput, Transaction } from "@onepay/types";
import { useState } from "react";
import { useCheckoutMutation } from "./useCheckoutMutation";

export function usePaymentForm(
  order: Omit<CreateTransactionInput, "cashReceived">,
  totalAmount: number,
  onSuccessTransaction: (data: Transaction) => void,
) {
  const [cashReceivedInput, setCashReceivedInput] = useState("");
  const checkoutMutation = useCheckoutMutation();

  const isCash = order.paymentMethod === "cash";
  const cashReceived = Number(cashReceivedInput) || 0;
  const changeAmount = cashReceived - totalAmount;
  const isCashValid = !isCash || cashReceived >= totalAmount;

  const handleProcessPayment = () => {
    if (!isCashValid || order.items.length === 0) return;
    checkoutMutation.mutate(
      { ...order, cashReceived: isCash ? cashReceived : undefined },
      {
        onSuccess: (data) => {
          setCashReceivedInput("");
          onSuccessTransaction(data);
        },
      },
    );
  };

  return {
    cashReceivedInput,
    setCashReceivedInput,
    changeAmount,
    isCashValid,
    handlePresetCash: (amount: number) => setCashReceivedInput(String(amount)),
    handleProcessPayment,
    isPending: checkoutMutation.isPending,
  };
}
