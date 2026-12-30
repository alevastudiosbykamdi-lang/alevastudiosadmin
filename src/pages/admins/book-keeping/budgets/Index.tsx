
import { useMemo, useState } from "react";
import {
  AlertCircle,
  CircleDollarSign,
  ClipboardList,
  Pencil,
  Plus,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";

import {
  useBookkeepingBudgets,
  useCreateBudget,
  useExpenseCategories,
  useUpdateBudget,
  type BudgetPerformance,
  type BudgetPeriodType,
  type DateRange,
} from "@/api/requests/book-keeping";

import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import DateRangeFilter from "@/components/shared/book-keeping/DateRangeFilter";
import {
  FormDrawer,
  LedgerTable,
  PageTitle,
  today,
  type Field,
} from "@/components/shared/book-keeping/Ledger";

import { formatDate, getDefaultDateRange } from "@/utils/book-keeping/dates";
import { formatLabel, formatMoney } from "@/utils/book-keeping/formatters";

const pad = (value: number) => String(value).padStart(2, "0");

const thisYear = Number(today().slice(0, 4));

const YEARS = [-1, 0, 1, 2].map((offset) =>
  String(thisYear + offset),
);

const MONTHS = YEARS.flatMap((year) =>
  Array.from({ length: 12 }, (_, i) => `${year}-${pad(i + 1)}`),
);

const monthLabel = (value: string) =>
  new Date(`${value}-01T12:00:00`).toLocaleDateString("en-NG", {
    month: "long",
    year: "numeric",
  });

const periodDates = (values: Record<string, string>) => {
  if (values.periodType === "monthly") {
    const [year, month] = values.month.split("-").map(Number);
    const lastDay = new Date(year, month, 0).getDate();

    return {
      startDate: `${values.month}-01`,
      endDate: `${values.month}-${pad(lastDay)}`,
    };
  }

  if (values.periodType === "yearly") {
    return {
      startDate: `${values.year}-01-01`,
      endDate: `${values.year}-12-31`,
    };
  }

  return {
    startDate: values.startDate,
    endDate: values.endDate,
  };
};

const Budgets = () => {
  const [range, setRange] = useState<DateRange>(getDefaultDateRange);
  const { data = [], isLoading, isError } = useBookkeepingBudgets(range);

  const categories = useExpenseCategories().data ?? [];
  const create = useCreateBudget();
  const update = useUpdateBudget();

  const [editing, setEditing] = useState<BudgetPerformance | "new" | null>(null);
  const [dateErrorOpen, setDateErrorOpen] = useState(false);

  const current = editing && editing !== "new" ? editing : null;

  const open = (budget: BudgetPerformance | "new") => {
    create.reset();
    update.reset();
    setEditing(budget);
  };

  const totalBudget = data.reduce(
    (sum, budget) => sum + Number(budget.amount || 0),
    0,
  );

  const totalSpent = data.reduce(
    (sum, budget) => sum + Number(budget.actualSpent || 0),
    0,
  );

  const totalRemaining = data.reduce(
    (sum, budget) => sum + Number(budget.remaining || 0),
    0,
  );

  const totalOverBudget = data.reduce(
    (sum, budget) => sum + Number(budget.overBudget || 0),
    0,
  );

  const budgetUsage =
    totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  const overBudgetCount = data.filter(
    (budget) => Number(budget.overBudget) > 0,
  ).length;

  const summaryCards = [
    {
      title: "Total budget",
      value: formatMoney(totalBudget),
      detail: `${data.length} budgets in this period`,
      icon: Wallet,
      background: "bg-[#f7f0e8]",
      iconBackground: "bg-white",
    },
    {
      title: "Actual spending",
      value: formatMoney(totalSpent),
      detail: `${Math.round(budgetUsage)}% of total budget`,
      icon: CircleDollarSign,
      background: "bg-white",
      iconBackground: "bg-[#f7f0e8]",
    },
    {
      title: "Remaining budget",
      value: formatMoney(totalRemaining),
      detail: "Combined remaining balances",
      icon: TrendingDown,
      background: "bg-[#f0f5ef]",
      iconBackground: "bg-white",
    },
    {
      title: "Over budget",
      value: formatMoney(totalOverBudget),
      detail: `${overBudgetCount} budgets exceeding their limits`,
      icon: AlertCircle,
      background: "bg-[#fbefed]",
      iconBackground: "bg-white",
    },
  ];

  const fields: Field[] = [
    { name: "name", label: "Budget name", required: true },
    {
      name: "categoryId",
      label: "Category",
      type: "select",
      required: true,
      options: categories
        .filter((category) => category.isActive || category.id === current?.categoryId)
        .map((category) => ({
          value: category.id,
          label: category.name,
        })),
    },
    {
      name: "amount",
      label: "Budget amount",
      type: "number",
      required: true,
    },
    {
      name: "periodType",
      label: "Period",
      type: "select",
      required: true,
      options: ["monthly", "yearly", "custom"].map((value) => ({
        value,
        label: formatLabel(value),
      })),
    },
    {
      name: "month",
      label: "Month",
      type: "select",
      required: true,
      showIf: (values) => values.periodType === "monthly",
      options: [...new Set([...MONTHS, current?.startDate.slice(0, 7)])]
        .filter((value): value is string => !!value)
        .sort()
        .map((value) => ({
          value,
          label: monthLabel(value),
        })),
    },
    {
      name: "year",
      label: "Year",
      type: "select",
      required: true,
      showIf: (values) => values.periodType === "yearly",
      options: [...new Set([...YEARS, current?.startDate.slice(0, 4)])]
        .filter((value): value is string => !!value)
        .sort()
        .map((value) => ({
          value,
          label: value,
        })),
    },
    {
      name: "startDate",
      label: "Start date",
      type: "date",
      required: true,
      showIf: (values) => values.periodType === "custom",
    },
    {
      name: "endDate",
      label: "End date",
      type: "date",
      required: true,
      showIf: (values) => values.periodType === "custom",
    },
    { name: "notes", label: "Notes" },
  ];

  const save = (values: Record<string, string>) => {
    const { startDate, endDate } = periodDates(values);

    if (!startDate || !endDate || endDate < startDate) {
      setDateErrorOpen(true);
      return;
    }

    const payload = {
      name: values.name,
      categoryId: values.categoryId,
      amount: Number(values.amount),
      periodType: values.periodType as BudgetPeriodType,
      startDate,
      endDate,
      notes: values.notes || null,
    };

    const options = {
      onSuccess: () => setEditing(null),
    };

    if (current) update.mutate({ id: current.id, payload }, options);
    else create.mutate(payload, options);
  };

  const sum = (key: "amount" | "actualSpent") =>
    formatMoney(
      data.reduce((total, budget) => total + Number(budget[key] || 0), 0),
    );

  const performance = useMemo(
    () =>
      [...data].sort(
        (a, b) =>
          Number(b.spendingPercentage) - Number(a.spendingPercentage),
      ),
    [data],
  );

  return (
    <div className="space-y-6">
      <PageTitle
        title="Budgets"
        subtitle="Plan spending, monitor expenses and keep business costs within their limits."
        action={
          <Button onClick={() => open("new")} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Budget
          </Button>
        }
      />

      <DateRangeFilter value={range} onChange={setRange} />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className={`border border-[#e5dacd] p-4 ${card.background}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-[#887a6d]">{card.title}</p>
                  <p className="mt-2 text-xl font-semibold tabular-nums text-[#29251f]">
                    {card.value}
                  </p>
                </div>
                <div className={`rounded-lg p-2.5 ${card.iconBackground}`}>
                  <Icon className="h-5 w-5 text-[#9b654b]" />
                </div>
              </div>
              <p className="mt-3 text-xs text-[#887a6d]">{card.detail}</p>
            </div>
          );
        })}
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="border border-[#e5dacd] bg-[#29251f] p-5 text-white">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wider text-white/60">
                Overall budget utilisation
              </p>
              <p className="mt-2 text-3xl font-semibold tabular-nums">
                {Math.round(budgetUsage)}%
              </p>
            </div>
            <TrendingUp className="h-7 w-7 text-[#d8ad91]" />
          </div>

          <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-white/15">
            <div
              className={`h-full rounded-full ${
                budgetUsage > 100 ? "bg-red-400" : "bg-[#d8ad91]"
              }`}
              style={{ width: `${Math.min(budgetUsage, 100)}%` }}
            />
          </div>

          <div className="mt-3 flex justify-between gap-3 text-xs text-white/60">
            <span>{formatMoney(totalSpent)} spent</span>
            <span>{formatMoney(totalBudget)} budgeted</span>
          </div>
        </div>

        <div className="border border-[#e5dacd] bg-[#f7f0e8] p-5">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-[#9b654b]" />
            <h2 className="font-semibold text-[#29251f]">
              Budget overview
            </h2>
          </div>

          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-[#887a6d]">Within budget</span>
              <strong className="text-green-700">
                {data.length - overBudgetCount}
              </strong>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#887a6d]">Over budget</span>
              <strong className="text-red-700">{overBudgetCount}</strong>
            </div>
            <div className="flex justify-between gap-3 border-t border-[#e5dacd] pt-3">
              <span className="text-[#887a6d]">Total budgets</span>
              <strong className="text-[#29251f]">{data.length}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-[#29251f]">
            Spending performance
          </h2>
          <p className="text-sm text-muted-foreground">
            Compare actual spending against each budget allocation.
          </p>
        </div>

        {isLoading ? (
          <div className="border border-[#e5dacd] bg-white p-5 text-sm text-muted-foreground">
            Loading budget performance...
          </div>
        ) : isError ? (
          <div className="border border-[#e5dacd] bg-white p-5 text-sm text-red-700">
            Unable to load budget performance.
          </div>
        ) : performance.length === 0 ? (
          <div className="border border-[#e5dacd] bg-white p-5 text-sm text-muted-foreground">
            No budgets available for this period.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {performance.map((budget, index) => {
              const percentage = Number(budget.spendingPercentage) || 0;
              const isOver = Number(budget.overBudget) > 0;

              return (
                <div
                  key={budget.id}
                  className={`border border-[#e5dacd] p-4 ${
                    index % 2 === 0 ? "bg-white" : "bg-[#f7f0e8]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-[#29251f]">
                        {budget.name}
                      </h3>
                      <p className="mt-1 text-xs text-[#887a6d]">
                        {budget.categoryName} · {formatLabel(budget.periodType)}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                        isOver
                          ? "bg-red-100 text-red-700"
                          : "bg-green-100 text-green-700"
                      }`}
                    >
                      {isOver ? "Over budget" : "Within budget"}
                    </span>
                  </div>

                  <div className="mt-5 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#887a6d]">Actual spent</p>
                      <p className="mt-1 text-lg font-semibold tabular-nums text-[#29251f]">
                        {formatMoney(budget.actualSpent)}
                      </p>
                    </div>
                    <p className="text-sm font-semibold tabular-nums text-[#887a6d]">
                      {Math.round(percentage)}%
                    </p>
                  </div>

                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#e8ded4]">
                    <div
                      className={`h-full rounded-full ${
                        isOver ? "bg-red-600" : "bg-green-600"
                      }`}
                      style={{ width: `${Math.min(Math.max(percentage, 0), 100)}%` }}
                    />
                  </div>

                  <div className="mt-3 flex justify-between gap-3 text-xs">
                    <span className="text-[#887a6d]">
                      Budget: {formatMoney(budget.amount)}
                    </span>
                    <span className={isOver ? "font-medium text-red-700" : "font-medium text-green-700"}>
                      {isOver
                        ? `${formatMoney(budget.overBudget)} over`
                        : `${formatMoney(budget.remaining)} left`}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#e5dacd] pt-3">
                    <p className="text-xs text-[#887a6d]">
                      {formatDate(budget.startDate)} – {formatDate(budget.endDate)}
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1.5"
                      onClick={() => open(budget)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-[#29251f]">
            Budget records
          </h2>
          <p className="text-sm text-muted-foreground">
            Full breakdown of planned and actual spending.
          </p>
        </div>

        <LedgerTable
          rows={data}
          rowKey={(budget) => budget.id}
          loading={isLoading}
          failed={isError}
          empty="No budgets for this period."
          columns={[
            {
              header: "Budget",
              cell: (budget) => (
                <>
                  <strong>{budget.name}</strong>
                  <span className="block text-xs text-muted-foreground">
                    {budget.categoryName} · {formatDate(budget.startDate)} to{" "}
                    {formatDate(budget.endDate)}
                  </span>
                </>
              ),
            },
            {
              header: "Budgeted",
              right: true,
              cell: (budget) => formatMoney(budget.amount),
            },
            {
              header: "Spent",
              right: true,
              cell: (budget) => (
                <span className="font-medium text-[#29251f]">
                  {formatMoney(budget.actualSpent)}
                </span>
              ),
            },
            {
              header: "Balance",
              right: true,
              cell: (budget) =>
                Number(budget.overBudget) > 0 ? (
                  <span className="text-red-700">
                    {formatMoney(budget.overBudget)} over
                  </span>
                ) : (
                  <span className="text-green-700">
                    {formatMoney(budget.remaining)} left
                  </span>
                ),
            },
            {
              header: "Used",
              right: true,
              cell: (budget) => {
                const percentage = Number(budget.spendingPercentage) || 0;

                return (
                  <span
                    className={
                      percentage > 100 ? "font-medium text-red-700" : ""
                    }
                  >
                    {Math.round(percentage)}%
                  </span>
                );
              },
            },
            {
              header: "Actions",
              right: true,
              cell: (budget) => (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => open(budget)}
                >
                  Edit
                </Button>
              ),
            },
          ]}
          footer={["Total", sum("amount"), sum("actualSpent"), "", "", ""]}
        />
      </section>

      <FormDrawer
        open={!!editing}
        title={current ? "Edit Budget" : "Add Budget"}
        fields={fields}
        initial={{
          name: current?.name ?? "",
          categoryId: current?.categoryId ?? "",
          amount: current ? String(current.amount) : "",
          periodType: current?.periodType ?? "monthly",
          month: current?.startDate.slice(0, 7) ?? today().slice(0, 7),
          year: current?.startDate.slice(0, 4) ?? today().slice(0, 4),
          startDate: current?.startDate.slice(0, 10) ?? today(),
          endDate: current?.endDate.slice(0, 10) ?? "",
          notes: current?.notes ?? "",
        }}
        onSubmit={save}
        onCancel={() => setEditing(null)}
        pending={create.isPending || update.isPending}
        error={create.error ?? update.error}
      />

      <AlertDialog open={dateErrorOpen} onOpenChange={setDateErrorOpen}>
        <AlertDialogContent className="max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Check your budget dates</AlertDialogTitle>
            <AlertDialogDescription>
              Please provide a valid start date and end date. The end date
              must be on or after the start date.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setDateErrorOpen(false)}>
              Okay
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Budgets;
