import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { apiGet, apiPatch, apiPost } from "../clients";

// ------------------------------------------
// Shared Types
// ------------------------------------------

export type BookkeepingNumeric = number | string;

export type RecordPaymentMethod =
  | "cash"
  | "bank_transfer"
  | "paystack"
  | "card"
  | "other";

export type BalanceStatus = "unpaid" | "partially_paid" | "paid";

export type IncomeServiceCategory =
  | "photography"
  | "makeup"
  | "videography"
  | "rentals"
  | "other_income";

export type ExpenseServiceCategory =
  | "photography"
  | "makeup"
  | "videography"
  | "rentals"
  | "other";

export type DateRange = {
  from?: string;
  to?: string;
};

export interface BookkeepingOverviewRange {
  from: string;
  to: string;
  bookkeepingStartDate: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
  range?: BookkeepingOverviewRange;
}

// ------------------------------------------
// API Configuration
// ------------------------------------------

const BOOKKEEPING_BASE = "/api/admin/bookkeeping";

const createIdempotencyKey = () => crypto.randomUUID();

const apiPostWithIdempotency = async <T>(
  endpoint: string,
  body: unknown,
): Promise<T> => {
  const result = await apiClient<{
    success: boolean;
    message: string;
    data: T;
  }>(endpoint, {
    method: "POST",
    body: JSON.stringify(body),
    headers: {
      "Idempotency-Key": createIdempotencyKey(),
    },
  });

  if (result && typeof result === "object" && "success" in result) {
    if (!result.success) {
      throw new Error(result.message || "Something went wrong");
    }

    return result.data;
  }

  return result as T;
};

const queryString = (values: Record<string, string | number | undefined>) => {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) params.set(key, String(value));
  }

  const result = params.toString();
  return result ? `?${result}` : "";
};

// ------------------------------------------
// Overview
// ------------------------------------------

export interface MonthlyOverview {
  month: string;
  income: number;
  expenses: number;
  refunds: number;
  paystackFees: number;
  profit: number;
}

export interface IncomeByService {
  label: string;
  amount: string;
}

export interface ExpensesByCategory {
  label: string;
  amount: string;
}

export interface PaymentMethodBreakdown {
  paymentMethod: string;
  amount: string;
}

export interface RefundBreakdown {
  status: "pending" | "approved" | "rejected" | "paid";
  amount: string | null;
}

export interface OverviewCharts {
  monthly: MonthlyOverview[];
  incomeByService: IncomeByService[];
  expensesByCategory: ExpensesByCategory[];
  paymentMethods: PaymentMethodBreakdown[];
  refunds: RefundBreakdown[];
}

export interface OverviewData {
  range: BookkeepingOverviewRange;
  totalReceived: number;
  totalExpensesPaid: number;
  refundsPaid: number;
  paystackFees: number;
  netProfit: number;
  outstandingBookingBalances: number;
  paymentsAwaitingConfirmation: number;
  charts: OverviewCharts;
}

export const getBookkeepingOverview = (range: DateRange = {}) =>
  apiGet<OverviewData>(
    `${BOOKKEEPING_BASE}/overview${queryString(range)}`,
  );

export const useBookkeepingOverview = (range: DateRange = {}) =>
  useQuery({
    queryKey: [...bookkeepingKeys.overview(), range.from, range.to],
    queryFn: () => getBookkeepingOverview(range),
  });

// ------------------------------------------
// Income
// ------------------------------------------

export interface IncomeTransaction {
  transactionId: string;
  transactionDate: string;
  transactionType: string;
  direction: string;
  amount: string;
  paymentMethod: string | null;
  financialAccountId: string | null;
  sourceType: string;
  sourceId: string | null;
  bookingType: string | null;
  bookingId: string | null;
  description: string;
  fromAccountId: string | null;
  toAccountId: string | null;
}

export interface IncomeListData extends Paginated<IncomeTransaction> {}

export interface BookingIncomeRecord {
  bookingType: string;
  bookingId: string;
  customerName?:string;
  booking_type?:string;
  serviceCategory?:string;
  bookingReference: string;
  bookingTotal: number;
  contributionReceived: number;
  cashReceived: number;
  lastPaymentInRange: string | null;
  outstandingBalance: number;
}

export interface BookingIncomeListData
  extends Paginated<BookingIncomeRecord> {}

export interface ManualIncomePayment {
  id: string;
  amount: number;
  paidOn: string;
  paymentMethod: RecordPaymentMethod;
  financialAccountId: string;
  reference: string | null;
  createdAt: string;
}

export interface ManualIncomeRecord {
  id: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  serviceCategory: IncomeServiceCategory;
  description: string;
  totalAmount: number;
  incomeDate: string;
  notes: string | null;
  idempotencyKey: string | null;
  recordedBy: string;
  createdAt: string;
  updatedAt: string;
  amountReceived: number;
  outstandingBalance: number;
  status: BalanceStatus;
  payments: ManualIncomePayment[];
}

export interface CreateManualIncomePayload {
  customerName: string;
  customerEmail?: string | null;
  customerPhone?: string | null;
  serviceCategory: IncomeServiceCategory;
  description: string;
  totalAmount: number;
  amountReceived?: number;
  paymentMethod?: RecordPaymentMethod;
  financialAccountId?: string;
  paymentDate?: string;
  paymentReference?: string | null;
  incomeDate: string;
  notes?: string | null;
}

export interface UpdateManualIncomePayload {
  customerName?: string;
  customerEmail?: string | null;
  customerPhone?: string | null;
  serviceCategory?: IncomeServiceCategory;
  description?: string;
  totalAmount?: number;
  incomeDate?: string;
  notes?: string | null;
}

export interface AddManualIncomePaymentPayload {
  amount: number;
  paidOn: string;
  paymentMethod: RecordPaymentMethod;
  financialAccountId: string;
  reference?: string | null;
}

export const getBookkeepingIncome = (
  range: DateRange = {},
  limit?: number,
  offset?: number,
) =>
  apiGet<IncomeListData>(
    `${BOOKKEEPING_BASE}/income${queryString({
      ...range,
      limit,
      offset,
    })}`,
  );

export const getBookingIncome = (
  range: DateRange = {},
  limit?: number,
  offset?: number,
) =>
  apiGet<BookingIncomeListData>(
    `${BOOKKEEPING_BASE}/income/bookings${queryString({
      ...range,
      limit,
      offset,
    })}`,
  );

export const getManualIncome = (id: string) =>
  apiGet<ManualIncomeRecord>(
    `${BOOKKEEPING_BASE}/income/manual/${id}`,
  );

export const createManualIncome = (payload: CreateManualIncomePayload) =>
  apiPostWithIdempotency<ManualIncomeRecord>(
    `${BOOKKEEPING_BASE}/income/manual`,
    payload,
  );

export const updateManualIncome = (
  id: string,
  payload: UpdateManualIncomePayload,
) =>
  apiPatch<ManualIncomeRecord>(
    `${BOOKKEEPING_BASE}/income/manual/${id}`,
    payload,
  );

export const addManualIncomePayment = (
  id: string,
  payload: AddManualIncomePaymentPayload,
) =>
  apiPostWithIdempotency<ManualIncomeRecord>(
    `${BOOKKEEPING_BASE}/income/manual/${id}/payments`,
    payload,
  );

// ------------------------------------------
// Expenses
// ------------------------------------------

export interface ExpensePayment {
  id: string;
  amount: number;
  paidOn: string;
  paymentMethod: RecordPaymentMethod;
  financialAccountId: string;
  reference: string | null;
  proofUrl: string | null;
}

export interface ExpenseRecord {
  id: string;
  categoryId: string;
  categoryName: string;
  description: string;
  totalAmount: BookkeepingNumeric;
  amountPaid: BookkeepingNumeric;
  outstandingBalance: BookkeepingNumeric;
  status: BalanceStatus;
  expenseDate: string;
  dueDate: string | null;
  vendorId: string | null;
  vendorName: string | null;
  serviceCategory: ExpenseServiceCategory | null;
  notes: string | null;
  receiptUrl: string | null;
  recurringBillId: string | null;
  idempotencyKey: string | null;
  recordedBy: string;
  createdAt: string;
  updatedAt: string;
  payments?: ExpensePayment[];
}

export interface CreateExpensePayload {
  categoryId: string;
  description?: string;
  totalAmount: number;
  amountPaid?: number;
  expenseDate: string;
  vendorId?: string | null;
  serviceCategory?: ExpenseServiceCategory | null;
  notes?: string | null;
  receiptUrl?: string | null;
  paymentMethod?: RecordPaymentMethod;
  financialAccountId?: string;
  paymentDate?: string;
  paymentReference?: string | null;
}

export interface UpdateExpensePayload {
  categoryId?: string;
  description?: string;
  totalAmount?: number;
  expenseDate?: string;
  dueDate?: string | null;
  vendorId?: string | null;
  serviceCategory?: ExpenseServiceCategory | null;
  notes?: string | null;
  receiptUrl?: string | null;
}

export interface AddExpensePaymentPayload {
  amount: number;
  paidOn: string;
  paymentMethod: RecordPaymentMethod;
  financialAccountId: string;
  reference?: string | null;
  proofUrl?: string | null;
}

export const getBookkeepingExpenses = (
  range: DateRange = {},
  categoryId?: string,
  limit?: number,
  offset?: number,
) =>
  apiGet<Paginated<ExpenseRecord>>(
    `${BOOKKEEPING_BASE}/expenses${queryString({
      ...range,
      categoryId,
      limit,
      offset,
    })}`,
  );

export const getBookkeepingExpense = (id: string) =>
  apiGet<ExpenseRecord>(
    `${BOOKKEEPING_BASE}/expenses/${id}`,
  );

export const createExpense = (payload: CreateExpensePayload) =>
  apiPostWithIdempotency<ExpenseRecord>(
    `${BOOKKEEPING_BASE}/expenses`,
    payload,
  );

export const updateExpense = (
  id: string,
  payload: UpdateExpensePayload,
) =>
  apiPatch<ExpenseRecord>(
    `${BOOKKEEPING_BASE}/expenses/${id}`,
    payload,
  );

export const addExpensePayment = (
  id: string,
  payload: AddExpensePaymentPayload,
) =>
  apiPostWithIdempotency<ExpenseRecord>(
    `${BOOKKEEPING_BASE}/expenses/${id}/payments`,
    payload,
  );

// ------------------------------------------
// Expense Categories
// ------------------------------------------

export interface ExpenseCategory {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateExpenseCategoryPayload {
  name: string;
}

export interface UpdateExpenseCategoryPayload {
  name?: string;
  isActive?: boolean;
}

export const getExpenseCategories = () =>
  apiGet<ExpenseCategory[]>(
    `${BOOKKEEPING_BASE}/expense-categories`,
  );

export const createExpenseCategory = (
  payload: CreateExpenseCategoryPayload,
) =>
  apiPost<ExpenseCategory>(
    `${BOOKKEEPING_BASE}/expense-categories`,
    payload,
  );

export const updateExpenseCategory = (
  id: string,
  payload: UpdateExpenseCategoryPayload,
) =>
  apiPatch<ExpenseCategory>(
    `${BOOKKEEPING_BASE}/expense-categories/${id}`,
    payload,
  );

// ------------------------------------------
// Transactions
// ------------------------------------------

export type TransactionType =
  | "income"
  | "expense"
  | "refund"
  | "transfer"
  | "paystack_fee";

export interface TransactionRecord {
  transactionId: string;
  transactionDate: string;
  transactionType: TransactionType | string;
  direction: string;
  amount: string;
  paymentMethod: string | null;
  financialAccountId: string | null;
  sourceType: string;
  sourceId: string | null;
  bookingType: string | null;
  bookingId: string | null;
  description: string;
  fromAccountId: string | null;
  toAccountId: string | null;
}

export interface TransactionListData
  extends Paginated<TransactionRecord> {}

export const getBookkeepingTransactions = (
  range: DateRange = {},
  type?: string,
  limit?: number,
  offset?: number,
) =>
  apiGet<TransactionListData>(
    `${BOOKKEEPING_BASE}/transactions${queryString({
      ...range,
      type,
      limit,
      offset,
    })}`,
  );

// ------------------------------------------
// Vendors and Vendor Payments
// ------------------------------------------

export interface Vendor {
  id: string;
  name: string;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  isActive: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateVendorPayload {
  name: string;
  contactPerson?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
  isActive?: boolean;
}

export type UpdateVendorPayload = Partial<CreateVendorPayload>;

export interface VendorPaymentHistoryRow {
  sourceType: "expense";
  id: string;
  amount: string;
  paidOn: string;
  paymentMethod: RecordPaymentMethod;
  reference: string | null;
  description: string;
}

export const getBookkeepingVendors = () =>
  apiGet<Vendor[]>(`${BOOKKEEPING_BASE}/vendors`);

export const createVendor = (payload: CreateVendorPayload) =>
  apiPost<Vendor>(
    `${BOOKKEEPING_BASE}/vendors`,
    payload,
  );

export const updateVendor = (
  id: string,
  payload: UpdateVendorPayload,
) =>
  apiPatch<Vendor>(
    `${BOOKKEEPING_BASE}/vendors/${id}`,
    payload,
  );

export const getVendorPayments = (
  id: string,
  range: DateRange = {},
) =>
  apiGet<VendorPaymentHistoryRow[]>(
    `${BOOKKEEPING_BASE}/vendors/${id}/payments${queryString(range)}`,
  );

// ------------------------------------------
// Financial Accounts
// ------------------------------------------

export type AccountType = "bank" | "cash" | "paystack" | "other";

export interface FinancialAccount {
  id: string;
  name: string;
  accountType: AccountType;
  currency: string;
  systemKey: string | null;
  notes: string | null;
  isActive: boolean;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  ledgerBalance: string | null;
}

export interface CreateFinancialAccountPayload {
  name: string;
  accountType: AccountType;
  currency?: string;
  notes?: string | null;
  isActive?: boolean;
}

export type UpdateFinancialAccountPayload =
  Partial<CreateFinancialAccountPayload>;

export const getFinancialAccounts = () =>
  apiGet<FinancialAccount[]>(
    `${BOOKKEEPING_BASE}/accounts`,
  );

export const createFinancialAccount = (
  payload: CreateFinancialAccountPayload,
) =>
  apiPost<FinancialAccount>(
    `${BOOKKEEPING_BASE}/accounts`,
    payload,
  );

export const updateFinancialAccount = (
  id: string,
  payload: UpdateFinancialAccountPayload,
) =>
  apiPatch<FinancialAccount>(
    `${BOOKKEEPING_BASE}/accounts/${id}`,
    payload,
  );

// ------------------------------------------
// Account Transfers
// ------------------------------------------

export interface AccountTransfer {
  id: string;
  fromAccountId: string;
  toAccountId: string;
  amount: string;
  transferDate: string;
  reference: string | null;
  notes: string | null;
  idempotencyKey: string;
  recordedBy: string;
  createdAt: string;
}

export interface TransferPayload {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  transferDate: string;
  reference?: string | null;
  notes?: string | null;
}

export const createAccountTransfer = (
  payload: TransferPayload,
) =>
  apiPostWithIdempotency<AccountTransfer>(
    `${BOOKKEEPING_BASE}/transfers`,
    payload,
  );

// ------------------------------------------
// Budgets
// ------------------------------------------

export type BudgetPeriodType = "monthly" | "yearly" | "custom";

export interface BudgetPerformance {
  id: string;
  name: string;
  categoryId: string;
  amount: string;
  startDate: string;
  endDate: string;
  periodType: BudgetPeriodType;
  notes: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  categoryName: string;
  actualSpent: string;
  remaining: string;
  overBudget: string;
  spendingPercentage: string;
}

export interface CreateBudgetPayload {
  name: string;
  categoryId: string;
  amount: number;
  startDate: string;
  endDate: string;
  periodType: BudgetPeriodType;
  notes?: string | null;
}

export type UpdateBudgetPayload = Partial<CreateBudgetPayload>;

export const getBookkeepingBudgets = (range: DateRange = {}) =>
  apiGet<BudgetPerformance[]>(
    `${BOOKKEEPING_BASE}/budgets${queryString(range)}`,
  );

export const createBudget = (payload: CreateBudgetPayload) =>
  apiPost<BudgetPerformance>(
    `${BOOKKEEPING_BASE}/budgets`,
    payload,
  );

export const updateBudget = (
  id: string,
  payload: UpdateBudgetPayload,
) =>
  apiPatch<BudgetPerformance>(
    `${BOOKKEEPING_BASE}/budgets/${id}`,
    payload,
  );

// ------------------------------------------
// Recurring Bills
// ------------------------------------------

export type BillFrequency =
  | "weekly"
  | "monthly"
  | "quarterly"
  | "yearly";

export interface RecurringBill {
  id: string;
  name: string;
  categoryId: string;
  vendorId: string | null;
  amount: string;
  frequency: BillFrequency;
  nextDueDate: string;
  startDate: string;
  endDate: string | null;
  notes: string | null;
  isActive: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  categoryName: string;
  vendorName: string | null;
}

export interface CreateRecurringBillPayload {
  name: string;
  categoryId: string;
  vendorId?: string | null;
  amount: number;
  frequency: BillFrequency;
  nextDueDate: string;
  startDate: string;
  endDate?: string | null;
  notes?: string | null;
  isActive?: boolean;
}

export type UpdateRecurringBillPayload =
  Partial<CreateRecurringBillPayload>;

export const getRecurringBills = () =>
  apiGet<RecurringBill[]>(
    `${BOOKKEEPING_BASE}/recurring-bills`,
  );

export const createRecurringBill = (
  payload: CreateRecurringBillPayload,
) =>
  apiPost<RecurringBill>(
    `${BOOKKEEPING_BASE}/recurring-bills`,
    payload,
  );

export const updateRecurringBill = (
  id: string,
  payload: UpdateRecurringBillPayload,
) =>
  apiPatch<RecurringBill>(
    `${BOOKKEEPING_BASE}/recurring-bills/${id}`,
    payload,
  );

export const generateRecurringBillExpense = (id: string) =>
  apiPost<ExpenseRecord>(
    `${BOOKKEEPING_BASE}/recurring-bills/${id}/generate`,
  );

// ------------------------------------------
// Refunds and Refund Payments
// ------------------------------------------

export type RefundStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "paid";

export interface RefundRecord {
  id: string;
  bookingType: "studio" | "shared_service";
  bookingId: string;
  sourcePaymentId: string | null;
  amount: string;
  policyPercentage: string | null;
  calculatedAmount: string | null;
  exceedsReceived: boolean;
  reason: string;
  decisionNote: string | null;
  refundDate: string | null;
  status: RefundStatus;
  paymentMethod: RecordPaymentMethod | null;
  financialAccountId: string | null;
  proofUrl: string | null;
  idempotencyKey: string;
  recordedBy: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRefundPayload {
  bookingType: "studio" | "shared_service";
  bookingId: string;
  sourcePaymentId?: string | null;
  amount?: number;
  reason: string;
}

export interface RefundDecisionPayload {
  reason?: string;
}

export interface RefundPaymentPayload {
  amount: number;
  refundDate: string;
  paymentMethod: RecordPaymentMethod;
  financialAccountId: string;
  proofUrl?: string | null;
}

export const getBookkeepingRefunds = (
  range: DateRange = {},
  status?: RefundStatus,
) =>
  apiGet<RefundRecord[]>(
    `${BOOKKEEPING_BASE}/refunds${queryString({
      ...range,
      status,
    })}`,
  );

export const createRefund = (payload: CreateRefundPayload) =>
  apiPostWithIdempotency<RefundRecord>(
    `${BOOKKEEPING_BASE}/refunds`,
    payload,
  );

export const approveRefund = (
  id: string,
  payload?: RefundDecisionPayload,
) =>
  apiPost<RefundRecord>(
    `${BOOKKEEPING_BASE}/refunds/${id}/approve`,
    payload ?? {},
  );

export const rejectRefund = (
  id: string,
  payload?: RefundDecisionPayload,
) =>
  apiPost<RefundRecord>(
    `${BOOKKEEPING_BASE}/refunds/${id}/reject`,
    payload ?? {},
  );

export const payRefund = (
  id: string,
  payload: RefundPaymentPayload,
) =>
  apiPostWithIdempotency<RefundRecord>(
    `${BOOKKEEPING_BASE}/refunds/${id}/payments`,
    payload,
  );

// ------------------------------------------
// Reports
// ------------------------------------------

export type BookkeepingReportName =
  | "profit-and-loss"
  | "income"
  | "expenses"
  | "monthly"
  | "yearly"
  | "income-by-service"
  | "expenses-by-category"
  | "payment-methods"
  | "refunds"
  | "outstanding-bookings"
  | "budget-performance"
  | "service-profitability";

export interface ReportRange {
  from: string;
  to: string;
  bookkeepingStartDate: string;
}

export interface ProfitAndLossReport {
  range: ReportRange;
  income: number;
  expenses: number;
  refunds: number;
  paystackFees: number;
  netProfit: number;
}

export interface MonthlyReportItem extends MonthlyOverview {}

export interface YearlyReportItem {
  year: number;
  income: number;
  expenses: number;
  refunds: number;
  paystackFees: number;
  profit: number;
}

export interface IncomeByServiceReportItem {
  label: string;
  amount: string;
}

export interface ExpensesByCategoryReportItem {
  label: string;
  amount: string;
}

export interface PaymentMethodsReportItem {
  paymentMethod: string;
  amount: string;
  count: number;
}

export interface OutstandingBookingReportItem {
  bookingType: string;
  bookingId: string;
  bookingReference: string;
  total: number;
  received: number;
  outstanding: number;
}

export interface ServiceProfitabilityReportItem {
  serviceCategory: string;
  income: string;
  directExpenses: string;
  contribution: string;
}

export type BookkeepingReport =
  | ProfitAndLossReport
  | { range: ReportRange; items: MonthlyReportItem[] }
  | { range: ReportRange; items: YearlyReportItem[] }
  | { range: ReportRange; items: IncomeByServiceReportItem[] }
  | { range: ReportRange; items: ExpensesByCategoryReportItem[] }
  | { range: ReportRange; items: PaymentMethodsReportItem[] }
  | { range: ReportRange; items: RefundRecord[] }
  | { range: ReportRange; items: OutstandingBookingReportItem[] }
  | { range: ReportRange; items: BudgetPerformance[] }
  | { range: ReportRange; items: ServiceProfitabilityReportItem[] };

export const getBookkeepingReport = (
  name: BookkeepingReportName,
  range: DateRange = {},
) =>
  apiGet<BookkeepingReport>(
    `${BOOKKEEPING_BASE}/reports/${name}${queryString(range)}`,
  );

// ------------------------------------------
// Activity History
// ------------------------------------------

export interface ActivityRecord {
  id: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string | null;
  details: Record<string, unknown>;
  createdAt: string;
  actorName: string;
  actorEmail: string;
}

export interface ActivityListData
  extends Paginated<ActivityRecord> {}

export const getBookkeepingActivity = (
  range: DateRange = {},
  limit?: number,
  offset?: number,
) =>
  apiGet<ActivityListData>(
    `${BOOKKEEPING_BASE}/activity${queryString({
      ...range,
      limit,
      offset,
    })}`,
  );

// ------------------------------------------
// Query Keys
// ------------------------------------------

export const bookkeepingKeys = {
  all: ["bookkeeping"] as const,
  overview: () => [...bookkeepingKeys.all, "overview"] as const,
  income: () => [...bookkeepingKeys.all, "income"] as const,
  bookingIncome: () =>
    [...bookkeepingKeys.all, "booking-income"] as const,
  manualIncome: (id: string) =>
    [...bookkeepingKeys.all, "manual-income", id] as const,
  expenses: () => [...bookkeepingKeys.all, "expenses"] as const,
  expense: (id: string) =>
    [...bookkeepingKeys.all, "expense", id] as const,
  expenseCategories: () =>
    [...bookkeepingKeys.all, "expense-categories"] as const,
  transactions: () =>
    [...bookkeepingKeys.all, "transactions"] as const,
  vendors: () => [...bookkeepingKeys.all, "vendors"] as const,
  vendorPayments: (id: string) =>
    [...bookkeepingKeys.all, "vendor-payments", id] as const,
  accounts: () => [...bookkeepingKeys.all, "accounts"] as const,
  budgets: () => [...bookkeepingKeys.all, "budgets"] as const,
  recurringBills: () =>
    [...bookkeepingKeys.all, "recurring-bills"] as const,
  refunds: () => [...bookkeepingKeys.all, "refunds"] as const,
  report: (name: BookkeepingReportName) =>
    [...bookkeepingKeys.all, "report", name] as const,
  activity: () => [...bookkeepingKeys.all, "activity"] as const,
};

// ------------------------------------------
// Query Hooks
// ------------------------------------------

export const useBookkeepingIncome = (
  range: DateRange = {},
  limit?: number,
  offset?: number,
) =>
  useQuery({
    queryKey: [...bookkeepingKeys.income(), range, limit, offset],
    queryFn: () => getBookkeepingIncome(range, limit, offset),
  });

export const useBookingIncome = (
  range: DateRange = {},
  limit?: number,
  offset?: number,
) =>
  useQuery({
    queryKey: [...bookkeepingKeys.bookingIncome(), range, limit, offset],
    queryFn: () => getBookingIncome(range, limit, offset),
  });

export const useManualIncome = (id: string) =>
  useQuery({
    queryKey: bookkeepingKeys.manualIncome(id),
    queryFn: () => getManualIncome(id),
    enabled: !!id,
  });

export const useBookkeepingExpenses = (
  range: DateRange = {},
  categoryId?: string,
  limit?: number,
  offset?: number,
) =>
  useQuery({
    queryKey: [...bookkeepingKeys.expenses(), range, categoryId, limit, offset],
    queryFn: () =>
      getBookkeepingExpenses(range, categoryId, limit, offset),
  });

export const useBookkeepingExpense = (id: string) =>
  useQuery({
    queryKey: bookkeepingKeys.expense(id),
    queryFn: () => getBookkeepingExpense(id),
    enabled: !!id,
  });

export const useExpenseCategories = () =>
  useQuery({
    queryKey: bookkeepingKeys.expenseCategories(),
    queryFn: getExpenseCategories,
  });

export const useBookkeepingTransactions = (
  range: DateRange = {},
  type?: string,
  limit?: number,
  offset?: number,
) =>
  useQuery({
    queryKey: [...bookkeepingKeys.transactions(), range, type, limit, offset],
    queryFn: () =>
      getBookkeepingTransactions(range, type, limit, offset),
  });

export const useBookkeepingVendors = () =>
  useQuery({
    queryKey: bookkeepingKeys.vendors(),
    queryFn: getBookkeepingVendors,
  });

export const useVendorPayments = (
  id: string,
  range: DateRange = {},
) =>
  useQuery({
    queryKey: [...bookkeepingKeys.vendorPayments(id), range],
    queryFn: () => getVendorPayments(id, range),
    enabled: !!id,
  });

export const useFinancialAccounts = () =>
  useQuery({
    queryKey: bookkeepingKeys.accounts(),
    queryFn: getFinancialAccounts,
  });

export const useBookkeepingBudgets = (range: DateRange = {}) =>
  useQuery({
    queryKey: [...bookkeepingKeys.budgets(), range],
    queryFn: () => getBookkeepingBudgets(range),
  });

export const useRecurringBills = () =>
  useQuery({
    queryKey: bookkeepingKeys.recurringBills(),
    queryFn: getRecurringBills,
  });

export const useBookkeepingRefunds = (
  range: DateRange = {},
  status?: RefundStatus,
) =>
  useQuery({
    queryKey: [...bookkeepingKeys.refunds(), range, status],
    queryFn: () => getBookkeepingRefunds(range, status),
  });

export const useBookkeepingReport = (
  name: BookkeepingReportName,
  range: DateRange = {},
) =>
  useQuery({
    queryKey: [...bookkeepingKeys.report(name), range],
    queryFn: () => getBookkeepingReport(name, range),
  });

export const useBookkeepingActivity = (
  range: DateRange = {},
  limit?: number,
  offset?: number,
) =>
  useQuery({
    queryKey: [...bookkeepingKeys.activity(), range, limit, offset],
    queryFn: () => getBookkeepingActivity(range, limit, offset),
  });

// ------------------------------------------
// Mutation Hooks
// ------------------------------------------

const invalidateBookkeeping = (
  queryClient: ReturnType<typeof useQueryClient>,
) => queryClient.invalidateQueries({ queryKey: bookkeepingKeys.all });

export const useCreateManualIncome = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createManualIncome,
    onSuccess: () => invalidateBookkeeping(queryClient),
  });
};

export const useUpdateManualIncome = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateManualIncomePayload;
    }) => updateManualIncome(id, payload),
    onSuccess: () => invalidateBookkeeping(queryClient),
  });
};

export const useAddManualIncomePayment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: AddManualIncomePaymentPayload;
    }) => addManualIncomePayment(id, payload),
    onSuccess: () => invalidateBookkeeping(queryClient),
  });
};

export const useCreateExpense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createExpense,
    onSuccess: () => invalidateBookkeeping(queryClient),
  });
};

export const useUpdateExpense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateExpensePayload;
    }) => updateExpense(id, payload),
    onSuccess: () => invalidateBookkeeping(queryClient),
  });
};

export const useAddExpensePayment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: AddExpensePaymentPayload;
    }) => addExpensePayment(id, payload),
    onSuccess: () => invalidateBookkeeping(queryClient),
  });
};

export const useCreateExpenseCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createExpenseCategory,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: bookkeepingKeys.expenseCategories(),
      }),
  });
};

export const useUpdateExpenseCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateExpenseCategoryPayload;
    }) => updateExpenseCategory(id, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: bookkeepingKeys.expenseCategories(),
      }),
  });
};

export const useCreateVendor = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createVendor,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: bookkeepingKeys.vendors(),
      }),
  });
};

export const useUpdateVendor = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateVendorPayload;
    }) => updateVendor(id, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: bookkeepingKeys.vendors(),
      }),
  });
};

export const useCreateFinancialAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createFinancialAccount,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: bookkeepingKeys.accounts(),
      }),
  });
};

export const useUpdateFinancialAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateFinancialAccountPayload;
    }) => updateFinancialAccount(id, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: bookkeepingKeys.accounts(),
      }),
  });
};

export const useCreateAccountTransfer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createAccountTransfer,
    onSuccess: () => invalidateBookkeeping(queryClient),
  });
};

export const useCreateBudget = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createBudget,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: bookkeepingKeys.budgets(),
      }),
  });
};

export const useUpdateBudget = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateBudgetPayload;
    }) => updateBudget(id, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: bookkeepingKeys.budgets(),
      }),
  });
};

export const useCreateRecurringBill = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createRecurringBill,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: bookkeepingKeys.recurringBills(),
      }),
  });
};

export const useUpdateRecurringBill = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateRecurringBillPayload;
    }) => updateRecurringBill(id, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: bookkeepingKeys.recurringBills(),
      }),
  });
};

export const useGenerateRecurringBillExpense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: generateRecurringBillExpense,
    onSuccess: () => invalidateBookkeeping(queryClient),
  });
};

export const useCreateRefund = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createRefund,
    onSuccess: () => invalidateBookkeeping(queryClient),
  });
};

export const useApproveRefund = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload?: RefundDecisionPayload;
    }) => approveRefund(id, payload),
    onSuccess: () => invalidateBookkeeping(queryClient),
  });
};

export const useRejectRefund = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload?: RefundDecisionPayload;
    }) => rejectRefund(id, payload),
    onSuccess: () => invalidateBookkeeping(queryClient),
  });
};

export const usePayRefund = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: RefundPaymentPayload;
    }) => payRefund(id, payload),
    onSuccess: () => invalidateBookkeeping(queryClient),
  });
};