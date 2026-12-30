
import { useMemo, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  Download,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";

import {
  useBookkeepingReport,
  type BookkeepingReportName,
  type DateRange,
} from "@/api/requests/book-keeping";
import { Button } from "@/components/ui/button";
import DateRangeFilter from "@/components/shared/book-keeping/DateRangeFilter";
import {
  LedgerTable,
  PageTitle,
} from "@/components/shared/book-keeping/Ledger";
import { formatDate, getDefaultDateRange } from "@/utils/book-keeping/dates";
import { formatLabel, formatMoney } from "@/utils/book-keeping/formatters";

// const REPORTS: BookkeepingReportName[] = [
//   "profit-and-loss",
//   "income",
//   "expenses",
//   "monthly",
//   "yearly",
//   "income-by-service",
//   "expenses-by-category",
//   "payment-methods",
//   "refunds",
//   "outstanding-bookings",
//   "budget-performance",
//   "service-profitability",
// ];

const REPORT_GROUPS = [
  {
    label: "Financial overview",
    reports: ["profit-and-loss", "monthly", "yearly"] as BookkeepingReportName[],
  },
  {
    label: "Income & expenses",
    reports: [
      "income",
      "expenses",
      "income-by-service",
      "expenses-by-category",
    ] as BookkeepingReportName[],
  },
  {
    label: "Performance",
    reports: [
      "payment-methods",
      "refunds",
      "outstanding-bookings",
      "budget-performance",
      "service-profitability",
    ] as BookkeepingReportName[],
  },
];

type Row = Record<string, unknown>;

const MONEY =
  /amount|income|expense|refunds|fees|profit|total|received|outstanding|contribution|balance|spent|remaining|budget|paid/i;

const title = (key: string) =>
  formatLabel(key.replace(/([a-z])([A-Z])/g, "$1_$2").replace(/-/g, "_"));

const isMoney = (key: string, value: unknown) =>
  MONEY.test(key) &&
  !/date|id$|by$|status|count|percentage/i.test(key) &&
  value !== null &&
  value !== "" &&
  !Number.isNaN(Number(value));

const numericValue = (value: unknown) => {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const show = (key: string, value: unknown) => {
  if (value === null || value === undefined || value === "") return "—";
  if (isMoney(key, value)) return formatMoney(Number(value));
  if (/date$|At$|paidOn/.test(key)) return formatDate(String(value));
  if (/status|type|method|category$/i.test(key))
    return formatLabel(String(value));
  return String(value);
};

const getRows = (data: unknown): Row[] => {
  if (!data || typeof data !== "object") return [];

  if ("items" in data && Array.isArray(data.items)) {
    return data.items as Row[];
  }

  return Object.entries(data)
    .filter(([key]) => key !== "range")
    .map(([key, value]) => ({ line: title(key), amount: value }));
};

const getReportTotal = (
  data: unknown,
  type: "income" | "expense",
): number => {
  const rows = getRows(data);

  const patterns =
    type === "income"
      ? /^(total)?(income|received|revenue|amount|totalAmount)$/i
      : /^(total)?(expense|spent|amount|totalAmount)$/i;

  return rows.reduce((sum, row) => {
    const key = Object.keys(row).find(
      (field) =>
        patterns.test(field) &&
        !/balance|outstanding|paid|percentage|count/i.test(field),
    );

    return sum + (key ? (numericValue(row[key]) ?? 0) : 0);
  }, 0);
};

const downloadCsv = (name: string, keys: string[], rows: Row[]) => {
  const cell = (value: unknown) => {
    let text = String(value ?? "");
    if (/^[=+@]|^-(?!\d)/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };

  const csv = [
    keys.map((key) => cell(title(key))).join(","),
    ...rows.map((row) => keys.map((key) => cell(row[key])).join(",")),
  ].join("\n");

  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};

const Reports = () => {
  const [name, setName] =
    useState<BookkeepingReportName>("profit-and-loss");
  const [range, setRange] = useState<DateRange>(getDefaultDateRange);

  const { data, isLoading, isError } = useBookkeepingReport(name, range);
  const incomeReport = useBookkeepingReport("income", range);
  const expenseReport = useBookkeepingReport("expenses", range);

  const rows = useMemo(() => getRows(data), [data]);

  const keys = Object.keys(rows[0] ?? {}).filter(
    (key) =>
      !/(^id$|Id$|idempotency|By$|Url$)/.test(key) &&
      (rows[0]?.[key] === null || typeof rows[0]?.[key] !== "object"),
  );

  const incomeRows = useMemo(
    () => getRows(incomeReport.data),
    [incomeReport.data],
  );

  const expenseRows = useMemo(
    () => getRows(expenseReport.data),
    [expenseReport.data],
  );

  const incomeTotal = useMemo(
    () => getReportTotal(incomeReport.data, "income"),
    [incomeReport.data],
  );

  const expenseTotal = useMemo(
    () => getReportTotal(expenseReport.data, "expense"),
    [expenseReport.data],
  );

  const profit = incomeTotal - expenseTotal;
  const financialLoading = incomeReport.isLoading || expenseReport.isLoading;

  const getBreakdown = (
    items: Row[],
    type: "income" | "expense",
  ) => {
    const pattern =
      type === "income"
        ? /^(total)?(income|received|revenue|amount|totalAmount)$/i
        : /^(total)?(expense|spent|amount|totalAmount)$/i;

    return items
      .map((row, index) => {
        const amountKey = Object.keys(row).find(
          (key) =>
            pattern.test(key) &&
            !/balance|outstanding|paid|percentage|count/i.test(key),
        );

        const labelKey = Object.keys(row).find(
          (key) =>
            /^(name|label|category|service|method|type|line)$/i.test(key),
        );

        return {
          label: labelKey
            ? String(row[labelKey])
            : `Entry ${index + 1}`,
          amount: amountKey ? numericValue(row[amountKey]) : null,
        };
      })
      .filter(
        (item): item is { label: string; amount: number } =>
          item.amount !== null && item.amount > 0,
      )
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 6);
  };

  const incomeBreakdown = getBreakdown(incomeRows, "income");
  const expenseBreakdown = getBreakdown(expenseRows, "expense");

  const selectedReport = title(name);
  const rangeLabel =
    range.from && range.to
      ? `${formatDate(range.from)} – ${formatDate(range.to)}`
      : "Selected reporting period";

  const BreakdownCard = ({
    heading,
    description,
    items,
    color,
    total,
    background,
  }: {
    heading: string;
    description: string;
    items: { label: string; amount: number }[];
    color: string;
    total: number;
    background: string;
  }) => {
    const max = Math.max(...items.map((item) => item.amount), 1);

    return (
      <section className={`rounded-xl border p-5 ${background}`}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold">{heading}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {description}
            </p>
          </div>
          <BarChart3 className={`h-5 w-5 ${color}`} />
        </div>

        {items.length ? (
          <div className="mt-6 space-y-5">
            {items.map((item, index) => (
              <div key={`${item.label}-${index}`} className="space-y-2">
                <div className="flex justify-between gap-3 text-sm">
                  <span className="truncate font-medium">{item.label}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {formatMoney(item.amount)}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-background/80">
                  <div
                    className={`h-full rounded-full ${color.replace("text-", "bg-")}`}
                    style={{
                      width: `${Math.max((item.amount / max) * 100, 2)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">
            No breakdown available for this period.
          </div>
        )}

        <div className="mt-6 border-t pt-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-muted-foreground">
              Report total
            </span>
            <span className={`text-lg font-semibold tabular-nums ${color}`}>
              {formatMoney(total)}
            </span>
          </div>
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-7">
      <PageTitle
        title="Reports"
        subtitle="Understand your studio's financial performance, trends and activity."
        action={
          <Button
            variant="outline"
            disabled={!rows.length}
            onClick={() => downloadCsv(name, keys, rows)}
            className="gap-2"
          >
            <Download className="h-4 w-4" />
            Export report
          </Button>
        }
      />

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-muted p-2.5">
            <CalendarDays className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <p className="font-medium">Reporting period</p>
            <p className="mt-1 text-sm text-muted-foreground">{rangeLabel}</p>
          </div>
        </div>

        <DateRangeFilter
          value={range}
          onChange={setRange}
          bookkeepingStartDate={data?.range.bookkeepingStartDate}
        />
      </div>

      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Financial analytics
        </p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">
          Financial performance
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Compare your income, expenses and overall performance for this period.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-900 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
              Total income
            </span>
            <div className="rounded-lg bg-emerald-100 p-2 dark:bg-emerald-900/50">
              <TrendingUp className="h-5 w-5 text-emerald-700 dark:text-emerald-300" />
            </div>
          </div>
          <p className="mt-5 text-2xl font-semibold tabular-nums text-emerald-900 dark:text-emerald-200">
            {financialLoading ? "—" : formatMoney(incomeTotal)}
          </p>
          <p className="mt-2 text-xs text-emerald-800/70 dark:text-emerald-300/70">
            Income recorded during this period
          </p>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50/70 p-5 dark:border-red-900 dark:bg-red-950/20">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-red-800 dark:text-red-300">
              Total expenses
            </span>
            <div className="rounded-lg bg-red-100 p-2 dark:bg-red-900/50">
              <TrendingDown className="h-5 w-5 text-red-700 dark:text-red-300" />
            </div>
          </div>
          <p className="mt-5 text-2xl font-semibold tabular-nums text-red-900 dark:text-red-200">
            {financialLoading ? "—" : formatMoney(expenseTotal)}
          </p>
          <p className="mt-2 text-xs text-red-800/70 dark:text-red-300/70">
            Expenses recorded during this period
          </p>
        </div>

        <div className={`rounded-xl border p-5 ${
          profit >= 0
            ? "border-[#d8ad91] bg-[#f7f0e8] dark:bg-[#29251f]"
            : "border-red-200 bg-red-50/70 dark:border-red-900 dark:bg-red-950/20"
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">
              {profit >= 0 ? "Net profit" : "Net loss"}
            </span>
            <div className="rounded-lg bg-white/70 p-2 dark:bg-black/20">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
          <p className={`mt-5 text-2xl font-semibold tabular-nums ${
            profit >= 0
              ? "text-emerald-700 dark:text-emerald-300"
              : "text-red-700 dark:text-red-300"
          }`}>
            {financialLoading ? "—" : formatMoney(Math.abs(profit))}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            {financialLoading
              ? "Calculating performance..."
              : profit >= 0
                ? "Income is higher than expenses"
                : "Expenses are higher than income"}
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <BreakdownCard
          heading="Income breakdown"
          description="Where your studio's income comes from."
          items={incomeBreakdown}
          color="text-emerald-700"
          total={incomeTotal}
          background="bg-[#f7f0e8]/60 dark:bg-emerald-950/10"
        />

        <BreakdownCard
          heading="Expense breakdown"
          description="Where your studio's money is being spent."
          items={expenseBreakdown}
          color="text-red-700"
          total={expenseTotal}
          background="bg-red-50/40 dark:bg-red-950/10"
        />
      </div>

      <section className="space-y-4">
        <div>
          <h3 className="font-semibold">Explore financial reports</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose a report to explore a specific area of your studio's finances.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {REPORT_GROUPS.map((group, groupIndex) => (
            <div
              key={group.label}
              className={`rounded-xl border p-4 ${
                groupIndex === 1
                  ? "bg-[#f7f0e8]/70 dark:bg-muted/20"
                  : "bg-card"
              }`}
            >
              <p className="mb-3 text-sm font-semibold">{group.label}</p>
              <div className="space-y-1">
                {group.reports.map((report) => {
                  const active = name === report;

                  return (
                    <button
                      key={report}
                      type="button"
                      onClick={() => setName(report)}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                        active
                          ? "bg-[#29251f] font-medium text-white"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <span>{title(report)}</span>
                      {active && (
                        <span className="h-1.5 w-1.5 rounded-full bg-white" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Detailed data
            </p>
            <h3 className="mt-1 text-lg font-semibold">{selectedReport}</h3>
            <p className="text-sm text-muted-foreground">
              Individual entries included in this report.
            </p>
          </div>
          <span className="text-sm text-muted-foreground">
            {rows.length.toLocaleString()}{" "}
            {rows.length === 1 ? "record" : "records"}
          </span>
        </div>

        <LedgerTable
          rows={rows}
          rowKey={(_, index) => String(index)}
          loading={isLoading}
          failed={isError}
          empty="Nothing to report for this period."
          columns={keys.map((key) => ({
            header: title(key),
            right: isMoney(key, rows[0]?.[key]),
            cell: (row: Row) => show(key, row[key]),
          }))}
        />
      </section>
    </div>
  );
};

export default Reports;
