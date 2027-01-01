import { db } from "@onepay/db";

const money = (value: unknown) => (value == null ? null : Number(value));

function cleanAmount(value: unknown, label: string, min = 0): number {
  const amount = Number(value);
  if (
    value === "" ||
    value == null ||
    !Number.isInteger(amount) ||
    amount < min ||
    amount > 1_000_000_000
  ) {
    throw new Error(`${label} harus angka rupiah yang valid.`);
  }
  return amount;
}

const include = {
  movements: { orderBy: { createdAt: "asc" as const } },
  user: { select: { name: true } },
};

function serialize(shift: any, approverName?: string | null) {
  const { user, movements, ...rest } = shift;
  return {
    ...rest,
    userName: user?.name,
    approvedByName: approverName ?? null,
    openingCash: Number(shift.openingCash),
    countedCash: money(shift.countedCash),
    expectedCash: money(shift.expectedCash),
    difference: money(shift.difference),
    movements: (movements ?? []).map((m: { amount: unknown }) => ({
      ...m,
      amount: Number(m.amount),
    })),
  };
}

export class ShiftService {
  static async getCurrent(tenantId: string, userId: string) {
    const shift = await db.shift.findFirst({
      where: { tenantId, userId, status: "open" },
      include,
    });
    // Sengaja tanpa total penjualan: kasir menghitung uang tanpa tahu angka sistem.
    return shift ? serialize(shift) : null;
  }

  static async open(tenantId: string, userId: string, openingCash: unknown) {
    const amount = cleanAmount(openingCash, "Modal awal");
    const shift = await db.$transaction(
      async (tx) => {
        const existing = await tx.shift.findFirst({
          where: { tenantId, userId, status: "open" },
        });
        if (existing) {
          throw new Error("Shift kamu masih terbuka. Tutup dulu (klerek).");
        }
        return tx.shift.create({
          data: { tenantId, userId, openingCash: amount },
          include,
        });
      },
      { isolationLevel: "Serializable" },
    );
    return serialize(shift);
  }

  static async addMovement(
    tenantId: string,
    userId: string,
    input: { type?: string; amount?: unknown; reason?: string },
  ) {
    const amount = cleanAmount(input.amount, "Nominal", 1);
    const reason = input.reason?.trim().slice(0, 200);
    if (input.type !== "in" && input.type !== "out") {
      throw new Error("Jenis kas harus masuk atau keluar.");
    }
    if (!reason) throw new Error("Alasan kas wajib diisi.");
    const type = input.type;

    return db.$transaction(async (tx) => {
      const shift = await tx.shift.findFirst({
        where: { tenantId, userId, status: "open" },
      });
      const locked = shift
        ? await tx.shift.updateMany({
            where: { id: shift.id, status: "open" },
            data: { status: "open" },
          })
        : { count: 0 };
      if (!shift || locked.count === 0) {
        throw new Error("Tidak ada shift yang terbuka.");
      }
      const movement = await tx.cashMovement.create({
        data: { shiftId: shift.id, type, amount, reason },
      });
      return { ...movement, amount };
    });
  }

  /** Klerek: kasir memasukkan uang hasil hitung, baru sistem menampilkan selisih. */
  static async close(tenantId: string, userId: string, countedCash: unknown) {
    const counted = cleanAmount(countedCash, "Uang yang dihitung");

    const id = await db.$transaction(async (tx) => {
      const shift = await tx.shift.findFirst({
        where: { tenantId, userId, status: "open" },
      });
      const locked = shift
        ? await tx.shift.updateMany({
            where: { id: shift.id, status: "open" },
            data: { status: "closed", closedAt: new Date() },
          })
        : { count: 0 };
      if (!shift || locked.count === 0) {
        throw new Error("Tidak ada shift yang terbuka.");
      }
      const [sales, movements] = await Promise.all([
        tx.transaction.aggregate({
          where: {
            shiftId: shift.id,
            paymentMethod: "cash",
            status: "completed",
          },
          _sum: { totalAmount: true },
        }),
        tx.cashMovement.findMany({ where: { shiftId: shift.id } }),
      ]);
      const expected =
        Number(shift.openingCash) +
        Number(sales._sum.totalAmount ?? 0) +
        movements.reduce(
          (sum, m) => sum + (m.type === "in" ? 1 : -1) * Number(m.amount),
          0,
        );
      await tx.shift.update({
        where: { id: shift.id },
        data: {
          countedCash: counted,
          expectedCash: expected,
          difference: counted - expected,
        },
      });
      return shift.id;
    });

    return ShiftService.report(tenantId, userId, id, false);
  }

  static async addNote(
    tenantId: string,
    userId: string,
    shiftId: string,
    note?: string,
  ) {
    const text = note?.trim().slice(0, 300);
    if (!text) throw new Error("Alasan selisih wajib diisi.");
    const updated = await db.shift.updateMany({
      where: {
        id: shiftId,
        tenantId,
        userId,
        status: "closed",
        approvedAt: null,
      },
      data: { closingNote: text },
    });
    if (updated.count === 0) throw new Error("Shift tidak bisa diubah.");
    return { id: shiftId, closingNote: text };
  }

  static async approve(
    tenantId: string,
    approverId: string,
    approverRole: string,
    shiftId: string,
  ) {
    const shift = await db.shift.findFirst({
      where: { id: shiftId, tenantId, status: "closed" },
    });
    if (!shift) throw new Error("Shift tidak ditemukan.");
    if (Number(shift.difference) === 0) {
      throw new Error("Shift tanpa selisih tidak perlu disetujui.");
    }
    if (!shift.closingNote) {
      throw new Error("Kasir belum mengisi alasan selisih.");
    }
    if (shift.approvedAt) throw new Error("Selisih sudah disetujui.");
    if (shift.userId === approverId && approverRole !== "owner") {
      throw new Error("Tidak bisa menyetujui selisih shift sendiri.");
    }
    await db.shift.update({
      where: { id: shift.id },
      data: { approvedById: approverId, approvedAt: new Date() },
    });
    return ShiftService.report(tenantId, approverId, shift.id, true);
  }

  static async list(tenantId: string, userId: string, canSeeAll: boolean) {
    const shifts = await db.shift.findMany({
      where: { tenantId, ...(canSeeAll ? {} : { userId }) },
      include,
      orderBy: { openedAt: "desc" },
      take: 50,
    });
    return shifts.map((s) => serialize(s));
  }

  static async report(
    tenantId: string,
    userId: string,
    shiftId: string,
    canSeeAll: boolean,
  ) {
    const shift = await db.shift.findFirst({
      where: { id: shiftId, tenantId, ...(canSeeAll ? {} : { userId }) },
      include,
    });
    if (!shift) throw new Error("Shift tidak ditemukan.");
    if (shift.status === "open" && !canSeeAll) {
      throw new Error("Laporan tersedia setelah shift ditutup.");
    }
    const [transactions, approver] = await Promise.all([
      db.transaction.findMany({
        where: { shiftId: shift.id, status: "completed" },
        select: {
          paymentMethod: true,
          totalAmount: true,
          taxAmount: true,
          serviceAmount: true,
        },
      }),
      shift.approvedById
        ? db.user.findUnique({
            where: { id: shift.approvedById },
            select: { name: true },
          })
        : null,
    ]);
    const byMethod: Record<string, number> = { cash: 0, qris: 0, transfer: 0 };
    let totalSales = 0;
    let taxAmount = 0;
    let serviceAmount = 0;
    for (const t of transactions) {
      byMethod[t.paymentMethod] =
        (byMethod[t.paymentMethod] ?? 0) + Number(t.totalAmount);
      totalSales += Number(t.totalAmount);
      taxAmount += Number(t.taxAmount);
      serviceAmount += Number(t.serviceAmount);
    }
    const sumOf = (type: string) =>
      shift.movements
        .filter((m) => m.type === type)
        .reduce((sum, m) => sum + Number(m.amount), 0);

    return {
      ...serialize(shift, approver?.name),
      summary: {
        transactionCount: transactions.length,
        totalSales,
        byMethod,
        cashIn: sumOf("in"),
        cashOut: sumOf("out"),
        taxAmount,
        serviceAmount,
      },
    };
  }
}
