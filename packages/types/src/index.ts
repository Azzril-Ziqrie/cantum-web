export * from "./pricing";

export interface Tenant {
  taxPercent?: number;
  servicePercent?: number;
  id: string;
  subdomain?: string | null;
  name: string;
  logoUrl?: string | null;
  phone?: string | null;
  address?: string | null;
  receiptFooter: string;
  status: "trial" | "active" | "expired" | "suspended" | string;
  createdAt: Date;
}

export interface User {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  role: "owner" | "cashier";
  createdAt: Date;
}

export interface Product {
  category: string;
  options: ProductOption[];
  id: string;
  tenantId: string;
  name: string;
  price: number;
  stock: number;
  isService: boolean;
  createdAt: Date;
}

export interface TransactionItem {
  options?: ProductOption[];
  note?: string | null;
  id?: string;
  transactionId?: string;
  productId: string;
  productName: string;
  price: number;
  qty: number;
  subtotal: number;
}

export interface Transaction {
  orderType?: "dine_in" | "takeaway";
  tableNumber?: string | null;
  note?: string | null;
  subtotal?: number;
  serviceAmount?: number;
  taxAmount?: number;
  cashReceived?: number | null;
  id: string;
  tenantId: string;
  userId: string;
  customerName?: string | null;
  customerPhone?: string | null;
  totalAmount: number;
  paymentMethod: "cash" | "qris" | "transfer";
  status: "completed" | "cancelled";
  items?: TransactionItem[];
  createdAt: Date;
}

export interface CreateTransactionInput {
  customerName?: string;
  customerPhone?: string;
  paymentMethod: "cash" | "qris" | "transfer";
  orderType?: "dine_in" | "takeaway";
  tableNumber?: string;
  note?: string;
  cashReceived?: number;
  items: {
    productId: string;
    qty: number;
    options?: string[];
    note?: string;
  }[];
}

export interface Plan {
  id: string;
  code: string;
  name: string;
  price: number;
  billingCycle: "monthly" | "yearly" | string;
  maxCashiers: number;
  allowWhiteLabel: boolean;
  allowExportExcel: boolean;
  featuresJson: string;
  isActive: boolean;
  createdAt: Date;
}

export interface CreatePlanInput {
  code: string;
  name: string;
  price: number;
  billingCycle?: "monthly" | "yearly";
  maxCashiers?: number;
  allowWhiteLabel?: boolean;
  allowExportExcel?: boolean;
  featuresJson: string | string[];
  isActive?: boolean;
}

export interface UpdatePlanInput {
  name?: string;
  price?: number;
  billingCycle?: "monthly" | "yearly";
  maxCashiers?: number;
  allowWhiteLabel?: boolean;
  allowExportExcel?: boolean;
  featuresJson?: string | string[];
  isActive?: boolean;
}

export interface Subscription {
  id: string;
  tenantId: string;
  planId: string;
  status: "trial" | "active" | "expired" | "suspended" | string;
  startsAt: Date;
  expiresAt: Date;
  autoRenew: boolean;
  createdAt: Date;
  plan?: Plan;
  tenant?: Tenant;
  invoices?: SubscriptionInvoice[];
}

export interface SubscriptionInvoice {
  id: string;
  subscriptionId: string;
  amount: number;
  paymentGatewayTxId?: string | null;
  status: "unpaid" | "paid" | "failed" | string;
  paidAt?: Date | null;
  createdAt: Date;
}

export interface CheckoutSubscriptionInput {
  planId: string;
  billingCycle?: "monthly" | "yearly";
}

export interface PaymentWebhookPayload {
  orderId: string; // SubscriptionInvoice.id
  transactionStatus:
    | "settlement"
    | "capture"
    | "pending"
    | "expire"
    | "cancel"
    | "deny";
  fraudStatus?: string;
  grossAmount: string | number;
  signatureKey: string;
  paymentType?: string;
  transactionTime?: string;
}

export interface SaaSMetrics {
  totalMerchants: number;
  activeTrials: number;
  activePaidMerchants: number;
  expiredMerchants: number;
  suspendedMerchants: number;
  mrr: number;
  churnRate: number;
}

export interface MerchantSubscriptionInvoice {
  id: string;
  amount: number;
  paymentMethod: string;
  status: "paid" | "unpaid" | "failed" | string;
  paidAt: Date | string | null;
  createdAt: Date | string;
  planName: string;
  planCode: string;
  billingCycle: string;
  pdfUrl: string;
}

export interface SubscriptionUsageMetrics {
  activeCashiers: number;
  maxCashiers: number;
  cashierUsagePercent: number;
  isCashierLimitReached: boolean;
  totalProducts: number;
  totalTransactions: number;
}

export interface SubscriptionUrgencyInfo {
  urgencyLevel: "safe" | "expiring_soon" | "critical" | "locked";
  daysRemaining: number;
  autoLockAt: Date | string;
  isGracePeriod: boolean;
}

export interface ProductOption {
  name: string;
  price: number;
}

export interface CashMovement {
  id: string;
  type: "in" | "out";
  amount: number;
  reason: string;
  createdAt: string;
}

export interface Shift {
  id: string;
  userId: string;
  userName?: string;
  status: "open" | "closed";
  openingCash: number;
  openedAt: string;
  closedAt: string | null;
  countedCash: number | null;
  expectedCash: number | null;
  difference: number | null;
  closingNote: string | null;
  approvedByName?: string | null;
  approvedAt: string | null;
  movements: CashMovement[];
}

export interface ShiftReport extends Shift {
  summary: {
    transactionCount: number;
    totalSales: number;
    byMethod: Record<string, number>;
    cashIn: number;
    cashOut: number;
    taxAmount: number;
    serviceAmount: number;
  };
}
