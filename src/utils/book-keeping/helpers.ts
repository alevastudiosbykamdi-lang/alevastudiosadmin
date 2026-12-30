
import type { DateRange } from "@/api/requests/book-keeping";
import { toChartNumber } from "./formatters";

export interface FinancialBreakdownItem {
  label: string;
  amount: number | string | null;
}

export interface PaymentMethodItem {
  payment_method: string;
  amount: number | string | null;
}

export interface RefundBreakdownItem {
  status: string;
  amount: number | string | null;
}

export const getDateRangeDays = (range: DateRange) => {
  const from = new Date(`${range.from}T00:00:00`);
  const to = new Date(`${range.to}T00:00:00`);

  if (
    Number.isNaN(from.getTime()) ||
    Number.isNaN(to.getTime()) ||
    from > to
  ) {
    return 0;
  }

  return Math.floor(
    (to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24),
  ) + 1;
};

export const getBreakdownTotal = (
  items: FinancialBreakdownItem[],
) =>
  items.reduce(
    (total, item) => total + toChartNumber(item.amount),
    0,
  );

export const getPaymentMethodTotal = (
  items: PaymentMethodItem[],
) =>
  items.reduce(
    (total, item) => total + toChartNumber(item.amount),
    0,
  );

export const getPaidRefundTotal = (
  items: RefundBreakdownItem[],
) =>
  items.reduce(
    (total, item) =>
      item.status === "paid"
        ? total + toChartNumber(item.amount)
        : total,
    0,
  );

export const getRefundStatusCounts = (
  items: RefundBreakdownItem[],
) =>
  items.reduce<Record<string, number>>((counts, item) => {
    counts[item.status] = (counts[item.status] ?? 0) + 1;
    return counts;
  }, {});

export const getMonthlyProfitSummary = (
  items: {
    income: number;
    expenses: number;
    refunds: number;
    paystackFees: number;
    profit: number;
  }[],
) =>
  items.reduce(
    (summary, item) => ({
      income: summary.income + item.income,
      expenses: summary.expenses + item.expenses,
      refunds: summary.refunds + item.refunds,
      paystackFees: summary.paystackFees + item.paystackFees,
      profit: summary.profit + item.profit,
    }),
    {
      income: 0,
      expenses: 0,
      refunds: 0,
      paystackFees: 0,
      profit: 0,
    },
  );
