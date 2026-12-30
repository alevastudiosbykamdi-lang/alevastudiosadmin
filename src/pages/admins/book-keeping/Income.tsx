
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

import { useClientPagination } from "@/hooks/useClientPagination";

import {
  useBookkeepingIncome,
  useBookingIncome,
  useFinancialAccounts,
  useCreateManualIncome,
  type IncomeTransaction,
  type BookingIncomeRecord,
  type CreateManualIncomePayload,
} from "@/api/requests/book-keeping";

// --------------------------------------------------
// Types
// --------------------------------------------------

type IncomeRow = Omit<IncomeTransaction, "amount"> & {
  transaction_id: string;
  amount: number | string;
  booking_id?: string | null;
  booking_type?: string | null;
  description?: string | null;
  payment_method?: string | null;
  transaction_date?: string | null;
  financial_account_id?: string | null;
  source_type?: string | null;
};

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

const incomeColumns: ColumnDef<IncomeRow>[] = [
  {
    accessorKey: "description",
    header: "Description",
    cell: ({ row }) => (
      <div className="max-w-[280px]">
        <p className="truncate font-medium">
          {row.original.description || "Income"}
        </p>
        <p className="mt-0.5 truncate text-[11px] text-[#78716C]">
          {row.original.transaction_id}
        </p>
      </div>
    ),
  },
  {
    accessorKey: "transaction_date",
    header: "Date",
    cell: ({ row }) => formatDate(row.original.transaction_date),
  },
  {
    accessorKey: "booking_type",
    header: "Service",
    cell: ({ row }) => (
      <span className="capitalize">
        {formatLabel(row.original.booking_type)}
      </span>
    ),
  },
  {
    accessorKey: "payment_method",
    header: "Payment method",
    cell: ({ row }) => (
      <span className="capitalize">
        {formatLabel(row.original.payment_method)}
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
          {row.original.customerName || "Customer"}
        </p>
        <p className="mt-0.5 text-[11px] text-[#78716C]">
          {row.original.bookingReference || row.original.bookingId}
        </p>
      </div>
    ),
  },
  {
    accessorKey: "serviceCategory",
    header: "Service",
    cell: ({ row }) => (
      <span className="capitalize">
        {formatLabel(row.original.booking_type)}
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

  const {
    data: incomeData,
    isLoading: incomeLoading,
    isError: incomeError,
  } = useBookkeepingIncome();

  const {
    data: bookingData,
    isLoading: bookingLoading,
    isError: bookingError,
  } = useBookingIncome();

  const { data: accountsData } = useFinancialAccounts();
  const createIncome = useCreateManualIncome();

  const transactions = (incomeData?.items ?? []) as IncomeRow[];
  const bookings = bookingData?.items ?? [];
  const accounts = accountsData ?? [];

  // ------------------------------------------------
  // Transaction categories
  // ------------------------------------------------

  const manualTransactions = transactions.filter(
    (transaction) =>
      transaction.source_type === "manual_income_payment",
  );

  // const bookingTransactions = transactions.filter(
  //   (transaction) =>
  //     transaction.source_type !== "manual_income_payment",
  // );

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

  const filterTransactions = (items: IncomeRow[]) => {
    const query = search.toLowerCase().trim();

    if (!query) return items;

    return items.filter((transaction) =>
      [
        transaction.description,
        transaction.transaction_id,
        transaction.booking_type,
        transaction.payment_method,
        transaction.booking_id,
        transaction.financial_account_id,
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
      booking.customerName,
      booking.bookingReference,
      booking.bookingId,
      booking.serviceCategory,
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
    serviceCategory: "other",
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
      serviceCategory: "other",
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
          }
        : {}),
    };

    createIncome.mutate(payload, {
      onSuccess: () => {
        setDrawerOpen(false);
        resetForm();
      },
    });
  };

  // ------------------------------------------------
  // Loading and error states
  // ------------------------------------------------

  if (incomeLoading || bookingLoading) {
    return <SkeletonTable />;
  }

  if (incomeError || bookingError) {
    return <ErrorState />;
  }

  // ------------------------------------------------
  // Render
  // ------------------------------------------------

  return (
    <div className="mt-14 space-y-6">
      <PageHeader title="Income" />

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
              page={manualPage}
              pageCount={manualPageCount}
              onPageChange={handleManualPageChange}
            />
          )}
        </TabsContent>
      </Tabs>

      {/* Manual income drawer */}
      <AppDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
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
                    <SelectItem value="photography">Photography</SelectItem>
                    <SelectItem value="makeup">Makeup</SelectItem>
                    <SelectItem value="videography">Videography</SelectItem>
                    <SelectItem value="rentals">Rentals</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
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

export default Income;
