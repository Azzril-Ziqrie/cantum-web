import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  console.log(
    "🌱 Starting Cantum OnePay Database Seeding (with Multi-Tenant Subdomain & Dynamic RBAC)...",
  );

  // Clean existing data in reverse order of foreign keys
  await db.subscriptionInvoice.deleteMany();
  await db.subscription.deleteMany();
  await db.plan.deleteMany();
  await db.transactionItem.deleteMany();
  await db.transaction.deleteMany();
  await db.shift.deleteMany();
  await db.product.deleteMany();
  await db.user.deleteMany();
  await db.role.deleteMany();
  await db.tenant.deleteMany();

  const passwordHash = await Bun.password.hash("password123");

  // 0. Create SaaS Plans
  const planStarter = await db.plan.create({
    data: {
      code: "starter",
      name: "Starter Trial Merchant",
      price: 0,
      billingCycle: "monthly",
      maxCashiers: 2,
      allowWhiteLabel: false,
      allowExportExcel: false,
      featuresJson: JSON.stringify([
        "Hingga 2 Akun Kasir",
        "Laporan Transaksi Harian",
        "Cetak Struk Thermal",
        "Subdomain Toko Pribadi",
      ]),
      isActive: true,
    },
  });

  const planPro = await db.plan.create({
    data: {
      code: "pro",
      name: "Pro Merchant White-Label",
      price: 99000,
      billingCycle: "monthly",
      maxCashiers: 5,
      allowWhiteLabel: true,
      allowExportExcel: true,
      featuresJson: JSON.stringify([
        "Multi-kasir hingga 5 user",
        "Custom Logo & Header Struk",
        "Dynamic RBAC & Custom Role Toko",
        "Ekspor Laporan Excel / CSV",
        "Support Prioritas WA 24/7",
      ]),
      isActive: true,
    },
  });

  const planEnterprise = await db.plan.create({
    data: {
      code: "enterprise",
      name: "Enterprise Multi-Cabang",
      price: 249000,
      billingCycle: "monthly",
      maxCashiers: 20,
      allowWhiteLabel: true,
      allowExportExcel: true,
      featuresJson: JSON.stringify([
        "Kasir Unlimited (Hingga 20 kasir)",
        "100% White-Label & Custom Domain",
        "Multi-cabang & API Integration",
        "Custom Roles & Granular Permissions",
        "Dedicated Account Manager",
      ]),
      isActive: true,
    },
  });

  // 1. Create Dedicated Platform System Workspace for Super Admin
  const tenantPlatform = await db.tenant.create({
    data: {
      name: "Cantum OnePay Platform Global",
      subdomain: "admin",
      status: "active",
      phone: "0812-9988-7766",
      address: "Jakarta Pusat",
      receiptFooter: "Cantum OnePay Enterprise Platform Provider",
    },
  });

  // 2. Create Demo Merchant 1 (Apparel Distro)
  const tenantDistro = await db.tenant.create({
    data: {
      name: "Kopi Senja",
      subdomain: "kopisenja",
      status: "active",
      phone: "0812-9988-7766",
      address: "Jl. Merdeka Raya No. 45, Jakarta Selatan",
      receiptFooter: "Terima kasih sudah mampir di Kopi Senja!",
    },
  });

  const distroExpires = new Date();
  distroExpires.setMonth(distroExpires.getMonth() + 1);

  const subDistro = await db.subscription.create({
    data: {
      tenantId: tenantDistro.id,
      planId: planPro.id,
      status: "active",
      startsAt: new Date(),
      expiresAt: distroExpires,
      autoRenew: true,
    },
  });

  await db.subscriptionInvoice.create({
    data: {
      subscriptionId: subDistro.id,
      amount: 99000,
      status: "paid",
      paidAt: new Date(),
      paymentGatewayTxId: "MIDTRANS_SEED_01",
    },
  });

  // 1.1 Create Dynamic Roles for Tenant 1 (Distro)
  const roleSupervisorDistro = await db.role.create({
    data: {
      tenantId: tenantDistro.id,
      name: "Supervisor Toko",
      code: "supervisor",
      description:
        "Dapat memberikan diskon khusus, void transaksi, dan melihat laporan penjualan",
      isSystem: false,
      permissions: JSON.stringify([
        "pos:access",
        "pos:discount",
        "pos:void_tx",
        "pos:shift_approve",
        "products:read",
        "products:create",
        "products:update",
        "transactions:read",
        "transactions:export",
      ]),
    },
  });

  const roleGudangDistro = await db.role.create({
    data: {
      tenantId: tenantDistro.id,
      name: "Admin Dapur & Stok",
      code: "warehouse_admin",
      description:
        "Hanya mengelola katalog produk, harga modal, dan update stok barang",
      isSystem: false,
      permissions: JSON.stringify([
        "products:read",
        "products:create",
        "products:update",
        "products:delete",
      ]),
    },
  });

  // 2. Create Demo Tenant 2 (Barbershop & Grooming)
  const tenantBarber = await db.tenant.create({
    data: {
      name: "Warung Bu Rina",
      subdomain: "warungbu",
      status: "trial",
      phone: "0819-8765-4321",
      address: "Jl. Sudirman Plaza No. 12, Bandung",
      receiptFooter: "Terima kasih sudah makan di Warung Bu Rina!",
    },
  });

  const barberExpires = new Date();
  barberExpires.setDate(barberExpires.getDate() + 14);

  await db.subscription.create({
    data: {
      tenantId: tenantBarber.id,
      planId: planStarter.id,
      status: "trial",
      startsAt: new Date(),
      expiresAt: barberExpires,
      autoRenew: true,
    },
  });

  // 2.1 Create Dynamic Role for Tenant 2 (Barbershop)
  const roleKapsterSenior = await db.role.create({
    data: {
      tenantId: tenantBarber.id,
      name: "Kasir Senior",
      code: "senior_cashier",
      description: "Kasir dengan akses rekap harian",
      isSystem: false,
      permissions: JSON.stringify(["pos:access", "transactions:read"]),
    },
  });

  // 3. Create Demo Users (Owner, Supervisor, Cashier, Superadmin)
  const userOwner = await db.user.create({
    data: {
      tenantId: tenantDistro.id,
      name: "Pemilik Kopi Senja",
      email: "owner@onepay.test",
      passwordHash,
      role: "owner",
    },
  });

  const userSupervisor = await db.user.create({
    data: {
      tenantId: tenantDistro.id,
      name: "Budi (Supervisor)",
      email: "supervisor@onepay.test",
      passwordHash,
      role: roleSupervisorDistro.code,
      roleId: roleSupervisorDistro.id,
    },
  });

  const userKasir = await db.user.create({
    data: {
      tenantId: tenantDistro.id,
      name: "Siti (Kasir Utama)",
      email: "kasir@onepay.test",
      passwordHash,
      role: "cashier",
    },
  });

  const userZaqi = await db.user.create({
    data: {
      tenantId: tenantDistro.id,
      name: "Zaqi (PM Owner)",
      email: "zaqi@onepay.test",
      passwordHash,
      role: "owner",
    },
  });

  const userIlham = await db.user.create({
    data: {
      tenantId: tenantDistro.id,
      name: "Ilham (Fullstack Lead)",
      email: "ilham@onepay.test",
      passwordHash,
      role: "owner",
    },
  });

  const userAdmin = await db.user.create({
    data: {
      tenantId: tenantPlatform.id,
      name: "Platform Super Admin",
      email: "admin@onepay.test",
      passwordHash,
      role: "superadmin",
    },
  });

  // Barber Tenant Staff
  await db.user.create({
    data: {
      tenantId: tenantBarber.id,
      name: "Rian (Kasir Senior)",
      email: "rian@warung.onepay.test",
      passwordHash,
      role: roleKapsterSenior.code,
      roleId: roleKapsterSenior.id,
    },
  });

  // 4. Menu F&B. isService = dibuat saat dipesan (stok tidak dihitung).
  const coffee = JSON.stringify([
    { name: "Es", price: 0 },
    { name: "Extra shot", price: 6000 },
    { name: "Susu oat", price: 8000 },
  ]);
  const meal = JSON.stringify([
    { name: "Telur", price: 5000 },
    { name: "Ekstra pedas", price: 0 },
  ]);
  const menu: [string, string, number, string, number | null][] = [
    ["Kopi Susu Senja", "Kopi", 22000, coffee, null],
    ["Americano", "Kopi", 20000, coffee, null],
    ["Matcha Latte", "Non-Kopi", 28000, "[]", null],
    ["Teh Lemon", "Non-Kopi", 18000, "[]", null],
    ["Nasi Goreng Kampung", "Makanan", 32000, meal, null],
    ["Mie Goreng Jawa", "Makanan", 30000, meal, null],
    ["Kentang Goreng", "Camilan", 18000, "[]", null],
    ["Croissant Butter", "Camilan", 24000, "[]", 12],
    ["Air Mineral", "Non-Kopi", 8000, "[]", 3],
  ];
  for (const [name, category, price, options, stock] of menu) {
    await db.product.create({
      data: {
        tenantId: tenantDistro.id,
        name,
        category,
        price,
        options,
        isService: stock === null,
        stock: stock ?? 0,
      },
    });
  }
  for (const [name, price] of [
    ["Nasi Ayam Geprek", 23000],
    ["Soto Ayam", 20000],
    ["Es Teh Manis", 5000],
  ] as const) {
    await db.product.create({
      data: { tenantId: tenantBarber.id, name, price, isService: true },
    });
  }

  console.log("✅ Seed selesai. Akun demo ada di packages/db/prisma/seed.ts");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
