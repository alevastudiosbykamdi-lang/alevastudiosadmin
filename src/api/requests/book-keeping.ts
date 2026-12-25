
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { apiGet, apiPatch, apiPost } from "../clients";

// ------------------------------------------
// Shared Types
// ------------------------------------------

export type MoneyValue = number | string;

export interface Paginated<T> {
  items: T[];
  total?: number;
  limit?: number;
  offset?: number;
}

export type RecordPaymentMethod = "cash" | "bank_transfer" | "paystack";
export type BalanceStatus = "unpaid" | "partially_paid" | "paid";

export type IncomeServiceCategory =
  | "photography"
  | "makeup"
  | "videography"
  | "rentals"
  | "other";

export interface DateRange {
  from: string;
  to: string;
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

// ------------------------------------------
// Overview
// ------------------------------------------

export interface OverviewData {
  totalIncome: MoneyValue;
  totalExpenses: MoneyValue;
  totalRefunds: MoneyValue;
  paystackFees: MoneyValue;
  netProfit: MoneyValue;
  outstandingBookings: MoneyValue;
  [key: string]: unknown;
}

export const getBookkeepingOverview = () =>
  apiGet<OverviewData>(`${BOOKKEEPING_BASE}/overview`);

export const useBookkeepingOverview = () =>
  useQuery({
    queryKey: ["bookkeeping", "overview"],
    queryFn: getBookkeepingOverview,
  });

// ------------------------------------------
// Income
// ------------------------------------------

export interface IncomeTransaction {
  id: string;
  amount: MoneyValue;
  paymentMethod: string;
  paymentDate: string;
  description?: string | null;
  customerName?: string | null;
  serviceCategory?: string | null;
  source?: string | null;
  reference?: string | null;
  financialAccountId?: string | null;
  financialAccountName?: string | null;
  [key: string]: unknown;
}

export interface IncomeListData extends Paginated<IncomeTransaction> {}

export interface BookingIncomeRecord {
  id: string;
  bookingId: string;
  bookingReference?: string | null;
  customerName?: string | null;
  serviceCategory?: string | null;
  bookingTotal: MoneyValue;
  contributionReceived: MoneyValue;
  cashReceived: MoneyValue;
  outstandingBalance: MoneyValue;
  [key: string]: unknown;
}

export interface BookingIncomeListData {
  items: BookingIncomeRecord[];
  limit?: number;
  offset?: number;
}

export interface ManualIncomePayment {
  id: string;
  amount: MoneyValue;
  paymentMethod: string;
  paymentDate: string;
  financialAccountId?: string | null;
  [key: string]: unknown;
}

export interface ManualIncomeRecord {
  id: string;
  customerName: string;
  serviceCategory: string;
  description: string;
  totalAmount: MoneyValue;
  amountReceived: MoneyValue;
  outstandingBalance: MoneyValue;
  status: BalanceStatus;
  incomeDate: string;
  payments?: ManualIncomePayment[];
  [key: string]: unknown;
}

export interface CreateManualIncomePayload {
  customerName: string;
  serviceCategory: string;
  description: string;
  totalAmount: MoneyValue;
  amountReceived?: MoneyValue;
  incomeDate: string;
  paymentMethod?: RecordPaymentMethod;
  financialAccountId?: string;
  paymentDate?: string;
}

export interface AddManualIncomePaymentPayload {
  amount: MoneyValue;
  paidOn: string;
  paymentMethod: RecordPaymentMethod;
  financialAccountId: string;
}

export const getBookkeepingIncome = () =>
  apiGet<IncomeListData>(`${BOOKKEEPING_BASE}/income`);

export const getBookingIncome = () =>
  apiGet<BookingIncomeListData>(`${BOOKKEEPING_BASE}/income/bookings`);

export const getManualIncome = (id: string) =>
  apiGet<ManualIncomeRecord>(`${BOOKKEEPING_BASE}/income/manual/${id}`);

export const createManualIncome = (payload: CreateManualIncomePayload) =>
  apiPostWithIdempotency<ManualIncomeRecord>(
    `${BOOKKEEPING_BASE}/income/manual`,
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

export interface ExpenseRecord {
  id: string;
  categoryId: string;
  categoryName?: string;
  description: string;
  totalAmount: MoneyValue;
  amountPaid: MoneyValue;
  outstandingBalance: MoneyValue;
  status: BalanceStatus;
  expenseDate: string;
  dueDate?: string | null;
  vendorId?: string | null;
  vendorName?: string | null;
  receiptUrl?: string | null;
  serviceCategory?: string | null;
  payments?: ExpensePayment[];
  [key: string]: unknown;
}

export interface ExpensePayment {
  id: string;
  amount: MoneyValue;
  paidOn: string;
  paymentMethod: string;
  financialAccountId: string;
  [key: string]: unknown;
}

export interface CreateExpensePayload {
  categoryId: string;
  description: string;
  totalAmount: MoneyValue;
  amountPaid?: MoneyValue;
  expenseDate: string;
  dueDate?: string;
  vendorId?: string;
  receiptUrl?: string;
  serviceCategory?: string;
  paymentMethod?: RecordPaymentMethod;
  financialAccountId?: string;
  paymentDate?: string;
}

export interface AddExpensePaymentPayload {
  amount: MoneyValue;
  paidOn: string;
  paymentMethod: RecordPaymentMethod;
  financialAccountId: string;
}

export const getBookkeepingExpenses = () =>
  apiGet<Paginated<ExpenseRecord>>(`${BOOKKEEPING_BASE}/expenses`);

export const getBookkeepingExpense = (id: string) =>
  apiGet<ExpenseRecord>(`${BOOKKEEPING_BASE}/expenses/${id}`);

export const createExpense = (payload: CreateExpensePayload) =>
  apiPostWithIdempotency<ExpenseRecord>(
    `${BOOKKEEPING_BASE}/expenses`,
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
  description?: string | null;
  isActive?: boolean;
  [key: string]: unknown;
}

export interface CreateExpenseCategoryPayload {
  name: string;
  description?: string;
}

export const getExpenseCategories = () =>
  apiGet<ExpenseCategory[]>(`${BOOKKEEPING_BASE}/expense-categories`);

export const createExpenseCategory = (
  payload: CreateExpenseCategoryPayload,
) =>
  apiPost<ExpenseCategory>(
    `${BOOKKEEPING_BASE}/expense-categories`,
    payload,
  );

export const updateExpenseCategory = (
  id: string,
  payload: Partial<CreateExpenseCategoryPayload>,
) =>
  apiPatch<ExpenseCategory>(
    `${BOOKKEEPING_BASE}/expense-categories/${id}`,
    payload,
  );

// ------------------------------------------
// Transactions
// ------------------------------------------

export interface TransactionRecord {
  id: string;
  type: string;
  amount: MoneyValue;
  description?: string | null;
  paymentMethod?: string | null;
  transactionDate: string;
  reference?: string | null;
  [key: string]: unknown;
}

export const getBookkeepingTransactions = () =>
  apiGet<Paginated<TransactionRecord>>(
    `${BOOKKEEPING_BASE}/transactions`,
  );

// ------------------------------------------
// Vendors
// ------------------------------------------

export interface Vendor {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  notes?: string | null;
  [key: string]: unknown;
}

export interface CreateVendorPayload {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
}

export interface VendorPaymentHistoryRow {
  id: string;
  amount: MoneyValue;
  paymentDate: string;
  description?: string | null;
  [key: string]: unknown;
}

export const getBookkeepingVendors = () =>
  apiGet<Vendor[]>(`${BOOKKEEPING_BASE}/vendors`);

export const createVendor = (payload: CreateVendorPayload) =>
  apiPost<Vendor>(`${BOOKKEEPING_BASE}/vendors`, payload);

export const updateVendor = (
  id: string,
  payload: Partial<CreateVendorPayload>,
) =>
  apiPatch<Vendor>(`${BOOKKEEPING_BASE}/vendors/${id}`, payload);

export const getVendorPayments = (id: string) =>
  apiGet<VendorPaymentHistoryRow[]>(
    `${BOOKKEEPING_BASE}/vendors/${id}/payments`,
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
  openingBalance: MoneyValue;
  ledgerBalance: MoneyValue;
  isActive: boolean;
  [key: string]: unknown;
}

export interface CreateFinancialAccountPayload {
  name: string;
  accountType: AccountType;
  currency: string;
  openingBalance?: MoneyValue;
}

export interface TransferPayload {
  fromAccountId: string;
  toAccountId: string;
  amount: MoneyValue;
  transferDate: string;
  description?: string;
}

export interface AccountTransfer {
  id: string;
  fromAccountId: string;
  toAccountId: string;
  amount: MoneyValue;
  transferDate: string;
  [key: string]: unknown;
}

export const getFinancialAccounts = () =>
  apiGet<FinancialAccount[]>(`${BOOKKEEPING_BASE}/accounts`);

export const createFinancialAccount = (
  payload: CreateFinancialAccountPayload,
) =>
  apiPost<FinancialAccount>(
    `${BOOKKEEPING_BASE}/accounts`,
    payload,
  );

export const updateFinancialAccount = (
  id: string,
  payload: Partial<CreateFinancialAccountPayload>,
) =>
  apiPatch<FinancialAccount>(
    `${BOOKKEEPING_BASE}/accounts/${id}`,
    payload,
  );

export const createAccountTransfer = (payload: TransferPayload) =>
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
  categoryName?: string;
  periodType: BudgetPeriodType;
  startDate: string;
  endDate: string;
  budgetAmount: MoneyValue;
  actualSpent: MoneyValue;
  remaining: MoneyValue;
  overBudget: boolean;
  spendingPercentage: number;
  [key: string]: unknown;
}

export interface CreateBudgetPayload {
  name: string;
  categoryId: string;
  periodType: BudgetPeriodType;
  startDate: string;
  endDate: string;
  budgetAmount: MoneyValue;
}

export const getBookkeepingBudgets = () =>
  apiGet<BudgetPerformance[]>(`${BOOKKEEPING_BASE}/budgets`);

export const createBudget = (payload: CreateBudgetPayload) =>
  apiPost<BudgetPerformance>(
    `${BOOKKEEPING_BASE}/budgets`,
    payload,
  );

export const updateBudget = (
  id: string,
  payload: Partial<CreateBudgetPayload>,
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
  description: string;
  amount: MoneyValue;
  frequency: BillFrequency;
  nextDueDate: string;
  isActive: boolean;
  vendorId?: string | null;
  [key: string]: unknown;
}

export interface CreateRecurringBillPayload {
  name: string;
  categoryId: string;
  description: string;
  amount: MoneyValue;
  frequency: BillFrequency;
  nextDueDate: string;
  vendorId?: string;
  isActive?: boolean;
}

export const getRecurringBills = () =>
  apiGet<RecurringBill[]>(`${BOOKKEEPING_BASE}/recurring-bills`);

export const createRecurringBill = (
  payload: CreateRecurringBillPayload,
) =>
  apiPost<RecurringBill>(
    `${BOOKKEEPING_BASE}/recurring-bills`,
    payload,
  );

export const updateRecurringBill = (
  id: string,
  payload: Partial<CreateRecurringBillPayload>,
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
// Refunds
// ------------------------------------------

export type RefundStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "partially_paid"
  | "paid";

export interface RefundRecord {
  id: string;
  bookingId: string;
  bookingReference?: string | null;
  customerName?: string | null;
  requestedAmount: MoneyValue;
  approvedAmount?: MoneyValue | null;
  paidAmount: MoneyValue;
  outstandingAmount?: MoneyValue;
  status: RefundStatus | string;
  reason?: string | null;
  createdAt: string;
  [key: string]: unknown;
}

export interface CreateRefundPayload {
  bookingId: string;
  amount: MoneyValue;
  reason?: string;
}

export interface RefundDecisionPayload {
  amount?: MoneyValue;
  reason?: string;
}

export interface RefundPaymentPayload {
  amount: MoneyValue;
  paidOn: string;
  paymentMethod: RecordPaymentMethod;
  financialAccountId: string;
  proofUrl?: string;
}

export const getBookkeepingRefunds = () =>
  apiGet<Paginated<RefundRecord>>(`${BOOKKEEPING_BASE}/refunds`);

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
    payload,
  );

export const rejectRefund = (
  id: string,
  payload?: RefundDecisionPayload,
) =>
  apiPost<RefundRecord>(
    `${BOOKKEEPING_BASE}/refunds/${id}/reject`,
    payload,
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

export interface BookkeepingReport {
  [key: string]: unknown;
}

export const getBookkeepingReport = (name: BookkeepingReportName) =>
  apiGet<BookkeepingReport>(
    `${BOOKKEEPING_BASE}/reports/${name}`,
  );

// ------------------------------------------
// Activity History
// ------------------------------------------

export interface ActivityRecord {
  id: string;
  action: string;
  description?: string | null;
  adminName?: string | null;
  createdAt: string;
  [key: string]: unknown;
}

export const getBookkeepingActivity = () =>
  apiGet<Paginated<ActivityRecord>>(`${BOOKKEEPING_BASE}/activity`);

// ------------------------------------------
// Query Keys
// ------------------------------------------

export const bookkeepingKeys = {
  all: ["bookkeeping"] as const,
  overview: () => [...bookkeepingKeys.all, "overview"] as const,
  income: () => [...bookkeepingKeys.all, "income"] as const,
  bookingIncome: () => [...bookkeepingKeys.all, "booking-income"] as const,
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

export const useBookkeepingIncome = () =>
  useQuery({
    queryKey: bookkeepingKeys.income(),
    queryFn: getBookkeepingIncome,
  });

export const useBookingIncome = () =>
  useQuery({
    queryKey: bookkeepingKeys.bookingIncome(),
    queryFn: getBookingIncome,
  });

export const useManualIncome = (id: string) =>
  useQuery({
    queryKey: bookkeepingKeys.manualIncome(id),
    queryFn: () => getManualIncome(id),
    enabled: !!id,
  });

export const useBookkeepingExpenses = () =>
  useQuery({
    queryKey: bookkeepingKeys.expenses(),
    queryFn: getBookkeepingExpenses,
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

export const useBookkeepingTransactions = () =>
  useQuery({
    queryKey: bookkeepingKeys.transactions(),
    queryFn: getBookkeepingTransactions,
  });

export const useBookkeepingVendors = () =>
  useQuery({
    queryKey: bookkeepingKeys.vendors(),
    queryFn: getBookkeepingVendors,
  });

export const useVendorPayments = (id: string) =>
  useQuery({
    queryKey: bookkeepingKeys.vendorPayments(id),
    queryFn: () => getVendorPayments(id),
    enabled: !!id,
  });

export const useFinancialAccounts = () =>
  useQuery({
    queryKey: bookkeepingKeys.accounts(),
    queryFn: getFinancialAccounts,
  });

export const useBookkeepingBudgets = () =>
  useQuery({
    queryKey: bookkeepingKeys.budgets(),
    queryFn: getBookkeepingBudgets,
  });

export const useRecurringBills = () =>
  useQuery({
    queryKey: bookkeepingKeys.recurringBills(),
    queryFn: getRecurringBills,
  });

export const useBookkeepingRefunds = () =>
  useQuery({
    queryKey: bookkeepingKeys.refunds(),
    queryFn: getBookkeepingRefunds,
  });

export const useBookkeepingReport = (name: BookkeepingReportName) =>
  useQuery({
    queryKey: bookkeepingKeys.report(name),
    queryFn: () => getBookkeepingReport(name),
  });

export const useBookkeepingActivity = () =>
  useQuery({
    queryKey: bookkeepingKeys.activity(),
    queryFn: getBookkeepingActivity,
  });

// ------------------------------------------
// Mutation Hooks
// ------------------------------------------

export const useCreateManualIncome = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createManualIncome,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookkeepingKeys.all });
    },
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookkeepingKeys.all });
    },
  });
};

export const useCreateExpense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createExpense,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookkeepingKeys.all });
    },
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookkeepingKeys.all });
    },
  });
};

export const useCreateExpenseCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createExpenseCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: bookkeepingKeys.expenseCategories(),
      });
    },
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
      payload: Partial<CreateExpenseCategoryPayload>;
    }) => updateExpenseCategory(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: bookkeepingKeys.expenseCategories(),
      });
    },
  });
};

export const useCreateVendor = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createVendor,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: bookkeepingKeys.vendors(),
      });
    },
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
      payload: Partial<CreateVendorPayload>;
    }) => updateVendor(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: bookkeepingKeys.vendors(),
      });
    },
  });
};

export const useCreateFinancialAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createFinancialAccount,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookkeepingKeys.accounts() });
    },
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
      payload: Partial<CreateFinancialAccountPayload>;
    }) => updateFinancialAccount(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookkeepingKeys.accounts() });
    },
  });
};

export const useCreateAccountTransfer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createAccountTransfer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookkeepingKeys.all });
    },
  });
};

export const useCreateBudget = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createBudget,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookkeepingKeys.budgets() });
    },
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
      payload: Partial<CreateBudgetPayload>;
    }) => updateBudget(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookkeepingKeys.budgets() });
    },
  });
};

export const useCreateRecurringBill = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createRecurringBill,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: bookkeepingKeys.recurringBills(),
      });
    },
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
      payload: Partial<CreateRecurringBillPayload>;
    }) => updateRecurringBill(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: bookkeepingKeys.recurringBills(),
      });
    },
  });
};

export const useGenerateRecurringBillExpense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: generateRecurringBillExpense,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookkeepingKeys.all });
    },
  });
};

export const useCreateRefund = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createRefund,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookkeepingKeys.all });
    },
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookkeepingKeys.all });
    },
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookkeepingKeys.all });
    },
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookkeepingKeys.all });
    },
  });
};
