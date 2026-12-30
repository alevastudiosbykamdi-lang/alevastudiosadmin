
import { useState, type FormEvent } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Plus, Wallet, Clock3, Receipt, CreditCard } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

import { DataTable } from "@/components/shared/table/DataTable";
import { SearchInput } from "@/components/shared/inputs/SearchInput";
import { SkeletonTable } from "@/components/shared/skeleton";
// import EmptyState from "@/components/shared/EmptyState";
// import ErrorState from "@/components/shared/ErrorState";
// import EmptySearch from "@/components/shared/EmptySearch";
import { AppDrawer } from "@/components/shared/drawer/DataDrawer";
import { PageHeader } from "@/components/shared/PageHeader";
import { useClientPagination } from "@/hooks/useClientPagination";

import {
  useBookkeepingExpenses,
  useExpenseCategories,
  useFinancialAccounts,
  useCreateExpense,
  useAddExpensePayment,
  type ExpenseRecord,
  type CreateExpensePayload,
  type AddExpensePaymentPayload,
  type RecordPaymentMethod,
} from "@/api/requests/book-keeping";

// --------------------------------------------------
// Helpers
// --------------------------------------------------

const formatMoney = (value: number | string | null | undefined) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(Number(value ?? 0));

const formatDate = (value?: string | null) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).format(date);
};

const getToday = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
  }).format(new Date());

const getStatusLabel = (status: string) => {
  switch (status) {
    case "paid":
      return "Paid";
    case "partially_paid":
      return "Partially paid";
    default:
      return "Unpaid";
  }
};

const getStatusVariant = (status: string) => {
  switch (status) {
    case "paid":
      return "default";
    case "partially_paid":
      return "secondary";
    default:
      return "destructive";
  }
};

type ExpenseFormState = {
  categoryId: string;
  description: string;
  totalAmount: string;
  amountPaid: string;
  expenseDate: string;
  dueDate: string;
  paymentMethod: RecordPaymentMethod;
  financialAccountId: string;
  paymentDate: string;
};

type PaymentFormState = {
  amount: string;
  paidOn: string;
  paymentMethod: RecordPaymentMethod;
  financialAccountId: string;
};

const initialExpenseForm: ExpenseFormState = {
  categoryId: "",
  description: "",
  totalAmount: "",
  amountPaid: "0",
  expenseDate: getToday(),
  dueDate: "",
  paymentMethod: "cash",
  financialAccountId: "",
  paymentDate: getToday(),
};

const initialPaymentForm: PaymentFormState = {
  amount: "",
  paidOn: getToday(),
  paymentMethod: "cash",
  financialAccountId: "",
};

// --------------------------------------------------
// Component
// --------------------------------------------------

const Expenses = () => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [createDrawerOpen, setCreateDrawerOpen] = useState(false);
  const [paymentDrawerOpen, setPaymentDrawerOpen] = useState(false);

  const [expenseForm, setExpenseForm] =
    useState<ExpenseFormState>(initialExpenseForm);

  const [paymentForm, setPaymentForm] =
    useState<PaymentFormState>(initialPaymentForm);

  const [selectedExpense, setSelectedExpense] =
    useState<ExpenseRecord | null>(null);

  const {
    data: expensesData,
    isLoading,
    isError,
    // refetch,
  } = useBookkeepingExpenses();

  const { data: categoriesData } = useExpenseCategories();
  const { data: accountsData } = useFinancialAccounts();

  const createExpense = useCreateExpense();
  const addExpensePayment = useAddExpensePayment();

  const expenses = expensesData?.items ?? [];
  const categories = categoriesData ?? [];
  const accounts = accountsData ?? [];

  // --------------------------------------------------
  // Summary
  // --------------------------------------------------

  const totalExpenses = expenses.reduce(
    (total, expense) => total + Number(expense.totalAmount ?? 0),
    0,
  );

  const totalPaid = expenses.reduce(
    (total, expense) => total + Number(expense.amountPaid ?? 0),
    0,
  );

  const totalOutstanding = expenses.reduce(
    (total, expense) =>
      total + Number(expense.outstandingBalance ?? 0),
    0,
  );

  const unpaidCount = expenses.filter(
    (expense) => expense.status !== "paid",
  ).length;

  // --------------------------------------------------
  // Filtering
  // --------------------------------------------------

  const filteredExpenses = expenses.filter((expense) => {
    const searchValue = search.toLowerCase();

    const matchesSearch =
      expense.description?.toLowerCase().includes(searchValue) ||
      expense.categoryName?.toLowerCase().includes(searchValue) ||
      expense.vendorName?.toLowerCase().includes(searchValue) ||
      expense.id?.toLowerCase().includes(searchValue);

    const matchesStatus =
      statusFilter === "all" || expense.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const pagination = useClientPagination(filteredExpenses, 8);

  // --------------------------------------------------
  // Create expense
  // --------------------------------------------------

  const updateExpenseField = (
    field: keyof ExpenseFormState,
    value: string,
  ) => {
    setExpenseForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleCreateExpense = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const totalAmount = Number(expenseForm.totalAmount);
    const amountPaid = Number(expenseForm.amountPaid || 0);

    if (!expenseForm.categoryId || !expenseForm.description.trim()) return;
    if (!totalAmount || totalAmount <= 0) return;
    if (amountPaid < 0 || amountPaid > totalAmount) return;

    if (amountPaid > 0 && !expenseForm.financialAccountId) return;

    const payload: CreateExpensePayload = {
      categoryId: expenseForm.categoryId,
      description: expenseForm.description.trim(),
      totalAmount,
      amountPaid,
      expenseDate: expenseForm.expenseDate,
      ...(expenseForm.dueDate && {
        dueDate: expenseForm.dueDate,
      }),
      ...(amountPaid > 0 && {
        paymentMethod: expenseForm.paymentMethod,
        financialAccountId: expenseForm.financialAccountId,
        paymentDate: expenseForm.paymentDate,
      }),
    };

    createExpense.mutate(payload, {
      onSuccess: () => {
        setCreateDrawerOpen(false);
        setExpenseForm({
          ...initialExpenseForm,
          expenseDate: getToday(),
          paymentDate: getToday(),
        });
      },
    });
  };

  // --------------------------------------------------
  // Record payment
  // --------------------------------------------------

  const openPaymentDrawer = (expense: ExpenseRecord) => {
    setSelectedExpense(expense);
    setPaymentForm({
      ...initialPaymentForm,
      paidOn: getToday(),
    });
    setPaymentDrawerOpen(true);
  };

  const handleRecordPayment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedExpense) return;

    const amount = Number(paymentForm.amount);
    const outstanding = Number(selectedExpense.outstandingBalance ?? 0);

    if (!amount || amount <= 0 || amount > outstanding) return;
    if (!paymentForm.financialAccountId) return;

    const payload: AddExpensePaymentPayload = {
      amount,
      paidOn: paymentForm.paidOn,
      paymentMethod: paymentForm.paymentMethod,
      financialAccountId: paymentForm.financialAccountId,
    };

    addExpensePayment.mutate(
      {
        id: selectedExpense.id,
        payload,
      },
      {
        onSuccess: () => {
          setPaymentDrawerOpen(false);
          setSelectedExpense(null);
          setPaymentForm({
            ...initialPaymentForm,
            paidOn: getToday(),
          });
        },
      },
    );
  };

  // --------------------------------------------------
  // Table columns
  // --------------------------------------------------

  const columns: ColumnDef<ExpenseRecord>[] = [
    {
      accessorKey: "description",
      header: "Expense",
      cell: ({ row }) => (
        <div className="space-y-1">
          <p className="font-medium text-[#29251f]">
            {row.original.description}
          </p>
          <p className="text-xs text-muted-foreground">
            {row.original.vendorName || "No vendor"}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "categoryName",
      header: "Category",
      cell: ({ row }) => (
        <span>{row.original.categoryName || "—"}</span>
      ),
    },
    {
      accessorKey: "expenseDate",
      header: "Expense date",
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
        <span
          className={
            Number(row.original.outstandingBalance) > 0
              ? "font-medium text-[#9b654b]"
              : "text-muted-foreground"
          }
        >
          {formatMoney(row.original.outstandingBalance)}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={getStatusVariant(row.original.status)}>
          {getStatusLabel(row.original.status)}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => {
        const expense = row.original;

        if (expense.status === "paid") {
          return (
            <span className="text-xs text-muted-foreground">
              Fully paid
            </span>
          );
        }

        return (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => openPaymentDrawer(expense)}
          >
            <Plus className="mr-1 h-3.5 w-3.5" />
            Record payment
          </Button>
        );
      },
    },
  ];

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <div className="space-y-6">
      <PageHeader title="Expenses" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">
            Track expenses, payments and outstanding balances.
          </p>
        </div>

        <Button
          onClick={() => setCreateDrawerOpen(true)}
          className="bg-[#29251f] hover:bg-[#403a32]"
        >
          <Plus className="mr-2 h-4 w-4" />
          Add expense
        </Button>
      </div>

      {/* Summary cards */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Total expenses
            </p>
            <Receipt className="h-4 w-4 text-[#9b654b]" />
          </div>
          <p className="mt-3 text-xl font-semibold">
            {formatMoney(totalExpenses)}
          </p>
        </div>

        <div className="rounded-lg border bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Total paid
            </p>
            <Wallet className="h-4 w-4 text-[#9b654b]" />
          </div>
          <p className="mt-3 text-xl font-semibold">
            {formatMoney(totalPaid)}
          </p>
        </div>

        <div className="rounded-lg border bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Outstanding
            </p>
            <CreditCard className="h-4 w-4 text-[#9b654b]" />
          </div>
          <p className="mt-3 text-xl font-semibold">
            {formatMoney(totalOutstanding)}
          </p>
        </div>

        <div className="rounded-lg border bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Unpaid expenses
            </p>
            <Clock3 className="h-4 w-4 text-[#9b654b]" />
          </div>
          <p className="mt-3 text-xl font-semibold">
            {unpaidCount}
          </p>
        </div>
      </div>

      {/* Filters */}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search expenses..."
          />
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[190px]">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="unpaid">Unpaid</SelectItem>
            <SelectItem value="partially_paid">Partially paid</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Expenses table */}

      {isLoading ? (
        <SkeletonTable />
      ) : isError ? (
        // <ErrorState onRetry={refetch} />
        <p>an eror occured</p>
      ) : expenses.length === 0 ? (
        <p>nothing found</p>
      ) : filteredExpenses.length === 0 ? (
        <p>no search result</p>
      ) : (
        <DataTable
          columns={columns}
          data={pagination.paginatedData}
          page={pagination.page}
          pageCount={pagination.pageCount}
          onPageChange={pagination.handlePageChange}
        />
      )}

      {/* Create expense drawer */}

      <AppDrawer
        open={createDrawerOpen}
        onOpenChange={setCreateDrawerOpen}
        width="lg"
      >
        <div className="space-y-5">
          <div>
            <h2 className="text-lg font-semibold">Add expense</h2>
            <p className="text-sm text-muted-foreground">
              Record an expense and any amount already paid.
            </p>
          </div>

          <form onSubmit={handleCreateExpense} className="space-y-4">
            <div className="space-y-2">
              <Label>Expense category</Label>
              <Select
                value={expenseForm.categoryId}
                onValueChange={(value) =>
                  updateExpenseField("categoryId", value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={expenseForm.description}
                onChange={(event) =>
                  updateExpenseField("description", event.target.value)
                }
                placeholder="What was this expense for?"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Total amount</Label>
                <Input
                  type="number"
                  min="1"
                  value={expenseForm.totalAmount}
                  onChange={(event) =>
                    updateExpenseField("totalAmount", event.target.value)
                  }
                  placeholder="0"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Amount already paid</Label>
                <Input
                  type="number"
                  min="0"
                  max={expenseForm.totalAmount || undefined}
                  value={expenseForm.amountPaid}
                  onChange={(event) =>
                    updateExpenseField("amountPaid", event.target.value)
                  }
                  placeholder="0"
                />
              </div>
            </div>

            <div className="rounded-lg bg-[#f7f0e8] p-3">
              <p className="text-sm text-muted-foreground">
                Outstanding balance
              </p>
              <p className="mt-1 font-semibold text-[#29251f]">
                {formatMoney(
                  Math.max(
                    0,
                    Number(expenseForm.totalAmount || 0) -
                      Number(expenseForm.amountPaid || 0),
                  ),
                )}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Expense date</Label>
                <Input
                  type="date"
                  value={expenseForm.expenseDate}
                  onChange={(event) =>
                    updateExpenseField("expenseDate", event.target.value)
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Due date (optional)</Label>
                <Input
                  type="date"
                  value={expenseForm.dueDate}
                  onChange={(event) =>
                    updateExpenseField("dueDate", event.target.value)
                  }
                />
              </div>
            </div>

            {Number(expenseForm.amountPaid) > 0 && (
              <div className="space-y-4 rounded-lg border p-4">
                <div>
                  <p className="font-medium">Initial payment</p>
                  <p className="text-sm text-muted-foreground">
                    Enter how the amount already paid was received.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Payment method</Label>
                  <Select
                    value={expenseForm.paymentMethod}
                    onValueChange={(value) =>
                      updateExpenseField("paymentMethod", value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="bank_transfer">
                        Bank transfer
                      </SelectItem>
                      <SelectItem value="paystack">Paystack</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Financial account</Label>
                  <Select
                    value={expenseForm.financialAccountId}
                    onValueChange={(value) =>
                      updateExpenseField("financialAccountId", value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select account" />
                    </SelectTrigger>
                    <SelectContent>
                      {accounts
                        .filter((account) => account.isActive)
                        .map((account) => (
                          <SelectItem key={account.id} value={account.id}>
                            {account.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Payment date</Label>
                  <Input
                    type="date"
                    value={expenseForm.paymentDate}
                    onChange={(event) =>
                      updateExpenseField("paymentDate", event.target.value)
                    }
                    required
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateDrawerOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createExpense.isPending}
                className="bg-[#29251f] hover:bg-[#403a32]"
              >
                {createExpense.isPending ? "Saving..." : "Save expense"}
              </Button>
            </div>
          </form>
        </div>
      </AppDrawer>

      {/* Record payment drawer */}

      <AppDrawer
        open={paymentDrawerOpen}
        onOpenChange={setPaymentDrawerOpen}
        width="lg"
      >
        <div className="space-y-5">
          <div>
            <h2 className="text-lg font-semibold">Record expense payment</h2>
            <p className="text-sm text-muted-foreground">
              Add a payment towards this expense.
            </p>
          </div>

          {selectedExpense && (
            <>
              <div className="rounded-lg bg-[#f7f0e8] p-4">
                <p className="font-medium text-[#29251f]">
                  {selectedExpense.description}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-muted-foreground">Total expense</p>
                    <p className="font-medium">
                      {formatMoney(selectedExpense.totalAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Already paid</p>
                    <p className="font-medium">
                      {formatMoney(selectedExpense.amountPaid)}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-muted-foreground">
                      Outstanding balance
                    </p>
                    <p className="text-lg font-semibold text-[#9b654b]">
                      {formatMoney(selectedExpense.outstandingBalance)}
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleRecordPayment} className="space-y-4">
                <div className="space-y-2">
                  <Label>Payment amount</Label>
                  <Input
                    type="number"
                    min="1"
                    max={Number(selectedExpense.outstandingBalance)}
                    value={paymentForm.amount}
                    onChange={(event) =>
                      setPaymentForm((current) => ({
                        ...current,
                        amount: event.target.value,
                      }))
                    }
                    placeholder="Enter amount"
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Cannot exceed the outstanding balance.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Payment method</Label>
                  <Select
                    value={paymentForm.paymentMethod}
                    onValueChange={(value) =>
                      setPaymentForm((current) => ({
                        ...current,
                        paymentMethod: value as RecordPaymentMethod,
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="bank_transfer">
                        Bank transfer
                      </SelectItem>
                      <SelectItem value="paystack">Paystack</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Financial account</Label>
                  <Select
                    value={paymentForm.financialAccountId}
                    onValueChange={(value) =>
                      setPaymentForm((current) => ({
                        ...current,
                        financialAccountId: value,
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select account" />
                    </SelectTrigger>
                    <SelectContent>
                      {accounts
                        .filter((account) => account.isActive)
                        .map((account) => (
                          <SelectItem key={account.id} value={account.id}>
                            {account.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Payment date</Label>
                  <Input
                    type="date"
                    value={paymentForm.paidOn}
                    onChange={(event) =>
                      setPaymentForm((current) => ({
                        ...current,
                        paidOn: event.target.value,
                      }))
                    }
                    required
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setPaymentDrawerOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={addExpensePayment.isPending}
                    className="bg-[#29251f] hover:bg-[#403a32]"
                  >
                    {addExpensePayment.isPending
                      ? "Recording..."
                      : "Record payment"}
                  </Button>
                </div>
              </form>
            </>
          )}
        </div>
      </AppDrawer>
    </div>
  );
};

export default Expenses;
