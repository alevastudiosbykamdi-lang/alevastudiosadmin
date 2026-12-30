import { useState } from "react";
import {
  ArrowDownLeft,
  Check,
  CircleDollarSign,
  Clock3,
  Plus,
  ReceiptText,
  X,
} from "lucide-react";

import {
  useApproveRefund,
  useBookingIncome,
  useBookkeepingRefunds,
  useCreateRefund,
  useFinancialAccounts,
  usePayRefund,
  useRejectRefund,
  type DateRange,
  type RecordPaymentMethod,
  type RefundRecord,
  type RefundStatus,
} from "@/api/requests/book-keeping";
import { Button } from "@/components/ui/button";
import DateRangeFilter from "@/components/shared/book-keeping/DateRangeFilter";
import {
  ErrorText,
  FormDrawer,
  LedgerTable,
  PageTitle,
  today,
  type Field,
} from "@/components/shared/book-keeping/Ledger";
import { formatDate, getDefaultDateRange } from "@/utils/book-keeping/dates";
import { formatLabel, formatMoney } from "@/utils/book-keeping/formatters";

const statusStyles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  approved: "bg-blue-50 text-blue-700 ring-blue-200",
  processing: "bg-violet-50 text-violet-700 ring-violet-200",
  rejected: "bg-red-50 text-red-700 ring-red-200",
  failed: "bg-red-50 text-red-700 ring-red-200",
  paid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

const Refunds = () => {
  const [range, setRange] = useState<DateRange>(getDefaultDateRange);
  const [status, setStatus] = useState<RefundStatus | "">("");

  const { data = [], isLoading, isError } = useBookkeepingRefunds(
    range,
    status || undefined,
  );

  const bookings = useBookingIncome().data?.items ?? [];
  const accounts = (useFinancialAccounts().data ?? []).filter(
    (account) => account.isActive,
  );

  const create = useCreateRefund();
  const approve = useApproveRefund();
  const reject = useRejectRefund();
  const pay = usePayRefund();

  const [adding, setAdding] = useState(false);
  const [paying, setPaying] = useState<RefundRecord | null>(null);

  const pendingCount = data.filter((refund) => refund.status === "pending").length;
  const approvedCount = data.filter(
    (refund) => refund.status === "approved",
  ).length;

  const totalAmount = data.reduce(
    (total, refund) => total + Number(refund.amount),
    0,
  );

  const createFields: Field[] = [
    {
      name: "booking",
      label: "Booking",
      type: "select",
      required: true,
      options: bookings.map((booking) => ({
        value: `${booking.bookingType}|${booking.bookingId}`,
        label: booking.bookingReference,
      })),
    },
    { name: "amount", label: "Amount", type: "number" },
    { name: "reason", label: "Reason", required: true },
  ];

  const payFields: Field[] = [
    {
      name: "amount",
      label: "Amount paid",
      type: "number",
      required: true,
    },
    {
      name: "refundDate",
      label: "Date paid",
      type: "date",
      required: true,
    },
    {
      name: "paymentMethod",
      label: "Payment method",
      type: "select",
      required: true,
      options: ["bank_transfer", "cash", "paystack", "card", "other"].map(
        (value) => ({
          value,
          label: formatLabel(value),
        }),
      ),
    },
    {
      name: "financialAccountId",
      label: "Paid from",
      type: "select",
      required: true,
      options: accounts.map((account) => ({
        value: account.id,
        label: account.name,
      })),
    },
  ];

  const saveRefund = (values: Record<string, string>) => {
    const [bookingType, bookingId] = values.booking.split("|");

    create.mutate(
      {
        bookingType: bookingType as "studio" | "shared_service",
        bookingId,
        reason: values.reason,
        ...(values.amount && { amount: Number(values.amount) }),
      },
      { onSuccess: () => setAdding(false) },
    );
  };

  const savePayment = (values: Record<string, string>) => {
    if (!paying) return;

    pay.mutate(
      {
        id: paying.id,
        payload: {
          amount: Number(values.amount),
          refundDate: values.refundDate,
          paymentMethod: values.paymentMethod as RecordPaymentMethod,
          financialAccountId: values.financialAccountId,
        },
      },
      { onSuccess: () => setPaying(null) },
    );
  };

  const busy = approve.isPending || reject.isPending;

  return (
    <div className="space-y-7 pb-8">
      <PageTitle
        title="Refunds"
        subtitle="Manage refund requests, review decisions and track payouts."
        action={
          <Button
            onClick={() => {
              create.reset();
              setAdding(true);
            }}
            className="gap-2 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            New Refund
          </Button>
        }
      />

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Total Refunds
              </p>
              <p className="mt-2 text-2xl font-semibold tracking-tight">
                {data.length}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Requests in selected period
              </p>
            </div>
            <div className="rounded-lg bg-primary/10 p-2.5 text-primary">
              <ReceiptText className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Awaiting Review
              </p>
              <p className="mt-2 text-2xl font-semibold tracking-tight">
                {pendingCount}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Pending refund requests
              </p>
            </div>
            <div className="rounded-lg bg-amber-50 p-2.5 text-amber-600">
              <Clock3 className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-sm sm:col-span-2 xl:col-span-1">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Refund Value
              </p>
              <p className="mt-2 text-2xl font-semibold tracking-tight">
                {formatMoney(totalAmount)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {approvedCount} approved and awaiting payout
              </p>
            </div>
            <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600">
              <CircleDollarSign className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border bg-card p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">Refund Records</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Filter and review refund activity.
            </p>
          </div>
          <ArrowDownLeft className="h-5 w-5 text-muted-foreground" />
        </div>

        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <DateRangeFilter value={range} onChange={setRange} />

          <div className="flex flex-wrap gap-1.5">
            {(["", "pending", "approved", "rejected", "paid"] as const).map(
              (value) => (
                <Button
                  key={value}
                  size="sm"
                  variant={status === value ? "default" : "outline"}
                  className="rounded-full px-4"
                  onClick={() => setStatus(value)}
                >
                  {value ? formatLabel(value) : "All"}
                </Button>
              ),
            )}
          </div>
        </div>
      </div>

      <ErrorText error={approve.error ?? reject.error} />

      {/* Refund table */}
      <div className="overflow-hidden rounded-xl  bg-white/30 shadow-sm">
        <LedgerTable
          rows={data}
          rowKey={(refund) => refund.id}
          loading={isLoading}
          failed={isError}
          empty="No refunds found for this period."
          columns={[
            {
              header: "Requested",
              cell: (refund) => (
                <div className="whitespace-nowrap">
                  <p className="font-medium">{formatDate(refund.createdAt)}</p>
                </div>
              ),
            },
            {
              header: "Reason",
              cell: (refund) => (
                <div className="max-w-[280px] space-y-1.5">
                  <p className="font-medium leading-5">{refund.reason}</p>

                  {refund.exceedsReceived && (
                    <span className="inline-flex items-center rounded-md bg-red-50 px-2 py-1 text-xs font-medium text-red-700">
                      Exceeds amount received
                    </span>
                  )}

                  {refund.decisionNote && (
                    <p className="text-xs leading-5 text-muted-foreground">
                      {refund.decisionNote}
                    </p>
                  )}
                </div>
              ),
            },
            {
              header: "Booking",
              cell: (refund) => (
                <span className="inline-flex rounded-md bg-muted px-2.5 py-1 text-xs font-medium">
                  {formatLabel(refund.bookingType)}
                </span>
              ),
            },
            {
              header: "Status",
              cell: (refund) => (
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                    statusStyles[refund.status] ??
                    "bg-muted text-muted-foreground ring-border"
                  }`}
                >
                  {formatLabel(refund.status)}
                </span>
              ),
            },
            {
              header: "Amount",
              right: true,
              cell: (refund) => (
                <span className="whitespace-nowrap font-semibold tabular-nums">
                  {formatMoney(refund.amount)}
                </span>
              ),
            },
            {
              header: "Actions",
              right: true,
              cell: (refund) => (
                <div className="flex flex-wrap justify-end gap-2">
                  {refund.status === "pending" && (
                    <>
                      <Button
                        size="sm"
                        disabled={busy}
                        className="gap-1.5"
                        onClick={() => {
                          if (window.confirm("Approve this refund?")) {
                            approve.mutate({ id: refund.id });
                          }
                        }}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        className="gap-1.5 text-destructive hover:bg-destructive/5 hover:text-destructive"
                        onClick={() => {
                          const reason = window.prompt(
                            "Reason for rejecting?",
                          );

                          if (reason === null) return;

                          reject.mutate({
                            id: refund.id,
                            payload: { reason },
                          });
                        }}
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </Button>
                    </>
                  )}

                  {refund.status === "approved" && (
                    <Button
                      size="sm"
                      className="gap-1.5"
                      onClick={() => {
                        pay.reset();
                        setPaying(refund);
                      }}
                    >
                      <CircleDollarSign className="h-3.5 w-3.5" />
                      Record Payment
                    </Button>
                  )}
                </div>
              ),
            },
          ]}
        />
      </div>

      <FormDrawer
        open={adding}
        title="New Refund"
        fields={createFields}
        initial={{}}
        onSubmit={saveRefund}
        onCancel={() => setAdding(false)}
        pending={create.isPending}
        error={create.error}
      />

      <FormDrawer
        open={!!paying}
        title="Record Refund Payment"
        fields={payFields}
        initial={{
          amount: paying ? String(paying.amount) : "",
          refundDate: today(),
          paymentMethod: "bank_transfer",
        }}
        onSubmit={savePayment}
        onCancel={() => setPaying(null)}
        pending={pay.isPending}
        error={pay.error}
      />
    </div>
  );
};

export default Refunds;