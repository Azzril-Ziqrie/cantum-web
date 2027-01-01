import { db } from "@onepay/db";
import { calcTotals } from "@onepay/types";
import { parseOptions } from "../../utils/options";
import {
  type PaginationQuery,
  createPaginationMeta,
  parsePaginationParams,
} from "../../utils/pagination";

export interface CreateTransactionItemInput {
  productId: string;
  qty: number;
  options?: string[];
  note?: string;
}

export interface CreateTransactionInput {
  userId?: string;
  customerName?: string;
  customerPhone?: string;
  paymentMethod: "cash" | "qris" | "transfer";
  orderType?: "dine_in" | "takeaway";
  tableNumber?: string;
  note?: string;
  cashReceived?: number;
  items: CreateTransactionItemInput[];
}

export interface TransactionFilterQuery extends PaginationQuery {
  startDate?: string;
  endDate?: string;
  paymentMethod?: string;
  status?: string;
}

/** Decimal Prisma menjadi number dan JSON tambahan menjadi array untuk respons API. */
function serializeTransaction<
  T extends {
    totalAmount: unknown;
    subtotal?: unknown;
    serviceAmount?: unknown;
    taxAmount?: unknown;
    cashReceived?: unknown;
    items: { price: unknown; subtotal: unknown; options?: string }[];
  },
>(t: T) {
  type Money =
    | "totalAmount"
    | "subtotal"
    | "serviceAmount"
    | "taxAmount"
    | "cashReceived"
    | "items";
  const rest = t as Omit<T, Money>;
  return {
    ...rest,
    totalAmount: Number(t.totalAmount),
    subtotal: Number(t.subtotal ?? 0),
    serviceAmount: Number(t.serviceAmount ?? 0),
    taxAmount: Number(t.taxAmount ?? 0),
    cashReceived: t.cashReceived == null ? null : Number(t.cashReceived),
    items: t.items.map((i) => ({
      ...i,
      price: Number(i.price),
      subtotal: Number(i.subtotal),
      options: parseOptions(i.options),
    })),
  };
}

export class TransactionService {
  static async createTransaction(
    tenantId: string,
    input: CreateTransactionInput,
  ) {
    if (!Array.isArray(input.items) || input.items.length === 0) {
      throw new Error("Item transaksi tidak boleh kosong.");
    }
    if (!["cash", "qris", "transfer"].includes(input.paymentMethod)) {
      throw new Error("Metode pembayaran tidak dikenal.");
    }
    const orderType = input.orderType ?? "dine_in";
    if (!["dine_in", "takeaway"].includes(orderType)) {
      throw new Error("Jenis pesanan tidak dikenal.");
    }
    for (const item of input.items) {
      if (!Number.isInteger(item.qty) || item.qty < 1 || item.qty > 999) {
        throw new Error("Jumlah item harus bilangan bulat 1 sampai 999.");
      }
    }

    const tenant = await db.tenant.findUnique({ where: { id: tenantId } });
    const userId = input.userId;
    if (!tenant || !userId) {
      throw new Error("Toko atau kasir tidak valid.");
    }

    const products = await db.product.findMany({
      where: { id: { in: input.items.map((i) => i.productId) }, tenantId },
    });

    const lines = input.items.map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) {
        throw new Error("Produk tidak ditemukan di toko ini.");
      }
      const available = parseOptions(product.options);
      const chosen = [...new Set(item.options ?? [])].map((name) => {
        const option = available.find((o) => o.name === name);
        if (!option) {
          throw new Error(`Tambahan '${name}' tidak ada di ${product.name}.`);
        }
        return option;
      });
      const price =
        Number(product.price) + chosen.reduce((sum, o) => sum + o.price, 0);
      return {
        productId: product.id,
        productName: product.name,
        price,
        qty: item.qty,
        subtotal: price * item.qty,
        options: JSON.stringify(chosen),
        note: item.note?.trim().slice(0, 200) || null,
      };
    });

    const totals = calcTotals(
      lines,
      Number(tenant.taxPercent ?? 0),
      Number(tenant.servicePercent ?? 0),
    );

    let cashReceived: number | null = null;
    if (input.paymentMethod === "cash") {
      cashReceived = Number(input.cashReceived);
      if (!Number.isFinite(cashReceived) || cashReceived < totals.totalAmount) {
        throw new Error("Uang yang diterima kurang dari total tagihan.");
      }
    }

    return await db.$transaction(async (tx) => {
      const shift = await tx.shift.findFirst({
        where: { tenantId, userId, status: "open" },
      });
      // updateMany mengunci baris shift, jadi klerek tidak bisa menyalip penjualan ini.
      const locked = shift
        ? await tx.shift.updateMany({
            where: { id: shift.id, status: "open" },
            data: { status: "open" },
          })
        : { count: 0 };
      if (!shift || locked.count === 0) {
        throw new Error("Buka shift dulu sebelum menerima pembayaran.");
      }

      for (const product of products) {
        if (product.isService) continue;
        const qty = lines
          .filter((l) => l.productId === product.id)
          .reduce((sum, l) => sum + l.qty, 0);
        const updated = await tx.product.updateMany({
          where: { id: product.id, tenantId, stock: { gte: qty } },
          data: { stock: { decrement: qty } },
        });
        if (updated.count === 0) {
          throw new Error(`Stok ${product.name} tidak cukup.`);
        }
      }

      const transaction = await tx.transaction.create({
        data: {
          tenantId,
          userId,
          shiftId: shift.id,
          customerName: input.customerName?.trim() || "Umum",
          customerPhone: input.customerPhone,
          paymentMethod: input.paymentMethod,
          orderType,
          tableNumber:
            orderType === "dine_in"
              ? input.tableNumber?.trim().slice(0, 20) || null
              : null,
          note: input.note?.trim().slice(0, 200) || null,
          ...totals,
          cashReceived,
          status: "completed",
          items: { create: lines },
        },
        include: { items: true },
      });

      return serializeTransaction(transaction);
    });
  }

  static async getTransactions(
    tenantId: string,
    query: TransactionFilterQuery = {},
  ) {
    const { page, limit, skip, search, sortBy, sortOrder } =
      parsePaginationParams(query);
    const { startDate, endDate, paymentMethod, status } = query;

    const dateFilter =
      startDate || endDate
        ? {
            createdAt: {
              ...(startDate ? { gte: new Date(startDate) } : {}),
              ...(endDate ? { lte: new Date(endDate) } : {}),
            },
          }
        : {};

    const whereClause = {
      tenantId,
      ...dateFilter,
      ...(paymentMethod ? { paymentMethod } : {}),
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { id: { contains: search, mode: "insensitive" as const } },
              {
                customerName: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                customerPhone: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
            ],
          }
        : {}),
    };

    const [transactions, totalItems] = await Promise.all([
      db.transaction.findMany({
        where: whereClause,
        include: { items: true },
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      db.transaction.count({ where: whereClause }),
    ]);

    const meta = createPaginationMeta(page, limit, totalItems);
    const formattedTransactions = transactions.map(serializeTransaction);
    return { data: formattedTransactions, meta };
  }
}
