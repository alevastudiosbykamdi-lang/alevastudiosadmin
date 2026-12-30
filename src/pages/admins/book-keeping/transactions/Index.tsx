import { useState } from "react";

import {
  useBookkeepingOverview,
  useBookkeepingTransactions,
  useFinancialAccounts,
  type DateRange,
  type TransactionRecord,
} from "@/api/requests/book-keeping";

import { Button } from "@/components/ui/button";

import { AppDrawer } from "@/components/shared/drawer/DataDrawer";
import { SearchInput } from "@/components/shared/inputs/SearchInput";
import { SkeletonTable } from "@/components/shared/skeleton";
import EmptyState from "@/components/shared/EmptyState";
import EmptySearch from "@/components/shared/EmptySearch";
import ErrorState from "@/components/shared/ErrorState";
import DateRangeFilter from "@/components/shared/book-keeping/DateRangeFilter";

import { formatDate, getDefaultDateRange } from "@/utils/book-keeping/dates";
import { formatLabel, formatMoney } from "@/utils/book-keeping/formatters";

const PAGE_SIZE = 20;

const TABS = [
  { value: "", label: "All entries" },
  { value: "income", label: "Income" },
  { value: "expense", label: "Expenses" },
  { value: "refund", label: "Refunds" },
  { value: "paystack_fee", label: "Paystack fees" },
];

// Which side of the ledger an entry belongs on. Anything else (such as a
// transfer between accounts) is neither income nor expense.
const sideOf = (row: TransactionRecord) => {
  if (row.transactionType === "income") return "in";
  if (["expense", "refund", "paystack_fee"].includes(row.transactionType)) {
    return "out";
  }
  return "none";
};

const sum = (rows: TransactionRecord[], side: "in" | "out") =>
  rows
    .filter((row) => sideOf(row) === side)
    .reduce((total, row) => total + Number(row.amount), 0);

const Transactions = () => {
  const [range, setRange] = useState<DateRange>(getDefaultDateRange);
  const [type, setType] = useState("");
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<TransactionRecord | null>(null);

  const query = useBookkeepingTransactions(
    range,
    type || undefined,
    PAGE_SIZE,
    page * PAGE_SIZE,
  );
  // Overview gives totals for the whole period, not just the visible page.
  const overview = useBookkeepingOverview(range).data;
  const accounts = useFinancialAccounts().data ?? [];

  const items = query.data?.items ?? [];
  const total = query.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const accountName = (id: string | null) =>
    accounts.find((account) => account.id === id)?.name ?? "—";

  const accountText = (row: TransactionRecord) =>
    row.fromAccountId || row.toAccountId
      ? `${accountName(row.fromAccountId)} → ${accountName(row.toAccountId)}`
      : accountName(row.financialAccountId);

  const term = search.trim().toLowerCase();
  const rows = items.filter((row) =>
    [row.description, row.transactionId, row.paymentMethod, accountText(row)]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(term)),
  );

  // The statement covers the whole period, taken from the overview totals.
  const statement = overview
    ? [
        { label: "Income", value: overview.totalReceived, sign: "" },
        { label: "Less: expenses", value: overview.totalExpensesPaid, sign: "−" },
        { label: "Less: refunds", value: overview.refundsPaid, sign: "−" },
        { label: "Less: Paystack fees", value: overview.paystackFees, sign: "−" },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[#29251f]">
          Transactions
        </h1>
        <p className="text-sm text-muted-foreground">
          Ledger of all income and expenses.
        </p>
      </div>

      <DateRangeFilter
        value={range}
        onChange={(next: DateRange) => {
          setRange(next);
          setPage(0);
        }}
        bookkeepingStartDate={overview?.range.bookkeepingStartDate}
      />

      {overview && (
        <section className="max-w-md border border-[#e5dacd] bg-black text-white p-5 text-sm">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#887a6d]">
            Statement for this period
          </h2>
          <dl className="space-y-2 tabular-nums">
            {statement.map((line) => (
              <div key={line.label} className="flex justify-between gap-4">
                <dt>{line.label}</dt>
                <dd>
                  {line.sign}
                  {formatMoney(line.value)}
                </dd>
              </div>
            ))}
            <div className="flex justify-between gap-4 border-t-4 border-double border-[#29251f] pt-2 text-base font-semibold">
              <dt>{Number(overview.netProfit) < 0 ? "Net loss" : "Net profit"}</dt>
              <dd
                className={
                  Number(overview.netProfit) < 0
                    ? "text-red-700"
                    : "text-green-700"
                }
              >
                {formatMoney(overview.netProfit)}
              </dd>
            </div>
          </dl>
        </section>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => (
            <Button
              key={tab.value}
              size="sm"
              variant={type === tab.value ? "default" : "outline"}
              onClick={() => {
                setType(tab.value);
                setPage(0);
              }}
            >
              {tab.label}
            </Button>
          ))}
        </div>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search this page..."
        />
      </div>

      {query.isLoading ? (
        <SkeletonTable />
      ) : query.isError ? (
        <ErrorState />
      ) : items.length === 0 ? (
        <EmptyState text="No transactions found for this period." />
      ) : (
        <>
          {rows.length === 0 ? (
            <EmptySearch text="No entries on this page match your search." />
          ) : (
            <div className="overflow-x-auto border border-[#e5dacd] bg-white/30">
              <table className="w-full min-w-[680px] text-sm">
                <thead className="border-b-2 border-[#29251f] text-xs uppercase tracking-wider text-[#887a6d]">
                  <tr>
                    <th className="p-3 text-left">Date</th>
                    <th className="p-3 text-left">Particulars</th>
                    <th className="p-3 text-left">Category</th>
                    <th className="border-l border-[#e5dacd] p-3 text-right">
                      Income
                    </th>
                    <th className="border-l border-[#e5dacd] p-3 text-right">
                      Expense
                    </th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {rows.map((row) => (
                    <tr
                      key={row.transactionId}
                      className="border-b border-[#e5dacd] hover:bg-[#f7f0e8]/60"
                    >
                      <td className="whitespace-nowrap p-3">
                        {formatDate(row.transactionDate)}
                      </td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => setSelected(row)}
                          className="text-left font-medium hover:underline"
                        >
                          {row.description}
                        </button>
                        <p className="text-xs text-muted-foreground">
                          {accountText(row)}
                        </p>
                      </td>
                      <td className="p-3">
                        {formatLabel(row.transactionType)}
                        {sideOf(row) === "none" && (
                          <span className="block text-xs text-muted-foreground">
                            {formatMoney(row.amount)} moved
                          </span>
                        )}
                      </td>
                      <td className="border-l border-[#e5dacd] p-3 text-right font-medium text-green-700">
                        {sideOf(row) === "in" ? formatMoney(row.amount) : ""}
                      </td>
                      <td className="border-l border-[#e5dacd] p-3 text-right font-medium text-red-700">
                        {sideOf(row) === "out" ? formatMoney(row.amount) : ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t-2 border-[#29251f] font-semibold tabular-nums">
                  <tr>
                    <td colSpan={3} className="p-3">
                      Total of entries shown
                    </td>
                    <td className="border-l border-[#e5dacd] p-3 text-right text-green-700">
                      {formatMoney(sum(rows, "in"))}
                    </td>
                    <td className="border-l border-[#e5dacd] p-3 text-right text-red-700">
                      {formatMoney(sum(rows, "out"))}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              Page {page + 1} of {pageCount} · {total} entries
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page + 1 >= pageCount}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}

      <AppDrawer
        open={!!selected}
        onOpenChange={(open: boolean) => {
          if (!open) setSelected(null);
        }}
        title="Transaction Details"
        width="w-[90%]! sm:max-w-[560px]!"
      >
        {selected && (
          <dl className="space-y-3 text-sm">
            {[
              ["Amount", formatMoney(selected.amount)],
              ["Description", selected.description],
              ["Date", formatDate(selected.transactionDate)],
              ["Type", formatLabel(selected.transactionType)],
              ["Direction", formatLabel(selected.direction)],
              [
                "Payment method",
                selected.paymentMethod
                  ? formatLabel(selected.paymentMethod)
                  : "—",
              ],
              ["Account", accountText(selected)],
              ["Source", formatLabel(selected.sourceType)],
              ["Booking", selected.bookingId ?? "—"],
              ["Transaction ID", selected.transactionId],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="break-all text-right">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </AppDrawer>

    </div>
  );
};

export default Transactions;