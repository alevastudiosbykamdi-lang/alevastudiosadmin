import { useState, type FormEvent } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  Plus,
  Receipt,
  RefreshCw,
  Upload,
  X,
} from "lucide-react";

import {
  type AddExpensePaymentPayload,
  type CreateExpensePayload,
  type CreateExpenseCategoryPayload,
  type CreateRecurringBillPayload,
  type ExpenseRecord,
  type ExpenseServiceCategory,
  type RecordPaymentMethod,
  type UpdateExpensePayload,
  type RecurringBill,
  type DateRange,
  useBookkeepingExpenses,
  useBookkeepingExpense,
  useUpdateExpense,
  useUpdateExpenseCategory,
  useExpenseCategories,
  useBookkeepingVendors,
  useFinancialAccounts,
  useCreateExpense,
  useCreateExpenseCategory,
  useAddExpensePayment,
  useRecurringBills,
  useCreateRecurringBill,
  useUpdateRecurringBill,
  useGenerateRecurringBillExpense,
} from "@/api/requests/book-keeping";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { DataTable } from "@/components/shared/table/DataTable";
import { AppDrawer } from "@/components/shared/drawer/DataDrawer";
import { SearchInput } from "@/components/shared/inputs/SearchInput";
import EmptyState from "@/components/shared/EmptyState";
import ErrorState from "@/components/shared/ErrorState";
import EmptySearch from "@/components/shared/EmptySearch";

import { useClientPagination } from "@/hooks/useClientPagination";

import SummaryGrid from "@/components/shared/book-keeping/SummaryGrid";
import SectionCard from "@/components/shared/book-keeping/SectionCard";
import FinancialChart from "@/components/shared/book-keeping/Charts";
import DateRangeFilter from "@/components/shared/book-keeping/DateRangeFilter";
import { SkeletonTable } from "@/components/shared/skeleton";
import { formatDate, getDefaultDateRange } from "@/utils/book-keeping/dates";
import {
  formatLabel,
  formatMoney,
  toChartNumber,
} from "@/utils/book-keeping/formatters";
import { uploadToCloudinary } from "@/lib/uploadToCloudinary";

const COLORS = {
  dark: "#29251f",
  brown: "#9b654b",
  beige: "#d8ad91",
};

type ExpenseTab =
  | "all"
  | "outstanding"
  | "paid"
  | "recurring"
  | "visualize";

type CategoryFormTarget = "expense" | "bill";

const PAYMENT_METHODS: RecordPaymentMethod[] = [
  "bank_transfer",
  "cash",
  "paystack",
  "card",
  "other",
];

const FormError = ({ error }: { error: Error | null }) =>
  error ? (
    <p role="alert" className="text-sm text-red-600">
      {error.message || "Something went wrong. Please try again."}
    </p>
  ) : null;

const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
  }).format(new Date());

const getItems = <T,>(data: { items: T[] } | undefined): T[] =>
  data?.items ?? [];

const isPdfReceipt = (url: string) =>
  url.split(/[?#]/)[0]?.toLowerCase().endsWith(".pdf") ?? false;

const getStatusClass = (status: string) => {
  if (status === "paid") {
    return "bg-green-50 text-green-700";
  }

  if (status === "partially_paid") {
    return "bg-amber-50 text-amber-700";
  }

  return "bg-red-50 text-red-700";
};

const ExpenseStatus = ({ status }: { status: string }) => (
  <span
    className={`rounded-full px-2.5 py-1 text-xs font-medium ${getStatusClass(
      status,
    )}`}
  >
    {formatLabel(status)}
  </span>
);

const Expenses = () => {
  const [listRange, setListRange] = useState<DateRange>(getDefaultDateRange);
  const expensesQuery = useBookkeepingExpenses(listRange);
  const categoriesQuery = useExpenseCategories();
  const vendorsQuery = useBookkeepingVendors();
  const accountsQuery = useFinancialAccounts();
  const recurringQuery = useRecurringBills();

  const updateExpenseMutation = useUpdateExpense();
  const updateCategoryMutation = useUpdateExpenseCategory();

  const createExpenseMutation = useCreateExpense();
  const createCategoryMutation = useCreateExpenseCategory();
  const addPaymentMutation = useAddExpensePayment();
  const createRecurringMutation = useCreateRecurringBill();
  const updateRecurringMutation = useUpdateRecurringBill();
  const generateRecurringMutation = useGenerateRecurringBillExpense();

  const expenses = getItems(expensesQuery.data);
  const categories = categoriesQuery.data ?? [];
  const vendors = vendorsQuery.data ?? [];
  const accounts = (accountsQuery.data ?? []).filter(
    (account) => account.isActive,
  );
  const recurringBills = recurringQuery.data ?? [];

  const recurringPagination = useClientPagination(recurringBills);

  const [activeTab, setActiveTab] = useState<ExpenseTab>("all");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(
    null,
  );
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(
    null,
  );
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofUploading, setProofUploading] = useState(false);
  const [proofError, setProofError] = useState("");

  const [selectedExpense, setSelectedExpense] = useState<ExpenseRecord | null>(
    null,
  );

  // The single-expense endpoint carries the payment history.
  const detailQuery = useBookkeepingExpense(selectedExpense?.id ?? "");
  const detail = detailQuery.data ?? selectedExpense;

  const [expenseDrawerOpen, setExpenseDrawerOpen] = useState(false);
  const [paymentDrawerOpen, setPaymentDrawerOpen] = useState(false);
  const [recurringDrawerOpen, setRecurringDrawerOpen] = useState(false);
  const [categoryDrawerOpen, setCategoryDrawerOpen] = useState(false);

  const [editingBill, setEditingBill] = useState<RecurringBill | null>(null);
  const [categoryFormTarget, setCategoryFormTarget] =
    useState<CategoryFormTarget>("expense");

  const [categoryForm, setCategoryForm] = useState({
    name: "",
  });

  const [chartRange, setChartRange] = useState<DateRange>(getDefaultDateRange);
  // Ask the server for the chart period, so it isn't limited to the list page.
  const chartQuery = useBookkeepingExpenses(chartRange);

  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptUploading, setReceiptUploading] = useState(false);
  const [receiptUploadError, setReceiptUploadError] = useState("");

  const [expenseForm, setExpenseForm] = useState<{
    categoryId: string;
    description: string;
    notes: string;
    dueDate: string;
    paymentReference: string;
    totalAmount: string;
    amountPaid: string;
    expenseDate: string;
    vendorId: string;
    serviceCategory: ExpenseServiceCategory | "";
    paymentMethod: string;
    financialAccountId: string;
    paymentDate: string;
  }>({
    categoryId: "",
    description: "",
    notes: "",
    dueDate: "",
    paymentReference: "",
    totalAmount: "",
    amountPaid: "0",
    expenseDate: today(),
    vendorId: "",
    serviceCategory: "",
    paymentMethod: "bank_transfer",
    financialAccountId: "",
    paymentDate: today(),
  });

  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    paidOn: today(),
    paymentMethod: "bank_transfer",
    financialAccountId: "",
    reference: "",
  });

  const [billForm, setBillForm] = useState({
    name: "",
    categoryId: "",
    notes: "",
    amount: "",
    frequency: "monthly",
    startDate: today(),
    nextDueDate: today(),
    endDate: "",
    vendorId: "",
    isActive: true,
  });

  const matchesExpenseSearch = (expense: ExpenseRecord) => {
    return [
      expense.description,
      expense.notes,
      expense.categoryName,
      expense.vendorName,
      expense.status,
    ]
      .filter(Boolean)
      .some((value) =>
        String(value).toLowerCase().includes(search.toLowerCase()),
      );
  };

  const allFilteredExpenses = expenses
    .filter(
      (expense) => !categoryFilter || expense.categoryId === categoryFilter,
    )
    .filter(matchesExpenseSearch);

  const outstandingExpenses = allFilteredExpenses.filter(
    (expense) => toChartNumber(expense.outstandingBalance) > 0,
  );

  const paidExpenses = allFilteredExpenses.filter(
    (expense) => expense.status === "paid",
  );

  const allPagination = useClientPagination(allFilteredExpenses);
  const outstandingPagination = useClientPagination(outstandingExpenses);
  const paidPagination = useClientPagination(paidExpenses);

  const totalExpenses = expenses.reduce(
    (sum, expense) => sum + toChartNumber(expense.totalAmount),
    0,
  );

  const totalPaid = expenses.reduce(
    (sum, expense) => sum + toChartNumber(expense.amountPaid),
    0,
  );

  const totalOutstanding = expenses.reduce(
    (sum, expense) => sum + toChartNumber(expense.outstandingBalance),
    0,
  );

  const activeBills = recurringBills.filter((bill) => bill.isActive);

  const upcomingBills = activeBills.filter(
    (bill) => (bill.nextDueDate ?? "") >= today(),
  );

  const upcomingBillTotal = upcomingBills.reduce(
    (sum, bill) => sum + toChartNumber(bill.amount),
    0,
  );

  const chartExpenses = getItems(chartQuery.data);

  const monthlyExpenseMap: Record<string, number> = {};

  chartExpenses.forEach((expense) => {
    const month = expense.expenseDate?.slice(0, 7);

    if (!month) return;

    monthlyExpenseMap[month] =
      (monthlyExpenseMap[month] ?? 0) + toChartNumber(expense.totalAmount);
  });

  const monthlyChartData = Object.entries(monthlyExpenseMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, amount]) => ({
      label: new Intl.DateTimeFormat("en-NG", {
        month: "short",
        year: "2-digit",
      }).format(new Date(`${month}-01T00:00:00`)),
      amount,
    }));

  const categoryMap: Record<string, number> = {};

  chartExpenses.forEach((expense) => {
    const category = expense.categoryName || "Uncategorised";

    categoryMap[category] =
      (categoryMap[category] ?? 0) + toChartNumber(expense.totalAmount);
  });

  const categoryChartData = Object.entries(categoryMap).map(
    ([label, amount]) => ({
      label,
      amount,
    }),
  );

  const paidOutstandingData = [
    {
      label: "Paid",
      amount: chartExpenses.reduce(
        (sum, expense) => sum + toChartNumber(expense.amountPaid),
        0,
      ),
    },
    {
      label: "Outstanding",
      amount: chartExpenses.reduce(
        (sum, expense) => sum + toChartNumber(expense.outstandingBalance),
        0,
      ),
    },
  ].filter((item) => item.amount > 0);

  const summaryItems = [
    {
      title: "Total Expenses",
      value: formatMoney(totalExpenses),
      icon: Receipt,
      description: `${expenses.length} recorded expenses`,
    },
    {
      title: "Amount Paid",
      value: formatMoney(totalPaid),
      icon: CheckCircle2,
      description: "Payments made towards expenses",
    },
    {
      title: "Outstanding",
      value: formatMoney(totalOutstanding),
      icon: Clock,
      description: "Remaining expense balances",
    },
    {
      title: "Upcoming Bills",
      value: formatMoney(upcomingBillTotal),
      icon: CalendarDays,
      description: `${upcomingBills.length} upcoming recurring bills`,
    },
  ];

  const openAddExpense = () => {
    setEditingExpense(null);
    createExpenseMutation.reset();
    setExpenseForm({
      categoryId: "",
      description: "",
      notes: "",
      dueDate: "",
      paymentReference: "",
      totalAmount: "",
      amountPaid: "0",
      expenseDate: today(),
      vendorId: "",
      serviceCategory: "",
      paymentMethod: "bank_transfer",
      financialAccountId: "",
      paymentDate: today(),
    });

    setReceiptFile(null);
    setReceiptUploadError("");
    setExpenseDrawerOpen(true);
  };

  const openEditExpense = (expense: ExpenseRecord) => {
    setEditingExpense(expense);
    updateExpenseMutation.reset();
    setExpenseForm({
      categoryId: expense.categoryId,
      description: expense.description,
      notes: expense.notes ?? "",
      dueDate: expense.dueDate?.slice(0, 10) ?? "",
      totalAmount: String(toChartNumber(expense.totalAmount)),
      amountPaid: "0",
      expenseDate: expense.expenseDate.slice(0, 10),
      vendorId: expense.vendorId ?? "",
      serviceCategory: expense.serviceCategory ?? "",
      paymentMethod: "bank_transfer",
      financialAccountId: "",
      paymentDate: today(),
      paymentReference: "",
    });
    setReceiptFile(null);
    setReceiptUploadError("");
    setSelectedExpense(null);
    setExpenseDrawerOpen(true);
  };

  const handleReceiptChange = (file?: File) => {
    setReceiptUploadError("");

    if (!file) {
      setReceiptFile(null);
      return;
    }

    const isImage = file.type.startsWith("image/");
    const isPdf = file.type === "application/pdf";

    if (!isImage && !isPdf) {
      setReceiptUploadError("Please select an image or PDF receipt.");
      setReceiptFile(null);
      return;
    }

    setReceiptFile(file);
  };

  const openAddCategory = (target: CategoryFormTarget) => {
    setCategoryFormTarget(target);
    setCategoryForm({
      name: "",
    });
    setRenaming(null);
    createCategoryMutation.reset();
    updateCategoryMutation.reset();
    setCategoryDrawerOpen(true);
  };

  const handleCreateCategory = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    const payload: CreateExpenseCategoryPayload = {
      name: categoryForm.name.trim(),
    };

    if (!payload.name) return;

    try {
      await createCategoryMutation.mutateAsync(payload);
    } catch {
      return; // the message is shown under the form
    }

    const refreshedCategories = await categoriesQuery.refetch();

    const createdCategoryId = refreshedCategories.data?.find(
      (category) =>
        category.name.toLowerCase() === payload.name.toLowerCase(),
    )?.id;

    if (createdCategoryId) {
      if (categoryFormTarget === "expense") {
        setExpenseForm((current) => ({
          ...current,
          categoryId: createdCategoryId,
        }));
      } else {
        setBillForm((current) => ({
          ...current,
          categoryId: createdCategoryId,
        }));
      }
    }

    setCategoryDrawerOpen(false);
  };

  const handleCreateExpense = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setReceiptUploadError("");

    const amountPaid = Number(expenseForm.amountPaid || 0);
    const totalAmount = Number(expenseForm.totalAmount);

    if (
      totalAmount <= 0 ||
      amountPaid < 0 ||
      amountPaid > totalAmount
    ) {
      return;
    }

    // An expense can't be reduced below what has already been paid on it.
    if (
      editingExpense &&
      totalAmount < toChartNumber(editingExpense.amountPaid)
    ) {
      setReceiptUploadError(
        `Total can't be less than the ${formatMoney(
          editingExpense.amountPaid,
        )} already paid.`,
      );
      return;
    }

    if (amountPaid > 0 && !expenseForm.financialAccountId) {
      return;
    }

    let receiptUrl: string | undefined;

    if (receiptFile) {
      try {
        setReceiptUploading(true);

        const uploadedReceipt = await uploadToCloudinary(receiptFile);

        receiptUrl =
          typeof uploadedReceipt === "string"
            ? uploadedReceipt
            : (
                uploadedReceipt as unknown as {
                  secureUrl: string;
                }
              ).secureUrl;
      } catch (error) {
        setReceiptUploadError(
          error instanceof Error
            ? error.message
            : "The receipt could not be uploaded. Please try again.",
        );
        return;
      } finally {
        setReceiptUploading(false);
      }
    }

    if (editingExpense) {
      const changes: UpdateExpensePayload = {
        categoryId: expenseForm.categoryId,
        description: expenseForm.description.trim(),
        notes: expenseForm.notes.trim() || null,
        totalAmount,
        expenseDate: expenseForm.expenseDate,
        dueDate: expenseForm.dueDate || null,
        vendorId: expenseForm.vendorId || null,
        serviceCategory: expenseForm.serviceCategory || null,
        ...(receiptUrl && { receiptUrl }),
      };

      updateExpenseMutation.mutate(
        { id: editingExpense.id, payload: changes },
        { onSuccess: () => setExpenseDrawerOpen(false) },
      );
      return;
    }

    const payload: CreateExpensePayload = {
      categoryId: expenseForm.categoryId,
      description: expenseForm.description.trim(),
      notes: expenseForm.notes.trim() || null,
      totalAmount,
      amountPaid,
      expenseDate: expenseForm.expenseDate,
      ...(expenseForm.vendorId && {
        vendorId: expenseForm.vendorId,
      }),
      ...(expenseForm.serviceCategory && {
        serviceCategory: expenseForm.serviceCategory,
      }),
      ...(receiptUrl && {
        receiptUrl,
      }),
      ...(amountPaid > 0 && {
        paymentMethod: expenseForm.paymentMethod as RecordPaymentMethod,
        financialAccountId: expenseForm.financialAccountId,
        paymentDate: expenseForm.paymentDate,
        paymentReference: expenseForm.paymentReference.trim() || null,
      }),
    };

    createExpenseMutation.mutate(payload, {
      onSuccess: () => {
        setReceiptFile(null);
        setExpenseDrawerOpen(false);
      },
    });
  };

  const openPaymentDrawer = (expense: ExpenseRecord) => {
    setSelectedExpense(expense);
    setPaymentForm({
      amount: String(toChartNumber(expense.outstandingBalance)),
      paidOn: today(),
      paymentMethod: "bank_transfer",
      financialAccountId: "",
      reference: "",
    });
    setProofFile(null);
    setProofError("");
    addPaymentMutation.reset();
    setPaymentDrawerOpen(true);
  };

  const handleAddPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedExpense) return;

    const amount = Number(paymentForm.amount);
    const outstandingBalance = toChartNumber(
      selectedExpense.outstandingBalance,
    );

    if (
      amount <= 0 ||
      amount > outstandingBalance ||
      !paymentForm.financialAccountId
    ) {
      return;
    }

    let proofUrl: string | null = null;

    if (proofFile) {
      try {
        setProofUploading(true);
        setProofError("");
        const uploaded = await uploadToCloudinary(proofFile);
        proofUrl =
          typeof uploaded === "string"
            ? uploaded
            : (uploaded as unknown as { secureUrl: string }).secureUrl;
      } catch {
        setProofError("The proof of payment could not be uploaded.");
        return;
      } finally {
        setProofUploading(false);
      }
    }

    const payload: AddExpensePaymentPayload = {
      amount,
      paidOn: paymentForm.paidOn,
      paymentMethod: paymentForm.paymentMethod as RecordPaymentMethod,
      financialAccountId: paymentForm.financialAccountId,
      reference: paymentForm.reference.trim() || null,
      proofUrl,
    };

    addPaymentMutation.mutate(
      { id: selectedExpense.id, payload },
      {
        onSuccess: () => {
          setPaymentDrawerOpen(false);
          setSelectedExpense(null);
        },
      },
    );
  };

  const openCreateBill = () => {
    setEditingBill(null);
    createRecurringMutation.reset();
    updateRecurringMutation.reset();

    setBillForm({
      name: "",
      categoryId: "",
      notes: "",
      amount: "",
      frequency: "monthly",
      startDate: today(),
      nextDueDate: today(),
      endDate: "",
      vendorId: "",
      isActive: true,
    });

    setRecurringDrawerOpen(true);
  };

  const openEditBill = (bill: RecurringBill) => {
    setEditingBill(bill);
    updateRecurringMutation.reset();

    setBillForm({
      name: bill.name,
      categoryId: bill.categoryId,
      notes: bill.notes || "",
      amount: String(bill.amount),
      frequency: bill.frequency,
      startDate: bill.startDate.slice(0, 10),
      nextDueDate: (bill.nextDueDate ?? "").slice(0, 10),
      endDate: bill.endDate?.slice(0, 10) ?? "",
      vendorId: bill.vendorId ?? "",
      isActive: bill.isActive,
    });

    setRecurringDrawerOpen(true);
  };

  const handleSaveBill = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const payload: CreateRecurringBillPayload = {
      name: billForm.name.trim(),
      categoryId: billForm.categoryId,
      notes: billForm.notes.trim(),
      amount: Number(billForm.amount),
      frequency: billForm.frequency as
        | "weekly"
        | "monthly"
        | "quarterly"
        | "yearly",
      startDate: billForm.startDate,
      nextDueDate: billForm.nextDueDate,
      // null (not omitted) so an existing vendor or end date can be cleared
      vendorId: billForm.vendorId || null,
      endDate: billForm.endDate || null,
      isActive: billForm.isActive,
    };

    const options = { onSuccess: () => setRecurringDrawerOpen(false) };

    if (editingBill) {
      updateRecurringMutation.mutate({ id: editingBill.id, payload }, options);
    } else {
      createRecurringMutation.mutate(payload, options);
    }
  };

  const handleGenerateBill = (bill: RecurringBill) => {
    generateRecurringMutation.mutate(bill.id);
  };

  const expenseColumns: ColumnDef<ExpenseRecord>[] = [
    {
      accessorKey: "description",
      header: "Expense",
      cell: ({ row }) => (
        <div className="space-y-1">
          <p className="font-medium text-[#29251f]">
            {row.original.description}
          </p>
          <p className="text-xs text-muted-foreground">
            {row.original.categoryName || "Uncategorised"}
          </p>
        </div>
      ),
    },
    // {
    //   accessorKey: "vendorName",
    //   header: "Vendor",
    //   cell: ({ row }) => row.original.vendorName || "—",
    // },
    {
      accessorKey: "expenseDate",
      header: "Expense Date",
      cell: ({ row }) => formatDate(row.original.expenseDate),
    },
    {
      accessorKey: "totalAmount",
      header: "Total",
      cell: ({ row }) => (
        <span className="font-medium">
          {formatMoney(row.original.totalAmount)}
        </span>
      ),
    },
    {
      accessorKey: "amountPaid",
      header: "Paid",
      cell: ({ row }) => formatMoney(row.original.amountPaid),
    },
    {
      accessorKey: "outstandingBalance",
      header: "Outstanding",
      cell: ({ row }) => (
        <span className="font-medium">
          {formatMoney(row.original.outstandingBalance)}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <ExpenseStatus status={row.original.status} />,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex justify-end gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={(event) => {
              event.stopPropagation();
              setSelectedExpense(row.original);
            }}
          >
            <Eye className="mr-1 h-4 w-4" />
            View
          </Button>

          {toChartNumber(row.original.outstandingBalance) > 0 && (
            <Button
              size="sm"
              className="bg-[#29251f] hover:bg-[#403a32]"
              onClick={(event) => {
                event.stopPropagation();
                openPaymentDrawer(row.original);
              }}
            >
              Pay
            </Button>
          )}
        </div>
      ),
    },
  ];

  const recurringColumns: ColumnDef<RecurringBill>[] = [
    {
      accessorKey: "name",
      header: "Bill",
      cell: ({ row }) => (
        <div className="space-y-1">
          <p className="font-medium">{row.original.name}</p>
          <p className="text-xs text-muted-foreground">
            {row.original.notes}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "amount",
      header: "Amount",
      cell: ({ row }) => (
        <span className="font-medium">{formatMoney(row.original.amount)}</span>
      ),
    },
    {
      accessorKey: "frequency",
      header: "Frequency",
      cell: ({ row }) => formatLabel(row.original.frequency),
    },
    {
      accessorKey: "nextDueDate",
      header: "Next Due",
      cell: ({ row }) => formatDate(row.original.nextDueDate),
    },
    {
      accessorKey: "isActive",
      header: "Status",
      cell: ({ row }) => (
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            row.original.isActive
              ? "bg-green-50 text-green-700"
              : "bg-muted text-muted-foreground"
          }`}
        >
          {row.original.isActive ? "Active" : "Paused"}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => openEditBill(row.original)}
          >
            Edit
          </Button>

          <Button
            size="sm"
            variant="outline"
            disabled={generateRecurringMutation.isPending}
            onClick={() => handleGenerateBill(row.original)}
          >
            <RefreshCw className="mr-1 h-3.5 w-3.5" />
            Generate
          </Button>

          <Button
            size="sm"
            variant="outline"
            disabled={updateRecurringMutation.isPending}
            onClick={() =>
              updateRecurringMutation.mutate({
                id: row.original.id,
                payload: {
                  isActive: !row.original.isActive,
                },
              })
            }
          >
            {row.original.isActive ? "Pause" : "Resume"}
          </Button>
        </div>
      ),
    },
  ];

  if (
    categoriesQuery.isLoading ||
    recurringQuery.isLoading
  ) {
    return <SkeletonTable />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[#29251f]">
            Expenses
          </h1>
          <p className="text-sm text-muted-foreground">
            Track business expenses, payments and recurring bills.
          </p>
        </div>

        <Button
          onClick={openAddExpense}
          className="bg-[#29251f] hover:bg-[#403a32]"
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Expense
        </Button>
      </div>

      <DateRangeFilter
        value={listRange}
        onChange={setListRange}
        bookkeepingStartDate={expensesQuery.data?.range?.bookkeepingStartDate}
      />

      {expensesQuery.isError ? (
        <ErrorState />
      ) : expensesQuery.isLoading ? (
        <SkeletonTable />
      ) : (
        <>
      {(expensesQuery.data?.total ?? 0) > expenses.length && (
        <p className="text-sm text-amber-700">
          Showing {expenses.length} of {expensesQuery.data?.total} expenses.
          Totals below cover only the ones shown.
        </p>
      )}

      <SummaryGrid items={summaryItems} columns={4} />

      <FormError error={generateRecurringMutation.error} />

      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          className="h-10 rounded-md border bg-background px-3 text-sm"
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        <Button variant="outline" onClick={() => openAddCategory("expense")}>
          Manage categories
        </Button>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          setActiveTab(value as ExpenseTab);
          setSearch("");
        }}
        className="space-y-5"
      >
        <TabsList className="h-auto flex-wrap justify-start gap-1 bg-transparent p-0">
          {[
            { value: "all", label: "All Expenses" },
            { value: "outstanding", label: "Outstanding" },
            { value: "paid", label: "Paid" },
            { value: "recurring", label: "Recurring Bills" },
            { value: "visualize", label: "Visualize" },
          ].map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="rounded-none border-b-2 border-transparent px-4 py-2 data-[state=active]:border-[#29251f] data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-[#29251f]"
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          <ExpenseList
            expenses={allFilteredExpenses}
            columns={expenseColumns}
            search={search}
            setSearch={setSearch}
            pagination={allPagination}
            emptyText="No expenses in this period."
            onRowClick={setSelectedExpense}
          />
        </TabsContent>

        <TabsContent value="outstanding" className="space-y-4">
          <ExpenseList
            expenses={outstandingExpenses}
            columns={expenseColumns}
            search={search}
            setSearch={setSearch}
            pagination={outstandingPagination}
            emptyText="There are no outstanding expenses."
            onRowClick={setSelectedExpense}
          />
        </TabsContent>

        <TabsContent value="paid" className="space-y-4">
          <ExpenseList
            expenses={paidExpenses}
            columns={expenseColumns}
            search={search}
            setSearch={setSearch}
            pagination={paidPagination}
            emptyText="There are no paid expenses."
            onRowClick={setSelectedExpense}
          />
        </TabsContent>

        <TabsContent value="recurring" className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="p-5">
                <p className="text-sm text-muted-foreground">Active Bills</p>
                <p className="mt-1 text-2xl font-semibold">
                  {activeBills.length}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <p className="text-sm text-muted-foreground">Upcoming Bills</p>
                <p className="mt-1 text-2xl font-semibold">
                  {upcomingBills.length}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <p className="text-sm text-muted-foreground">
                  Upcoming Bill Value
                </p>
                <p className="mt-1 text-2xl font-semibold">
                  {formatMoney(upcomingBillTotal)}
                </p>
              </CardContent>
            </Card>
          </div>

          <SectionCard
            title="Recurring Bills"
            description="Manage regular payments such as staff salaries, rent, utilities and subscriptions."
            action={
              <Button
                onClick={openCreateBill}
                className="bg-[#29251f] hover:bg-[#403a32]"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Recurring Bill
              </Button>
            }
          >
            {recurringBills.length ? (
              <DataTable
                columns={recurringColumns}
                data={recurringPagination.paginatedData}
                page={recurringPagination.page}
                pageCount={recurringPagination.pageCount}
                onPageChange={recurringPagination.handlePageChange}
              />
            ) : (
              <EmptyState text="No recurring bills have been created yet." />
            )}
          </SectionCard>

          <SectionCard
            title="Upcoming Bills"
            description="Your active recurring bills with upcoming due dates."
          >
            {upcomingBills.length ? (
              <div className="divide-y">
                {upcomingBills
                  .slice()
                  .sort((a, b) =>
                    (a.nextDueDate ?? "").localeCompare(b.nextDueDate ?? ""),
                  )
                  .map((bill) => (
                    <div
                      key={bill.id}
                      className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-medium">{bill.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatLabel(bill.frequency)} · Due{" "}
                          {formatDate(bill.nextDueDate)}
                        </p>
                      </div>

                      <p className="font-semibold">
                        {formatMoney(bill.amount)}
                      </p>
                    </div>
                  ))}
              </div>
            ) : (
              <EmptyState text="There are no upcoming recurring bills." />
            )}
          </SectionCard>
        </TabsContent>

        <TabsContent value="visualize" className="space-y-5">
          <SectionCard
            title="Expense Insights"
            description="Understand your spending patterns across a selected period."
          >
            <div className="mb-6">
              <DateRangeFilter
                value={chartRange}
                onChange={setChartRange}
                bookkeepingStartDate={
                  chartQuery.data?.range?.bookkeepingStartDate
                }
              />
            </div>

            <div className="grid gap-5 xl:grid-cols-2">
              <SectionCard
                title="Expenses Over Time"
                description="Total recorded expense amounts by month."
              >
                <FinancialChart
                  type="line"
                  data={monthlyChartData}
                  series={[
                    {
                      dataKey: "amount",
                      label: "Expenses",
                      color: COLORS.brown,
                    },
                  ]}
                  height={280}
                />
              </SectionCard>

              <SectionCard
                title="Expenses by Category"
                description="How recorded expenses are distributed across categories."
              >
                <FinancialChart
                  type="pie"
                  data={categoryChartData}
                  series={[
                    {
                      dataKey: "amount",
                      label: "Expenses",
                      color: COLORS.brown,
                    },
                  ]}
                  height={280}
                />
              </SectionCard>

              <SectionCard
                title="Paid vs Outstanding"
                description="Payments made and balances remaining for expenses in this period."
              >
                <FinancialChart
                  type="bar"
                  data={paidOutstandingData}
                  series={[
                    {
                      dataKey: "amount",
                      label: "Amount",
                      color: COLORS.dark,
                    },
                  ]}
                  height={280}
                  showLegend={false}
                />
              </SectionCard>
            </div>
          </SectionCard>
        </TabsContent>
      </Tabs>
        </>
      )}

      {/* Add Expense */}
      <AppDrawer
        open={expenseDrawerOpen}
        onOpenChange={setExpenseDrawerOpen}
        title={editingExpense ? "Edit Expense" : "Add Expense"}
        width="w-[90%]! sm:max-w-[560px]!"
      >
        <form onSubmit={handleCreateExpense} className="space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <Label>Expense Category</Label>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-auto px-2 py-1 text-[#9b654b]"
                onClick={() => openAddCategory("expense")}
              >
                <Plus className="mr-1 h-3.5 w-3.5" />
                Add Custom Category
              </Button>
            </div>

            <select
              required
              value={expenseForm.categoryId}
              onChange={(event) =>
                setExpenseForm({
                  ...expenseForm,
                  categoryId: event.target.value,
                })
              }
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="">Select category</option>
              {categories
                .filter(
                  (category) =>
                    category.isActive || category.id === expenseForm.categoryId,
                )
                .map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Input
              required
              value={expenseForm.description}
              onChange={(event) =>
                setExpenseForm({
                  ...expenseForm,
                  description: event.target.value,
                })
              }
              placeholder="What was this expense for?"
            />
          </div>

          <div className="space-y-2">
            <Label>Notes (Optional)</Label>
            <Input
              value={expenseForm.notes}
              onChange={(event) =>
                setExpenseForm({
                  ...expenseForm,
                  notes: event.target.value,
                })
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Total Amount</Label>
              <Input
                required
                min="0.01"
                type="number"
                step="0.01"
                value={expenseForm.totalAmount}
                onChange={(event) =>
                  setExpenseForm({
                    ...expenseForm,
                    totalAmount: event.target.value,
                    amountPaid:
                      Number(expenseForm.amountPaid) >
                      Number(event.target.value)
                        ? event.target.value
                        : expenseForm.amountPaid,
                  })
                }
                placeholder="0.00"
              />
            </div>

            <div className={editingExpense ? "hidden" : "space-y-2"}>
              <Label>Amount Already Paid</Label>
              <Input
                min="0"
                max={expenseForm.totalAmount || undefined}
                type="number"
                step="0.01"
                value={expenseForm.amountPaid}
                onChange={(event) =>
                  setExpenseForm({
                    ...expenseForm,
                    amountPaid: event.target.value,
                  })
                }
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Expense Date</Label>
            <Input
              required
              type="date"
              value={expenseForm.expenseDate}
              onChange={(event) =>
                setExpenseForm({
                  ...expenseForm,
                  expenseDate: event.target.value,
                })
              }
            />
          </div>

          {editingExpense && (
            <div className="space-y-2">
              <Label>Due Date (Optional)</Label>
              <Input
                type="date"
                value={expenseForm.dueDate}
                onChange={(event) =>
                  setExpenseForm({
                    ...expenseForm,
                    dueDate: event.target.value,
                  })
                }
              />
            </div>
          )}

          <div className="space-y-2">
            <Label>Vendor (Optional)</Label>
            <select
              value={expenseForm.vendorId}
              onChange={(event) =>
                setExpenseForm({
                  ...expenseForm,
                  vendorId: event.target.value,
                })
              }
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="">Select vendor</option>
              {vendors.map((vendor) => (
                <option key={vendor.id} value={vendor.id}>
                  {vendor.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label>Service Category (Optional)</Label>
            <select
              value={expenseForm.serviceCategory}
              onChange={(event) =>
                setExpenseForm({
                  ...expenseForm,
                  serviceCategory: event.target.value as
                    | ExpenseServiceCategory
                    | "",
                })
              }
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="">Select service</option>
              {(
                [
                  "photography",
                  "makeup",
                  "videography",
                  "rentals",
                  "other",
                ] as ExpenseServiceCategory[]
              ).map((service) => (
                <option key={service} value={service}>
                  {formatLabel(service)}
                </option>
              ))}
            </select>
          </div>

          {/* Receipt Upload */}
          <div className="space-y-2">
            <Label>Receipt (Optional)</Label>

            {!receiptFile ? (
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#d8ad91] bg-[#f7f0e8]/40 px-4 py-6 text-center transition hover:bg-[#f7f0e8]">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#9b654b]">
                  <Upload className="h-5 w-5" />
                </span>

                <span className="text-sm font-medium text-[#29251f]">
                  Upload receipt
                </span>

                <span className="text-xs text-muted-foreground">
                  Choose an image or PDF file
                </span>

                <input
                  type="file"
                  accept="image/*,.pdf,application/pdf"
                  className="hidden"
                  onChange={(event) =>
                    handleReceiptChange(event.target.files?.[0])
                  }
                />
              </label>
            ) : (
              <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/20 p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#f7f0e8] text-[#9b654b]">
                    <Receipt className="h-5 w-5" />
                  </span>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {receiptFile.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {(receiptFile.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Remove receipt"
                  onClick={() => {
                    setReceiptFile(null);
                    setReceiptUploadError("");
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}

            {receiptUploadError && (
              <p className="text-sm text-red-600">{receiptUploadError}</p>
            )}

            <p className="text-xs text-muted-foreground">
              The receipt will be uploaded when you save this expense.
            </p>
          </div>

          {Number(expenseForm.amountPaid) > 0 && (
            <div className="space-y-4 rounded-lg border p-4">
              <p className="font-medium">Initial Payment Details</p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Payment Method</Label>
                  <select
                    required
                    value={expenseForm.paymentMethod}
                    onChange={(event) =>
                      setExpenseForm({
                        ...expenseForm,
                        paymentMethod: event.target.value,
                      })
                    }
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {formatLabel(method)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label>Financial Account</Label>
                  <select
                    required
                    value={expenseForm.financialAccountId}
                    onChange={(event) =>
                      setExpenseForm({
                        ...expenseForm,
                        financialAccountId: event.target.value,
                      })
                    }
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                  >
                    <option value="">Select account</option>
                    {accounts.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Reference (Optional)</Label>
                <Input
                  value={expenseForm.paymentReference}
                  onChange={(event) =>
                    setExpenseForm({
                      ...expenseForm,
                      paymentReference: event.target.value,
                    })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label>Payment Date</Label>
                <Input
                  required
                  type="date"
                  value={expenseForm.paymentDate}
                  onChange={(event) =>
                    setExpenseForm({
                      ...expenseForm,
                      paymentDate: event.target.value,
                    })
                  }
                />
              </div>
            </div>
          )}

          <FormError
            error={createExpenseMutation.error ?? updateExpenseMutation.error}
          />

          <div className="flex justify-end gap-3 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setExpenseDrawerOpen(false)}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={
                createExpenseMutation.isPending ||
                updateExpenseMutation.isPending ||
                receiptUploading ||
                !categories.length ||
                Number(expenseForm.totalAmount) <= 0 ||
                Number(expenseForm.amountPaid) < 0 ||
                Number(expenseForm.amountPaid) >
                  Number(expenseForm.totalAmount) ||
                (Number(expenseForm.amountPaid) > 0 &&
                  !expenseForm.financialAccountId)
              }
              className="bg-[#29251f] hover:bg-[#403a32]"
            >
              {receiptUploading
                ? "Uploading Receipt..."
                : createExpenseMutation.isPending ||
                      updateExpenseMutation.isPending
                    ? "Saving..."
                    : editingExpense
                      ? "Save Changes"
                      : "Save Expense"}
            </Button>
          </div>
        </form>
      </AppDrawer>

      {/* Add Custom Expense Category */}
      <AppDrawer
        open={categoryDrawerOpen}
        onOpenChange={setCategoryDrawerOpen}
        title="Expense Categories"
        width="w-[90%]! sm:max-w-[480px]!"
      >
        <form onSubmit={handleCreateCategory} className="space-y-5">
          <p className="text-sm text-muted-foreground">
            Create a category for an expense that isn't already listed. You can
            reuse it whenever you record an expense or recurring bill.
          </p>

          <div className="space-y-2">
            <Label>Category Name</Label>
            <Input
              required
              value={categoryForm.name}
              onChange={(event) =>
                setCategoryForm({
                  ...categoryForm,
                  name: event.target.value,
                })
              }
              placeholder="e.g. Staff Welfare"
            />
          </div>

          <div className="flex justify-end gap-3 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCategoryDrawerOpen(false)}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={
                createCategoryMutation.isPending ||
                !categoryForm.name.trim()
              }
              className="bg-[#29251f] hover:bg-[#403a32]"
            >
              {createCategoryMutation.isPending
                ? "Saving..."
                : "Save Category"}
            </Button>
          </div>
          <FormError error={createCategoryMutation.error} />
        </form>

        <div className="mt-6 space-y-2 border-t pt-4">
          <FormError error={updateCategoryMutation.error} />

          {categories.map((category) =>
            renaming?.id === category.id ? (
              <form
                key={category.id}
                className="flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  const name = renaming.name.trim();
                  if (!name) return;
                  updateCategoryMutation.mutate(
                    { id: category.id, payload: { name } },
                    { onSuccess: () => setRenaming(null) },
                  );
                }}
              >
                <Input
                  aria-label="Category name"
                  value={renaming.name}
                  onChange={(event) =>
                    setRenaming({ id: category.id, name: event.target.value })
                  }
                />
                <Button type="submit" size="sm">
                  Save
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setRenaming(null)}
                >
                  Cancel
                </Button>
              </form>
            ) : (
              <div
                key={category.id}
                className="flex items-center justify-between gap-2 text-sm"
              >
                <span
                  className={category.isActive ? "" : "text-muted-foreground"}
                >
                  {category.name}
                  {!category.isActive && " (inactive)"}
                </span>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setRenaming({ id: category.id, name: category.name })
                    }
                  >
                    Rename
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={updateCategoryMutation.isPending}
                    onClick={() =>
                      updateCategoryMutation.mutate({
                        id: category.id,
                        payload: { isActive: !category.isActive },
                      })
                    }
                  >
                    {category.isActive ? "Deactivate" : "Activate"}
                  </Button>
                </div>
              </div>
            ),
          )}
        </div>
      </AppDrawer>

      {/* Expense Details */}
      <AppDrawer
        open={!!selectedExpense && !paymentDrawerOpen}
        onOpenChange={(open) => {
          if (!open) setSelectedExpense(null);
        }}
        title="Expense Details"
        width="w-[90%]! sm:max-w-[560px]!"
      >
        {detail && selectedExpense && (
          <div className="space-y-5">
            <div className="space-y-1">
              <p className="text-lg font-semibold">
                {detail.description}
              </p>
              <p className="text-sm text-muted-foreground">
                {detail.categoryName || "Uncategorised"}
              </p>
              <ExpenseStatus status={detail.status} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                ["Total Amount", detail.totalAmount],
                ["Amount Paid", detail.amountPaid],
                ["Outstanding", detail.outstandingBalance],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="mt-1 font-semibold">
                    {formatMoney(Number(value))}
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Expense Date</span>
                <span>{formatDate(detail.expenseDate)}</span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Vendor</span>
                <span>{detail.vendorName || "—"}</span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Due Date</span>
                <span>
                  {detail.dueDate ? formatDate(detail.dueDate) : "—"}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Service</span>
                <span>
                  {detail.serviceCategory
                    ? formatLabel(detail.serviceCategory)
                    : "—"}
                </span>
              </div>

              {detail.notes && (
                <p className="text-muted-foreground">{detail.notes}</p>
              )}
            </div>

            {detail.receiptUrl && (
              <div className="space-y-3 border-t pt-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold">Receipt</h3>

                  <a
                    href={detail.receiptUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-sm font-medium text-[#9b654b] hover:underline"
                  >
                    <Eye className="h-4 w-4" />
                    Preview Receipt
                  </a>
                </div>

                {isPdfReceipt(detail.receiptUrl) ? (
                  <iframe
                    src={detail.receiptUrl}
                    title="Expense receipt preview"
                    className="h-[420px] w-full rounded-lg border bg-muted/20"
                  />
                ) : (
                  <div className="overflow-hidden rounded-lg border bg-muted/20 p-2">
                    <img
                      src={detail.receiptUrl}
                      alt="Expense receipt"
                      className="max-h-[420px] w-full rounded-md object-contain"
                      loading="lazy"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="space-y-3 border-t pt-4">
              <h3 className="font-semibold">Payment History</h3>

              {detail.payments?.length ? (
                detail.payments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex justify-between gap-3 rounded-lg bg-muted/30 p-3"
                  >
                    <div>
                      <p className="font-medium">
                        {formatMoney(payment.amount)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(payment.paidOn)} ·{" "}
                        {formatLabel(payment.paymentMethod)}
                        {payment.reference && ` · ${payment.reference}`}
                      </p>
                      {payment.proofUrl && (
                        <a
                          href={payment.proofUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-[#9b654b] hover:underline"
                        >
                          View proof
                        </a>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  {detailQuery.isLoading
                    ? "Loading payments..."
                    : "No payment history available."}
                </p>
              )}
            </div>

            <Button
              variant="outline"
              className="w-full"
              onClick={() => openEditExpense(detail)}
            >
              Edit Expense
            </Button>

            {toChartNumber(detail.outstandingBalance) > 0 && (
              <Button
                className="w-full bg-[#29251f] hover:bg-[#403a32]"
                onClick={() => openPaymentDrawer(detail)}
              >
                <CreditCard className="mr-2 h-4 w-4" />
                Record Payment
              </Button>
            )}
          </div>
        )}
      </AppDrawer>

      {/* Record Payment */}
      <AppDrawer
        open={paymentDrawerOpen}
        onOpenChange={setPaymentDrawerOpen}
        title="Record Expense Payment"
        width="w-[90%]! sm:max-w-[560px]!"
      >
        {selectedExpense && (
          <form onSubmit={handleAddPayment} className="space-y-5">
            <div className="rounded-lg bg-muted/30 p-4">
              <p className="font-medium">{selectedExpense.description}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Outstanding balance:{" "}
                {formatMoney(selectedExpense.outstandingBalance)}
              </p>
            </div>

            <div className="space-y-2">
              <Label>Payment Amount</Label>
              <Input
                required
                type="number"
                min="0.01"
                max={toChartNumber(selectedExpense.outstandingBalance)}
                step="0.01"
                value={paymentForm.amount}
                onChange={(event) =>
                  setPaymentForm({
                    ...paymentForm,
                    amount: event.target.value,
                  })
                }
              />
            </div>

            <div className="space-y-2">
              <Label>Payment Date</Label>
              <Input
                required
                type="date"
                value={paymentForm.paidOn}
                onChange={(event) =>
                  setPaymentForm({
                    ...paymentForm,
                    paidOn: event.target.value,
                  })
                }
              />
            </div>

            <div className="space-y-2">
              <Label>Payment Method</Label>
              <select
                required
                value={paymentForm.paymentMethod}
                onChange={(event) =>
                  setPaymentForm({
                    ...paymentForm,
                    paymentMethod: event.target.value,
                  })
                }
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {formatLabel(method)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label>Financial Account</Label>
              <select
                required
                value={paymentForm.financialAccountId}
                onChange={(event) =>
                  setPaymentForm({
                    ...paymentForm,
                    financialAccountId: event.target.value,
                  })
                }
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="">Select account</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label>Reference (Optional)</Label>
              <Input
                value={paymentForm.reference}
                onChange={(event) =>
                  setPaymentForm({
                    ...paymentForm,
                    reference: event.target.value,
                  })
                }
              />
            </div>

            <div className="space-y-2">
              <Label>Proof of Payment (Optional)</Label>
              <Input
                type="file"
                accept="image/*,application/pdf"
                onChange={(event) =>
                  setProofFile(event.target.files?.[0] ?? null)
                }
              />
              {proofError && (
                <p className="text-sm text-red-600">{proofError}</p>
              )}
            </div>

            <FormError error={addPaymentMutation.error} />

            <div className="flex justify-end gap-3 border-t pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPaymentDrawerOpen(false)}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                disabled={
                  addPaymentMutation.isPending ||
                  proofUploading ||
                  !paymentForm.financialAccountId ||
                  Number(paymentForm.amount) <= 0 ||
                  Number(paymentForm.amount) >
                    toChartNumber(selectedExpense.outstandingBalance)
                }
                className="bg-[#29251f] hover:bg-[#403a32]"
              >
                {addPaymentMutation.isPending
                  ? "Recording..."
                  : "Record Payment"}
              </Button>
            </div>
          </form>
        )}
      </AppDrawer>

      {/* Create / Edit Recurring Bill */}
      <AppDrawer
        open={recurringDrawerOpen}
        onOpenChange={setRecurringDrawerOpen}
        title={editingBill ? "Edit Recurring Bill" : "Add Recurring Bill"}
        width="w-[90%]! sm:max-w-[560px]!"
      >
        <form onSubmit={handleSaveBill} className="space-y-5">
          <div className="space-y-2">
            <Label>Bill Name</Label>
            <Input
              required
              value={billForm.name}
              onChange={(event) =>
                setBillForm({
                  ...billForm,
                  name: event.target.value,
                })
              }
              placeholder="e.g. Staff Salaries or Studio Rent"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <Label>Expense Category</Label>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-auto px-2 py-1 text-[#9b654b]"
                onClick={() => openAddCategory("bill")}
              >
                <Plus className="mr-1 h-3.5 w-3.5" />
                Add Custom Category
              </Button>
            </div>

            <select
              required
              value={billForm.categoryId}
              onChange={(event) =>
                setBillForm({
                  ...billForm,
                  categoryId: event.target.value,
                })
              }
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="">Select category</option>
              {categories
                .filter(
                  (category) =>
                    category.isActive || category.id === billForm.categoryId,
                )
                .map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label>Notes</Label>
            <Input
              value={billForm.notes}
              onChange={(event) =>
                setBillForm({
                  ...billForm,
                  notes: event.target.value,
                })
              }
            />
          </div>

          <div className="space-y-2">
            <Label>Amount</Label>
            <Input
              required
              type="number"
              min="0.01"
              step="0.01"
              value={billForm.amount}
              onChange={(event) =>
                setBillForm({
                  ...billForm,
                  amount: event.target.value,
                })
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Frequency</Label>
              <select
                required
                value={billForm.frequency}
                onChange={(event) =>
                  setBillForm({
                    ...billForm,
                    frequency: event.target.value,
                  })
                }
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label>Start Date</Label>
              <Input
                required
                type="date"
                value={billForm.startDate}
                onChange={(event) =>
                  setBillForm({
                    ...billForm,
                    startDate: event.target.value,
                  })
                }
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Next Due Date</Label>
            <Input
              required
              type="date"
              value={billForm.nextDueDate}
              onChange={(event) =>
                setBillForm({
                  ...billForm,
                  nextDueDate: event.target.value,
                })
              }
            />
          </div>

          <div className="space-y-2">
            <Label>End Date (Optional)</Label>
            <Input
              type="date"
              min={billForm.startDate}
              value={billForm.endDate}
              onChange={(event) =>
                setBillForm({ ...billForm, endDate: event.target.value })
              }
            />
          </div>

          <div className="space-y-2">
            <Label>Vendor (Optional)</Label>
            <select
              value={billForm.vendorId}
              onChange={(event) =>
                setBillForm({
                  ...billForm,
                  vendorId: event.target.value,
                })
              }
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="">Select vendor</option>
              {vendors.map((vendor) => (
                <option key={vendor.id} value={vendor.id}>
                  {vendor.name}
                </option>
              ))}
            </select>
          </div>

          {editingBill && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={billForm.isActive}
                onChange={(event) =>
                  setBillForm({
                    ...billForm,
                    isActive: event.target.checked,
                  })
                }
              />
              Bill is active
            </label>
          )}

          <FormError
            error={
              createRecurringMutation.error ?? updateRecurringMutation.error
            }
          />

          <div className="flex justify-end gap-3 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRecurringDrawerOpen(false)}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={
                createRecurringMutation.isPending ||
                updateRecurringMutation.isPending
              }
              className="bg-[#29251f] hover:bg-[#403a32]"
            >
              {createRecurringMutation.isPending ||
              updateRecurringMutation.isPending
                ? "Saving..."
                : editingBill
                  ? "Save Changes"
                  : "Create Bill"}
            </Button>
          </div>
        </form>
      </AppDrawer>
    </div>
  );
};

interface ExpenseListProps {
  expenses: ExpenseRecord[];
  columns: ColumnDef<ExpenseRecord>[];
  search: string;
  setSearch: (value: string) => void;
  pagination: {
    page: number;
    pageCount: number;
    paginatedData: ExpenseRecord[];
    handlePageChange: (page: number) => void;
  };
  emptyText: string;
  onRowClick?: (expense: ExpenseRecord) => void;
}

const ExpenseList = ({
  expenses,
  columns,
  search,
  setSearch,
  pagination,
  emptyText,
  onRowClick,
}: ExpenseListProps) => (
  <div className="space-y-4">
    <SearchInput
      value={search}
      onChange={setSearch}
      placeholder="Search expenses..."
    />

    {expenses.length === 0 ? (
      search ? (
        <EmptySearch text="No expenses match your search." />
      ) : (
        <EmptyState text={emptyText} />
      )
    ) : (
      <DataTable
        columns={columns}
        data={pagination.paginatedData}
        onRowClick={onRowClick}
        page={pagination.page}
        pageCount={pagination.pageCount}
        onPageChange={pagination.handlePageChange}
      />
    )}
  </div>
);

export default Expenses;