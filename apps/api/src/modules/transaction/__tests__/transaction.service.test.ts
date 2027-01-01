import { describe, expect, it, mock } from "bun:test";
import { TransactionService } from "@/modules/transaction/transaction.service";

const mockTransactions = [
  {
    id: "trx-1",
    tenantId: "tenant-test-01",
    userId: "user-test-01",
    customerName: "Budi Test",
    customerPhone: "081234567890",
    paymentMethod: "cash",
    totalAmount: 130000,
    status: "completed",
    createdAt: new Date(),
    items: [
      {
        id: "ti-1",
        transactionId: "trx-1",
        productId: "p1",
        productName: "Kaos Polos Cotton 30s",
        price: 65000,
        qty: 2,
        subtotal: 130000,
      },
    ],
  },
];

const product = {
  id: "p1",
  tenantId: "tenant-test-01",
  name: "Kopi Susu",
  price: 65000,
  stock: 50,
  isService: false,
  options: JSON.stringify([{ name: "Extra shot", price: 5000 }]),
};
const state = { shiftOpen: true, stockOk: true };

mock.module("@onepay/db", () => ({
  db: {
    tenant: {
      findUnique: async () => ({
        id: "tenant-test-01",
        taxPercent: 10,
        servicePercent: 0,
      }),
    },
    product: {
      findMany: async () => [product],
    },
    transaction: {
      findMany: async () => mockTransactions,
      count: async () => mockTransactions.length,
    },
    $transaction: async (fn: (tx: unknown) => unknown) =>
      fn({
        shift: {
          findFirst: async () => (state.shiftOpen ? { id: "s1" } : null),
          updateMany: async () => ({ count: 1 }),
        },
        product: {
          updateMany: async () => ({ count: state.stockOk ? 1 : 0 }),
        },
        transaction: {
          create: async (args: {
            data: Record<string, unknown> & { items: { create: unknown[] } };
          }) => ({
            ...args.data,
            id: "trx-new",
            createdAt: new Date(),
            items: args.data.items.create,
          }),
        },
      }),
  },
}));

describe("TransactionService Unit Tests", () => {
  it("should throw error if transaction items are empty", async () => {
    try {
      await TransactionService.createTransaction("tenant-test-01", {
        paymentMethod: "cash",
        items: [],
      });
      expect(true).toBe(false);
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(Error);
      if (error instanceof Error) {
        expect(error.message).toContain("kosong");
      }
    }
  });

  it("should calculate total amount correctly for transactions", async () => {
    const result = await TransactionService.createTransaction(
      "tenant-test-01",
      {
        userId: "user-test-01",
        customerName: "Budi Test",
        paymentMethod: "cash",
        cashReceived: 200000,
        items: [{ productId: "p1", qty: 2 }],
      },
    );

    expect(result).toBeDefined();
    expect(result).toHaveProperty("totalAmount");
    expect(result.customerName).toBe("Budi Test");
    expect(result.subtotal).toBe(130000);
    expect(result.totalAmount).toBe(143000);
  });

  it("should return paginated transaction history with meta info", async () => {
    const result = await TransactionService.getTransactions("tenant-test-01", {
      page: 1,
      limit: 10,
    });

    expect(result).toBeDefined();
    expect(result).toHaveProperty("data");
    expect(result).toHaveProperty("meta");
    expect(result.meta.page).toBe(1);
  });

  it("should filter transactions by paymentMethod and date range", async () => {
    const result = await TransactionService.getTransactions("tenant-test-01", {
      paymentMethod: "cash",
      startDate: "2026-08-01",
      endDate: "2026-08-31",
    });

    expect(result).toBeDefined();
    expect(result.data.length).toBeGreaterThan(0);
    expect(result.data[0].paymentMethod).toBe("cash");
  });

  const sell = (extra: Record<string, unknown> = {}) =>
    TransactionService.createTransaction("tenant-test-01", {
      userId: "user-test-01",
      paymentMethod: "cash",
      cashReceived: 500000,
      items: [{ productId: "p1", qty: 1 }],
      ...extra,
    });

  it("should add option price to the line", async () => {
    const result = await sell({
      items: [{ productId: "p1", qty: 1, options: ["Extra shot"] }],
    });
    expect(result.subtotal).toBe(70000);
  });

  it("should reject negative or fractional quantity", async () => {
    for (const qty of [-5, 0, 1.5]) {
      await expect(sell({ items: [{ productId: "p1", qty }] })).rejects.toThrow(
        "Jumlah item",
      );
    }
  });

  it("should reject unknown product and unknown option", async () => {
    await expect(
      sell({ items: [{ productId: "nope", qty: 1 }] }),
    ).rejects.toThrow("tidak ditemukan");
    await expect(
      sell({ items: [{ productId: "p1", qty: 1, options: ["Gratis"] }] }),
    ).rejects.toThrow("tidak ada");
  });

  it("should reject insufficient cash", async () => {
    await expect(sell({ cashReceived: 1000 })).rejects.toThrow("kurang");
  });

  it("should reject sale without open shift or stock", async () => {
    state.shiftOpen = false;
    await expect(sell()).rejects.toThrow("Buka shift");
    state.shiftOpen = true;
    state.stockOk = false;
    await expect(sell()).rejects.toThrow("Stok");
    state.stockOk = true;
  });
});
