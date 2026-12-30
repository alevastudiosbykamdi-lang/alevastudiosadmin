
import { useState } from "react";
import {
  Wallet,
  TrendingUp,
  ReceiptText,
  Clock3,
  CreditCard,
  RotateCcw,
} from "lucide-react";

import { useBookkeepingOverview } from "@/api/requests/book-keeping";
import type { DateRange } from "@/api/requests/book-keeping";

import {
  getDefaultDateRange,
  formatMonth,
} from "@/utils/book-keeping/dates";

import {
  formatMoney,
  formatLabel,
  formatPaymentMethod,
  formatStatus,
  toChartNumber,
} from "@/utils/book-keeping/formatters";

import { getMonthlyProfitSummary } from "@/utils/book-keeping/helpers";

import FinancialChart from "@/components/shared/book-keeping/Charts";
import SectionCard from "@/components/shared/book-keeping/SectionCard";
import DateRangeFilter from "@/components/shared/book-keeping/DateRangeFilter";
import SummaryGrid from "@/components/shared/book-keeping/SummaryGrid";

const Overview = () => {
  const [dateRange, setDateRange] = useState<DateRange>(
    getDefaultDateRange(),
  );

  const { data, isLoading, isError } = useBookkeepingOverview(dateRange);

  const overview = data;
  const bookkeepingStartDate = overview?.range.bookkeepingStartDate;

  const filter = (
    <DateRangeFilter
      value={dateRange}
      onChange={setDateRange}
      bookkeepingStartDate={bookkeepingStartDate}
    />
  );

  if (isLoading || isError || !overview) {
    return (
      <div className="space-y-6">
        {filter}

        {isLoading ? (
          <p className="text-sm text-[#887a6d]">
            Loading overview...
          </p>
        ) : (
          <p className="text-sm text-red-600">
            Unable to load bookkeeping overview.
          </p>
        )}
      </div>
    );
  }

  const {
    totalReceived,
    totalExpensesPaid,
    refundsPaid,
    netProfit,
    outstandingBookingBalances,
    paymentsAwaitingConfirmation,
    charts,
  } = overview;

  // Monthly financial data
  const monthlySummary = getMonthlyProfitSummary(charts.monthly);

  const monthlyData = charts.monthly.map((item) => ({
    month: formatMonth(item.month),
    income: toChartNumber(item.income),
    expenses: toChartNumber(item.expenses),
    refunds: toChartNumber(item.refunds),
    paystackFees: toChartNumber(item.paystackFees),
    profit: toChartNumber(item.profit),
  }));

  // Income by service
  const incomeByServiceData = charts.incomeByService.map((item) => ({
    service: formatLabel(item.label),
    amount: toChartNumber(item.amount),
  }));

  // Expenses by category
  const expensesByCategoryData = charts.expensesByCategory.map((item) => ({
    category: formatLabel(item.label),
    amount: toChartNumber(item.amount),
  }));

  // Payment methods
  const paymentMethodsData = charts.paymentMethods.map((item) => ({
    method: formatPaymentMethod(item.paymentMethod),
    amount: toChartNumber(item.amount),
  }));

  // Refund breakdown
  const refundsData = charts.refunds.map((item) => ({
    status: formatStatus(item.status),
    amount: toChartNumber(item.amount),
  }));

  const summaryItems = [
    {
      title: "Total Received",
      value: formatMoney(totalReceived),
      icon: Wallet,
      notes: "Payments received",
    },
    {
      title: "Expenses Paid",
      value: formatMoney(totalExpensesPaid),
      icon: ReceiptText,
      notes: "Expenses settled",
    },
    {
      title: "Net Profit",
      value: formatMoney(netProfit),
      icon: TrendingUp,
      notes: "After expenses, refunds and fees",
    },
    {
      title: "Outstanding Balances",
      value: formatMoney(outstandingBookingBalances),
      icon: Clock3,
      notes: "Unpaid booking balances",
    },
    {
      title: "Awaiting Confirmation",
      value: formatMoney(paymentsAwaitingConfirmation),
      icon: CreditCard,
      notes: "Payments pending confirmation",
    },
    {
      title: "Refunds Paid",
      value: formatMoney(refundsPaid),
      icon: RotateCcw,
      notes: "Refunds already paid",
    },
  ];

  return (
    <div className="space-y-6">
      {filter}

      <SummaryGrid items={summaryItems} columns={3} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <SectionCard
          title="Monthly Income & Expenses"
          notes="Compare income received with expenses paid."
        >
          <FinancialChart
            type="bar"
            data={monthlyData}
            xKey="month"
            series={[
              {
                dataKey: "income",
                label: "Income",
                color: "#9b654b",
              },
              {
                dataKey: "expenses",
                label: "Expenses",
                color: "#d8ad91",
              },
            ]}
          />
        </SectionCard>

        <SectionCard
          title="Monthly Profit"
          notes="Profit after expenses, refunds and Paystack fees."
        >
          <FinancialChart
            type="line"
            data={monthlyData}
            xKey="month"
            series={[
              {
                dataKey: "profit",
                label: "Profit",
                color: "#29251f",
              },
            ]}
          />
        </SectionCard>

        <SectionCard
          title="Income by Service"
          notes="Income received across your services."
        >
          <FinancialChart
            type="pie"
            data={incomeByServiceData}
            xKey="service"
            series={[
              {
                dataKey: "amount",
                label: "Income",
                color: "#9b654b",
              },
            ]}
            valueType="money"
          />
        </SectionCard>

        <SectionCard
          title="Expenses by Category"
          notes="Distribution of expenses paid by category."
        >
          <FinancialChart
            type="pie"
            data={expensesByCategoryData}
            xKey="category"
            series={[
              {
                dataKey: "amount",
                label: "Expenses",
                color: "#d8ad91",
              },
            ]}
            valueType="money"
          />
        </SectionCard>

        <SectionCard
          title="Payment Methods"
          notes="How payments were received."
        >
          <FinancialChart
            type="pie"
            data={paymentMethodsData}
            xKey="method"
            series={[
              {
                dataKey: "amount",
                label: "Payments",
                color: "#a58b72",
              },
            ]}
            valueType="money"
          />
        </SectionCard>

        <SectionCard
          title="Refund Breakdown"
          notes="Refund amounts grouped by status."
        >
          <FinancialChart
            type="bar"
            data={refundsData}
            xKey="status"
            series={[
              {
                dataKey: "amount",
                label: "Refunds",
                color: "#29251f",
              },
            ]}
            valueType="money"
          />
        </SectionCard>
      </div>

      <SectionCard
        title="Financial Summary"
        notes="Totals from the monthly financial data."
      >
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-5">
          <div>
            <p className="text-sm text-[#887a6d]">Income</p>
            <p className="mt-1 font-semibold text-[#29251f]">
              {formatMoney(monthlySummary.income)}
            </p>
          </div>

          <div>
            <p className="text-sm text-[#887a6d]">Expenses</p>
            <p className="mt-1 font-semibold text-[#29251f]">
              {formatMoney(monthlySummary.expenses)}
            </p>
          </div>

          <div>
            <p className="text-sm text-[#887a6d]">Refunds</p>
            <p className="mt-1 font-semibold text-[#29251f]">
              {formatMoney(monthlySummary.refunds)}
            </p>
          </div>

          <div>
            <p className="text-sm text-[#887a6d]">Paystack Fees</p>
            <p className="mt-1 font-semibold text-[#29251f]">
              {formatMoney(monthlySummary.paystackFees)}
            </p>
          </div>

          <div>
            <p className="text-sm text-[#887a6d]">Net Profit</p>
            <p className="mt-1 font-semibold text-[#29251f]">
              {formatMoney(monthlySummary.profit)}
            </p>
          </div>
        </div>
      </SectionCard>
    </div>
  );
};

export default Overview;
