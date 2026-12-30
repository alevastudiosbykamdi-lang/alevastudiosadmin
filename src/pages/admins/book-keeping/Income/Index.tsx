import { useState, type FormEvent } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Plus,
  Wallet,
  Clock3,
  TrendingUp,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import { DataTable } from "@/components/shared/table/DataTable";
import { SearchInput } from "@/components/shared/inputs/SearchInput";
import { SkeletonTable } from "@/components/shared/skeleton";
import EmptyState from "@/components/shared/EmptyState";
import ErrorState from "@/components/shared/ErrorState";
import EmptySearch from "@/components/shared/EmptySearch";
import { AppDrawer } from "@/components/shared/drawer/DataDrawer";
import { PageHeader } from "@/components/shared/PageHeader";

import DateRangeFilter from "@/components/shared/book-keeping/DateRangeFilter";
import { useClientPagination } from "@/hooks/useClientPagination";
import { getDefaultDateRange } from "@/utils/book-keeping/dates";

import {
  useBookkeepingIncome,
  useManualIncome,
  useUpdateManualIncome,
  useAddManualIncomePayment,
  useBookingIncome,
  useFinancialAccounts,
  useCreateManualIncome,
  type IncomeTransaction,
  type BookingIncomeRecord,
  type CreateManualIncomePayload,
  type DateRange,
  type IncomeServiceCategory,
  type ManualIncomeRecord,
  type RecordPaymentMethod,
} from "@/api/requests/book-keeping";

// --------------------------------------------------
// Options
// --------------------------------------------------

const SERVICES: IncomeServiceCategory[] = [
  "photography",
  "makeup",
  "videography",
  "rentals",
  "other_income",
];

const METHODS: RecordPaymentMethod[] = [
  "cash",
  "bank_transfer",
  "paystack",
  "card",
  "other",
];

// --------------------------------------------------
// Helpers
// --------------------------------------------------

const formatMoney = (value: number | string) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const formatDate = (value?: string | null) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  });
};

const formatLabel = (value?: string | null) =>
  value
    ? value.replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase())
    : "—";

// --------------------------------------------------
// Table columns
// --------------------------------------------------

const incomeColumns: ColumnDef<IncomeTransaction>[] = [
  {
    accessorKey: "description",
    header: "Description",
    cell: ({ row }) => (
      <div className="max-w-[280px]">
        <p className="truncate font-medium">
          {row.original.description || "Income"}
        </p>
        <p className="mt-0.5 truncate text-[11px] text-[#78716C]">
          {row.original.transactionId}
        </p>
      </div>
    ),
  },
  {
    accessorKey: "transactionDate",
    header: "Date",
    cell: ({ row }) => formatDate(row.original.transactionDate),
  },
  {
    accessorKey: "bookingType",
    header: "Service",
    cell: ({ row }) => (
      <span className="capitalize">
        {formatLabel(row.original.bookingType)}
      </span>
    ),
  },
  {
    accessorKey: "paymentMethod",
    header: "Payment method",
    cell: ({ row }) => (
      <span className="capitalize">
        {formatLabel(row.original.paymentMethod)}
      </span>
    ),
  },
  {
    accessorKey: "amount",
    header: "Amount received",
    cell: ({ row }) => (
      <span className="font-semibold">
        {formatMoney(row.original.amount)}
      </span>
    ),
  },
];

const bookingColumns: ColumnDef<BookingIncomeRecord>[] = [
  {
    id: "booking",
    header: "Booking",
    cell: ({ row }) => (
      <div>
        <p className="font-medium">
          {row.original.bookingReference || row.original.bookingId}
        </p>
      </div>
    ),
  },
  {
    accessorKey: "bookingType",
    header: "Service",
    cell: ({ row }) => (
      <span className="capitalize">
        {formatLabel(row.original.bookingType)}
      </span>
    ),
  },
  {
    accessorKey: "bookingTotal",
    header: "Booking total",
    cell: ({ row }) => formatMoney(row.original.bookingTotal),
  },
  {
    accessorKey: "contributionReceived",
    header: "Received",
    cell: ({ row }) => (
      <span className="font-medium">
        {formatMoney(row.original.contributionReceived)}
      </span>
    ),
  },
  {
    accessorKey: "cashReceived",
    header: "Cash received",
    cell: ({ row }) => formatMoney(row.original.cashReceived),
  },
  {
    accessorKey: "lastPaymentInRange",
    header: "Last payment",
    cell: ({ row }) => formatDate(row.original.lastPaymentInRange),
  },
  {
    accessorKey: "outstandingBalance",
    header: "Outstanding",
    cell: ({ row }) => (
      <span
        className={
          Number(row.original.outstandingBalance) > 0
            ? "font-semibold text-[#9b654b]"
            : "text-[#78716C]"
        }
      >
        {formatMoney(row.original.outstandingBalance)}
      </span>
    ),
  },
];

// --------------------------------------------------
// Page
// --------------------------------------------------

const Income = () => {
  const [activeTab, setActiveTab] = useState("payments");
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [range, setRange] = useState<DateRange>(getDefaultDateRange);
  const [manualId, setManualId] = useState("");

  const {
    data: incomeData,
    isLoading: incomeLoading,
    isError: incomeError,
  } = useBookkeepingIncome(range);

  const {
    data: bookingData,
    isLoading: bookingLoading,
    isError: bookingError,
  } = useBookingIncome(range);

  const { data: accountsData } = useFinancialAccounts();
  const createIncome = useCreateManualIncome();

  const transactions = incomeData?.items ?? [];
  const bookings = bookingData?.items ?? [];
  const accounts = (accountsData ?? []).filter((account) => account.isActive);

  // ------------------------------------------------
  // Transaction categories
  // ------------------------------------------------

  const manualTransactions = transactions.filter(
    (transaction) =>
      transaction.sourceType === "manual_income_payment",
  );

  // const bookingTransactions = transactions.filter(
  //   (transaction) =>
  //     transaction.sourceType !== "manual_income_payment",
  // );

  // Assumes a manual payment's sourceId is the manual income record's id.
  const openManual = (row: IncomeTransaction) => {
    if (row.sourceType === "manual_income_payment" && row.sourceId) {
      setManualId(row.sourceId);
    }
  };

  // ------------------------------------------------
  // Summary
  // ------------------------------------------------

  const totalReceived = transactions.reduce(
    (total, transaction) => total + Number(transaction.amount || 0),
    0,
  );

  const totalOutstanding = bookings.reduce(
    (total, booking) =>
      total + Number(booking.outstandingBalance || 0),
    0,
  );

  // ------------------------------------------------
  // Search
  // ------------------------------------------------

  const filterTransactions = (items: IncomeTransaction[]) => {
    const query = search.toLowerCase().trim();

    if (!query) return items;

    return items.filter((transaction) =>
      [
        transaction.description,
        transaction.transactionId,
        transaction.bookingType,
        transaction.paymentMethod,
        transaction.bookingId,
        transaction.financialAccountId,
      ].some((value) =>
        String(value || "").toLowerCase().includes(query),
      ),
    );
  };

  const filteredTransactions = filterTransactions(transactions);
  // const filteredBookingTransactions = filterTransactions(bookingTransactions);
  const filteredManualTransactions = filterTransactions(manualTransactions);

  const filteredBookings = bookings.filter((booking) => {
    const query = search.toLowerCase().trim();

    if (!query) return true;

    return [
      booking.bookingReference,
      booking.bookingId,
      booking.bookingType,
    ].some((value) =>
      String(value || "").toLowerCase().includes(query),
    );
  });

  // ------------------------------------------------
  // Pagination
  // ------------------------------------------------

  const {
    page: paymentPage,
    pageCount: paymentPageCount,
    paginatedData: paginatedPayments,
    handlePageChange: handlePaymentPageChange,
  } = useClientPagination(filteredTransactions, 8);

  const {
    page: manualPage,
    pageCount: manualPageCount,
    paginatedData: paginatedManual,
    handlePageChange: handleManualPageChange,
  } = useClientPagination(filteredManualTransactions, 8);

  const {
    page: bookingPage,
    pageCount: bookingPageCount,
    paginatedData: paginatedBookings,
    handlePageChange: handleBookingPageChange,
  } = useClientPagination(filteredBookings, 8);

  // ------------------------------------------------
  // Manual income form
  // ------------------------------------------------

  const getToday = () => {
    const date = new Date();

    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Lagos",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  };

  const [form, setForm] = useState({
    customerName: "",
    serviceCategory: "other_income",
    customerEmail: "",
    customerPhone: "",
    notes: "",
    paymentReference: "",
    description: "",
    totalAmount: "",
    amountReceived: "",
    incomeDate: getToday(),
    paymentMethod: "cash",
    financialAccountId: "",
    paymentDate: getToday(),
  });

  const updateForm = (field: keyof typeof form, value: string) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const resetForm = () => {
    setForm({
      customerName: "",
      serviceCategory: "other_income",
      customerEmail: "",
      customerPhone: "",
      notes: "",
      paymentReference: "",
      description: "",
      totalAmount: "",
      amountReceived: "",
      incomeDate: getToday(),
      paymentMethod: "cash",
      financialAccountId: "",
      paymentDate: getToday(),
    });
  };

  const handleCreateIncome = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const totalAmount = Number(form.totalAmount);
    const amountReceived = Number(form.amountReceived || 0);

    if (
      totalAmount <= 0 ||
      amountReceived < 0 ||
      amountReceived > totalAmount
    ) {
      return;
    }

    if (amountReceived > 0 && !form.financialAccountId) return;

    const payload: CreateManualIncomePayload = {
      customerName: form.customerName.trim(),
      serviceCategory:
        form.serviceCategory as CreateManualIncomePayload["serviceCategory"],
      customerEmail: form.customerEmail.trim() || null,
      customerPhone: form.customerPhone.trim() || null,
      notes: form.notes.trim() || null,
      description: form.description.trim(),
      totalAmount,
      amountReceived,
      incomeDate: form.incomeDate,
      ...(amountReceived > 0
        ? {
            paymentMethod:
              form.paymentMethod as CreateManualIncomePayload["paymentMethod"],
            financialAccountId: form.financialAccountId,
            paymentDate: form.paymentDate,
            paymentReference: form.paymentReference.trim() || null,
          }
        : {}),
    };

    createIncome.mutate(payload, {
      onSuccess: (record) => {
        setDrawerOpen(false);
        setManualId(record.id); // open the new record straight away
        resetForm();
      },
    });
  };

  // ------------------------------------------------
  // Render
  // ------------------------------------------------

  return (
    <div className="mt-14 space-y-6">
      <PageHeader title="Income" />

      <DateRangeFilter
        value={range}
        onChange={setRange}
        bookkeepingStartDate={incomeData?.range?.bookkeepingStartDate}
      />

      {incomeLoading || bookingLoading ? (
        <SkeletonTable />
      ) : incomeError || bookingError ? (
        <ErrorState />
      ) : (
        <>
      {((incomeData?.total ?? 0) > transactions.length ||
        (bookingData?.total ?? 0) > bookings.length) && (
        <p className="text-sm text-amber-700">
          Only part of this period is loaded, so the totals are incomplete.
          Choose a shorter date range.
        </p>
      )}

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex items-center justify-between border border-[#e5dacd] bg-white p-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#887a6d]">
              Total received
            </p>
            <p className="mt-2 text-xl font-semibold text-[#29251f]">
              {formatMoney(totalReceived)}
            </p>
          </div>
          <div className="rounded-full bg-[#f7f0e8] p-3">
            <Wallet className="h-5 w-5 text-[#9b654b]" />
          </div>
        </div>

        <div className="flex items-center justify-between border border-[#e5dacd] bg-white p-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#887a6d]">
              Outstanding balances
            </p>
            <p className="mt-2 text-xl font-semibold text-[#29251f]">
              {formatMoney(totalOutstanding)}
            </p>
          </div>
          <div className="rounded-full bg-[#f7f0e8] p-3">
            <Clock3 className="h-5 w-5 text-[#9b654b]" />
          </div>
        </div>

        <div className="flex items-center justify-between border border-[#e5dacd] bg-white p-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#887a6d]">
              Transactions
            </p>
            <p className="mt-2 text-xl font-semibold text-[#29251f]">
              {incomeData?.total ?? transactions.length}
            </p>
          </div>
          <div className="rounded-full bg-[#f7f0e8] p-3">
            <TrendingUp className="h-5 w-5 text-[#9b654b]" />
          </div>
        </div>
      </div>

      {/* Main content */}
      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          setActiveTab(value);
          setSearch("");
        }}
      >
        <div className="flex flex-col justify-between gap-4 border-b border-[#e5dacd] pb-3 sm:flex-row sm:items-center">
          <TabsList className="h-auto justify-start gap-5 rounded-none bg-transparent p-0">
            {[
              { value: "payments", label: "All payments" },
              { value: "bookings", label: "Booking income" },
              { value: "manual", label: "Manual income" },
            ].map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="rounded-none border-b-2 border-transparent px-0 pb-3 text-xs font-medium text-[#887a6d] shadow-none data-[state=active]:border-[#29251f] data-[state=active]:bg-transparent data-[state=active]:text-[#29251f] data-[state=active]:shadow-none"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <Button
            onClick={() => setDrawerOpen(true)}
            className="h-9 rounded-lg bg-[#29251f] px-4 text-xs hover:bg-[#403a32]"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add manual income
          </Button>
        </div>

        {/* All payments */}
        <TabsContent value="payments" className="mt-5 space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold text-[#29251f]">
                Payment transactions
              </h3>
              <p className="mt-1 text-xs text-[#887a6d]">
                Payments received from bookings and other income sources.
              </p>
            </div>

            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search payments..."
            />
          </div>

          {transactions.length === 0 ? (
            <EmptyState text="No income transactions found." />
          ) : filteredTransactions.length === 0 ? (
            <EmptySearch text="No payments match your search." />
          ) : (
            <DataTable
              columns={incomeColumns}
              data={paginatedPayments}
              onRowClick={openManual}
              page={paymentPage}
              pageCount={paymentPageCount}
              onPageChange={handlePaymentPageChange}
            />
          )}
        </TabsContent>

        {/* Booking income */}
        <TabsContent value="bookings" className="mt-5 space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold text-[#29251f]">
                Booking income
              </h3>
              <p className="mt-1 text-xs text-[#887a6d]">
                Track booking values, payments received and remaining balances.
              </p>
            </div>

            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search bookings..."
            />
          </div>

          {bookings.length === 0 ? (
            <EmptyState text="No booking income found." />
          ) : filteredBookings.length === 0 ? (
            <EmptySearch text="No bookings match your search." />
          ) : (
            <DataTable
              columns={bookingColumns}
              data={paginatedBookings}
              page={bookingPage}
              pageCount={bookingPageCount}
              onPageChange={handleBookingPageChange}
            />
          )}
        </TabsContent>

        {/* Manual income */}
        <TabsContent value="manual" className="mt-5 space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold text-[#29251f]">
                Manual income
              </h3>
              <p className="mt-1 text-xs text-[#887a6d]">
                Income payments recorded outside the normal booking payment flow.
              </p>
            </div>

            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search manual income..."
            />
          </div>

          {manualTransactions.length === 0 ? (
            <EmptyState text="No manual income payments found." />
          ) : filteredManualTransactions.length === 0 ? (
            <EmptySearch text="No manual income matches your search." />
          ) : (
            <DataTable
              columns={incomeColumns}
              data={paginatedManual}
              onRowClick={openManual}
              page={manualPage}
              pageCount={manualPageCount}
              onPageChange={handleManualPageChange}
            />
          )}
        </TabsContent>
      </Tabs>
        </>
      )}

      <ManualIncomeDrawer
        key={manualId}
        id={manualId}
        accounts={accounts}
        onClose={() => setManualId("")}
      />

      {/* Manual income drawer */}
      <AppDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title="Record manual income"
        width="w-[90%]! sm:max-w-[560px]!"
      >
        <div className="space-y-5 p-5">
          <div>
            <h2 className="text-lg font-semibold text-[#29251f]">
              Record manual income
            </h2>
            <p className="mt-1 text-xs text-[#887a6d]">
              Add income that is not linked to an existing booking.
            </p>
          </div>

          <form onSubmit={handleCreateIncome} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Customer name</Label>
                <Input
                  value={form.customerName}
                  onChange={(e) =>
                    updateForm("customerName", e.target.value)
                  }
                  placeholder="Customer name"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Service category</Label>
                <Select
                  value={form.serviceCategory}
                  onValueChange={(value) =>
                    updateForm("serviceCategory", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SERVICES.map((service) => (
                      <SelectItem key={service} value={service}>
                        {formatLabel(service)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Email (optional)</Label>
                <Input
                  type="email"
                  value={form.customerEmail}
                  onChange={(e) => updateForm("customerEmail", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Phone (optional)</Label>
                <Input
                  type="tel"
                  value={form.customerPhone}
                  onChange={(e) => updateForm("customerPhone", e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={form.description}
                onChange={(e) =>
                  updateForm("description", e.target.value)
                }
                placeholder="What is this income for?"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Total amount</Label>
                <Input
                  type="number"
                  min="1"
                  value={form.totalAmount}
                  onChange={(e) =>
                    updateForm("totalAmount", e.target.value)
                  }
                  placeholder="0"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Amount received</Label>
                <Input
                  type="number"
                  min="0"
                  max={form.totalAmount || undefined}
                  value={form.amountReceived}
                  onChange={(e) =>
                    updateForm("amountReceived", e.target.value)
                  }
                  placeholder="0"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Income date</Label>
              <Input
                type="date"
                value={form.incomeDate}
                onChange={(e) =>
                  updateForm("incomeDate", e.target.value)
                }
                required
              />
            </div>

            {Number(form.amountReceived) > 0 && (
              <div className="space-y-4 border border-[#e5dacd] bg-[#f7f0e8]/50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#887a6d]">
                  Payment details
                </p>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Payment method</Label>
                    <Select
                      value={form.paymentMethod}
                      onValueChange={(value) =>
                        updateForm("paymentMethod", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {METHODS.map((method) => (
                          <SelectItem key={method} value={method}>
                            {formatLabel(method)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Financial account</Label>
                    <Select
                      value={form.financialAccountId}
                      onValueChange={(value) =>
                        updateForm("financialAccountId", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select account" />
                      </SelectTrigger>
                      <SelectContent>
                        {accounts.map((account) => (
                          <SelectItem key={account.id} value={account.id}>
                            {account.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Reference (optional)</Label>
                  <Input
                    type="text"
                    value={form.paymentReference}
                    onChange={(e) => updateForm("paymentReference", e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Payment date</Label>
                  <Input
                    type="date"
                    value={form.paymentDate}
                    onChange={(e) =>
                      updateForm("paymentDate", e.target.value)
                    }
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label>Notes (optional)</Label>
              <Input
                type="text"
                value={form.notes}
                onChange={(e) => updateForm("notes", e.target.value)}
              />
            </div>

            {createIncome.error && (
              <p role="alert" className="text-sm text-red-600">
                {createIncome.error.message}
              </p>
            )}

            {Number(form.totalAmount) > 0 && (
              <div className="flex items-center justify-between bg-[#f7f0e8] px-4 py-3">
                <span className="text-xs text-[#887a6d]">
                  Remaining balance
                </span>
                <span className="text-sm font-semibold text-[#29251f]">
                  {formatMoney(
                    Math.max(
                      0,
                      Number(form.totalAmount) -
                        Number(form.amountReceived || 0),
                    ),
                  )}
                </span>
              </div>
            )}

            <div className="flex justify-end gap-2 border-t border-[#e5dacd] pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDrawerOpen(false)}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                disabled={
                  createIncome.isPending ||
                  !form.customerName.trim() ||
                  !form.description.trim() ||
                  Number(form.totalAmount) <= 0 ||
                  Number(form.amountReceived || 0) >
                    Number(form.totalAmount) ||
                  (Number(form.amountReceived) > 0 &&
                    !form.financialAccountId)
                }
                className="bg-[#29251f] hover:bg-[#403a32]"
              >
                {createIncome.isPending ? "Saving..." : "Save income"}
              </Button>
            </div>
          </form>
        </div>
      </AppDrawer>
    </div>
  );
};

// --------------------------------------------------
// One manual income record: view, edit, add a payment
// --------------------------------------------------

const selectClass = "h-10 w-full rounded-md border bg-background px-3 text-sm";

const ManualIncomeDrawer = ({
  id,
  accounts,
  onClose,
}: {
  id: string;
  accounts: { id: string; name: string }[];
  onClose: () => void;
}) => {
  const { data: record, isLoading, isError } = useManualIncome(id);
  const update = useUpdateManualIncome();
  const addPayment = useAddManualIncomePayment();
  const [mode, setMode] = useState<"view" | "edit" | "pay">("view");
  const [draft, setDraft] = useState<Record<string, string>>({});

  const set = (key: string, value: string) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const done = () => setMode("view");

  const startEdit = (r: ManualIncomeRecord) => {
    update.reset();
    setDraft({
      customerName: r.customerName,
      customerEmail: r.customerEmail ?? "",
      customerPhone: r.customerPhone ?? "",
      serviceCategory: r.serviceCategory,
      description: r.description,
      totalAmount: String(r.totalAmount),
      incomeDate: r.incomeDate.slice(0, 10),
      notes: r.notes ?? "",
    });
    setMode("edit");
  };

  const startPayment = (r: ManualIncomeRecord) => {
    addPayment.reset();
    setDraft({
      amount: String(r.outstandingBalance),
      paidOn: new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Lagos",
      }).format(new Date()),
      paymentMethod: "cash",
      financialAccountId: "",
      reference: "",
    });
    setMode("pay");
  };

  const saveEdit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    update.mutate(
      {
        id,
        payload: {
          customerName: draft.customerName.trim(),
          customerEmail: draft.customerEmail.trim() || null,
          customerPhone: draft.customerPhone.trim() || null,
          serviceCategory: draft.serviceCategory as IncomeServiceCategory,
          description: draft.description.trim(),
          totalAmount: Number(draft.totalAmount),
          incomeDate: draft.incomeDate,
          notes: draft.notes.trim() || null,
        },
      },
      { onSuccess: done },
    );
  };

  const savePayment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    addPayment.mutate(
      {
        id,
        payload: {
          amount: Number(draft.amount),
          paidOn: draft.paidOn,
          paymentMethod: draft.paymentMethod as RecordPaymentMethod,
          financialAccountId: draft.financialAccountId,
          reference: draft.reference.trim() || null,
        },
      },
      { onSuccess: done },
    );
  };

  const input = (
    label: string,
    key: string,
    props: React.ComponentProps<"input"> = {},
  ) => (
    <label className="block space-y-2 text-sm">
      <span>{label}</span>
      <Input
        {...props}
        value={draft[key] ?? ""}
        onChange={(e) => set(key, e.target.value)}
      />
    </label>
  );

  const actions = (pending: boolean, error: Error | null) => (
    <>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error.message}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={done}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save"}
        </Button>
      </div>
    </>
  );

  return (
    <AppDrawer
      open={!!id}
      onOpenChange={(open: boolean) => {
        if (!open) onClose();
      }}
      title="Manual income"
      width="w-[90%]! sm:max-w-[560px]!"
    >
      <div className="space-y-5 p-5">
        {isLoading ? (
          <p className="text-sm">Loading...</p>
        ) : isError || !record ? (
          <p className="text-sm text-red-600">Unable to load this record.</p>
        ) : mode === "edit" ? (
          <form onSubmit={saveEdit} className="space-y-4">
            {input("Customer name", "customerName", { required: true })}
            {input("Email", "customerEmail", { type: "email" })}
            {input("Phone", "customerPhone", { type: "tel" })}
            <label className="block space-y-2 text-sm">
              <span>Service category</span>
              <select
                className={selectClass}
                value={draft.serviceCategory}
                onChange={(e) => set("serviceCategory", e.target.value)}
              >
                {SERVICES.map((service) => (
                  <option key={service} value={service}>
                    {formatLabel(service)}
                  </option>
                ))}
              </select>
            </label>
            {input("Description", "description", { required: true })}
            {input("Total amount", "totalAmount", {
              type: "number",
              required: true,
              step: "0.01",
              min: Number(record.amountReceived) || 0.01,
            })}
            {input("Income date", "incomeDate", {
              type: "date",
              required: true,
            })}
            {input("Notes", "notes")}
            {actions(update.isPending, update.error)}
          </form>
        ) : mode === "pay" ? (
          <form onSubmit={savePayment} className="space-y-4">
            {input("Amount", "amount", {
              type: "number",
              required: true,
              step: "0.01",
              min: 0.01,
              max: Number(record.outstandingBalance),
            })}
            {input("Payment date", "paidOn", { type: "date", required: true })}
            <label className="block space-y-2 text-sm">
              <span>Payment method</span>
              <select
                className={selectClass}
                value={draft.paymentMethod}
                onChange={(e) => set("paymentMethod", e.target.value)}
              >
                {METHODS.map((method) => (
                  <option key={method} value={method}>
                    {formatLabel(method)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-2 text-sm">
              <span>Financial account</span>
              <select
                required
                className={selectClass}
                value={draft.financialAccountId}
                onChange={(e) => set("financialAccountId", e.target.value)}
              >
                <option value="">Select account</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
            </label>
            {input("Reference", "reference")}
            {actions(addPayment.isPending, addPayment.error)}
          </form>
        ) : (
          <>
            <div>
              <p className="text-lg font-semibold">{record.customerName}</p>
              <p className="text-sm text-[#887a6d]">{record.description}</p>
              <p className="mt-1 text-xs text-[#887a6d]">
                {formatLabel(record.serviceCategory)} ·{" "}
                {formatDate(record.incomeDate)} · {formatLabel(record.status)}
              </p>
              <p className="mt-1 text-xs text-[#887a6d]">
                {[record.customerEmail, record.customerPhone]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {record.notes && <p className="mt-2 text-sm">{record.notes}</p>}
            </div>

            <div className="grid grid-cols-3 gap-3 text-sm">
              {[
                ["Total", record.totalAmount],
                ["Received", record.amountReceived],
                ["Outstanding", record.outstandingBalance],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg border p-3">
                  <p className="text-xs text-[#887a6d]">{label}</p>
                  <p className="font-semibold">{formatMoney(value)}</p>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold">Payments</h3>
              {record.payments.length === 0 && (
                <p className="text-sm text-[#887a6d]">No payments yet.</p>
              )}
              {record.payments.map((payment) => (
                <div key={payment.id} className="rounded-lg border p-3 text-sm">
                  <p className="font-medium">{formatMoney(payment.amount)}</p>
                  <p className="text-xs text-[#887a6d]">
                    {formatDate(payment.paidOn)} ·{" "}
                    {formatLabel(payment.paymentMethod)}
                    {payment.reference && ` · ${payment.reference}`}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => startEdit(record)}>
                Edit
              </Button>
              {Number(record.outstandingBalance) > 0 && (
                <Button onClick={() => startPayment(record)}>
                  Add payment
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </AppDrawer>
  );
};

export default Income;