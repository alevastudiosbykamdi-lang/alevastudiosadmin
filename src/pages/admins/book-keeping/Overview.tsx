"use client";

import { useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  CalendarDays,
  CircleDollarSign,
  CreditCard,
  Receipt,
  Wallet,
} from "lucide-react";




import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type DateRange, useBookkeepingOverview } from "@/api/requests/book-keeping";

const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const getToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const SummaryCard = ({
  title,
  value,
  icon: Icon,
}: {
  title: string;
  value: string;
  icon: React.ElementType;
}) => (
  <Card>
    <CardContent className="flex items-center justify-between p-5">
      <div className="space-y-1">
        <p className="text-sm text-muted-foreground">{title}</p>
        <p className="text-xl font-semibold">{value}</p>
      </div>
      <div className="rounded-lg bg-[#f7f0e8] p-3">
        <Icon className="h-5 w-5 text-[#9b654b]" />
      </div>
    </CardContent>
  </Card>
);

const Overview = () => {
  const [range, setRange] = useState<DateRange>({
    from: getToday(),
    to: getToday(),
  });

  const { data, isLoading, isError } = useBookkeepingOverview(range);

  const overview = data;

  const summaryCards = [
    {
      title: "Money Received",
      value: formatMoney(overview?.totalReceived ?? 0),
      icon: Wallet,
    },
    {
      title: "Expenses Paid",
      value: formatMoney(overview?.totalExpensesPaid ?? 0),
      icon: Receipt,
    },
    {
      title: "Refunds Paid",
      value: formatMoney(overview?.refundsPaid ?? 0),
      icon: ArrowDownRight,
    },
    {
      title: "Paystack Fees",
      value: formatMoney(overview?.paystackFees ?? 0),
      icon: CreditCard,
    },
    {
      title: "Net Profit",
      value: formatMoney(overview?.netProfit ?? 0),
      icon: CircleDollarSign,
    },
    {
      title: "Outstanding Balances",
      value: formatMoney(overview?.outstandingBookingBalances ?? 0),
      icon: Banknote,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-xl font-semibold">Financial Overview</h2>
          <p className="text-sm text-muted-foreground">
            A summary of your business finances.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="overview-from">From</Label>
            <Input
              id="overview-from"
              type="date"
              value={range.from}
              max={range.to}
              onChange={(event) =>
                setRange((current) => ({
                  ...current,
                  from: event.target.value,
                }))
              }
              className="w-[150px]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="overview-to">To</Label>
            <Input
              id="overview-to"
              type="date"
              value={range.to}
              min={range.from}
              max={getToday()}
              onChange={(event) =>
                setRange((current) => ({
                  ...current,
                  to: event.target.value,
                }))
              }
              className="w-[150px]"
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">
          Loading financial overview...
        </p>
      ) : isError ? (
        <p className="text-sm text-destructive">
          Could not load the financial overview.
        </p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {summaryCards.map((item) => (
              <SummaryCard
                key={item.title}
                title={item.title}
                value={item.value}
                icon={item.icon}
              />
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Payments Awaiting Confirmation
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-[#f7f0e8] p-3">
                  <CalendarDays className="h-5 w-5 text-[#9b654b]" />
                </div>
                <div>
                  <p className="text-2xl font-semibold">
                    {overview?.paymentsAwaitingConfirmation ?? 0}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Payments requiring review
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Monthly Income vs Expenses
                </CardTitle>
              </CardHeader>
              <CardContent>
                {overview?.charts.monthly.length ? (
                  <div className="space-y-3">
                    {overview.charts.monthly.map((item) => (
                      <div
                        key={item.month}
                        className="flex flex-wrap justify-between gap-3 border-b pb-3 last:border-0"
                      >
                        <p className="text-sm font-medium">
                          {new Date(`${item.month}T00:00:00`).toLocaleDateString(
                            "en-NG",
                            { month: "short", year: "numeric" },
                          )}
                        </p>
                        <div className="flex flex-wrap gap-4 text-sm">
                          <span className="text-green-700">
                            Income: {formatMoney(item.income)}
                          </span>
                          <span className="text-red-600">
                            Expenses: {formatMoney(item.expenses)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No monthly financial data for this period.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Monthly Profit</CardTitle>
              </CardHeader>
              <CardContent>
                {overview?.charts.monthly.length ? (
                  <div className="space-y-3">
                    {overview.charts.monthly.map((item) => (
                      <div
                        key={item.month}
                        className="flex items-center justify-between border-b pb-3 last:border-0"
                      >
                        <span className="text-sm font-medium">
                          {new Date(`${item.month}T00:00:00`).toLocaleDateString(
                            "en-NG",
                            { month: "short", year: "numeric" },
                          )}
                        </span>
                        <span className="flex items-center gap-1 text-sm font-semibold">
                          {item.profit >= 0 ? (
                            <ArrowUpRight className="h-4 w-4 text-green-600" />
                          ) : (
                            <ArrowDownRight className="h-4 w-4 text-red-600" />
                          )}
                          {formatMoney(item.profit)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No profit data for this period.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

export default Overview;