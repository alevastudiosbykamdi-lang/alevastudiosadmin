"use client";

import { useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { type SharedServiceType } from "@/api/requests/shared-service";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useAdminSharedServiceBookings,
  useReviewAdminSharedServicePayment,
  useUpdateAdminSharedServiceBookingStatus,
  type AdminSharedServiceBooking,
  type SharedServiceBookingStatus,
  type SharedServicePaymentAdminView,
  type SharedServicePaymentStatus,
} from "@/api/requests/shared-bookings";

// ------------------------------------------------------------
// Static content
// ------------------------------------------------------------

const titles: Record<SharedServiceType, string> = {
  makeup: "Makeup bookings",
  videography: "Videography bookings",
  rentals: "Rental bookings",
};

const bookingStatusStyles: Record<
  SharedServiceBookingStatus,
  { label: string; className: string }
> = {
  pending_review: {
    label: "Pending review",
    className: "bg-amber-100 text-amber-800",
  },
  in_progress: {
    label: "In progress",
    className: "bg-sky-100 text-sky-800",
  },
  completed: {
    label: "Completed",
    className: "bg-emerald-100 text-emerald-800",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-stone-200 text-stone-600",
  },
};

const paymentStatusStyles: Record<
  SharedServicePaymentStatus,
  { label: string; className: string }
> = {
  initializing: {
    label: "Initializing",
    className: "bg-stone-200 text-stone-600",
  },
  pending: { label: "Pending", className: "bg-amber-100 text-amber-800" },
  pending_approval: {
    label: "Needs review",
    className: "bg-orange-100 text-orange-800",
  },
  paid: { label: "Paid", className: "bg-emerald-100 text-emerald-800" },
  rejected: { label: "Rejected", className: "bg-red-100 text-red-700" },
  failed: { label: "Failed", className: "bg-red-100 text-red-700" },
};

const statusOptions: SharedServiceBookingStatus[] = [
  "pending_review",
  "in_progress",
  "completed",
  "cancelled",
];

// ------------------------------------------------------------
// Formatters
// ------------------------------------------------------------

const formatMoney = (value: number | null | undefined) =>
  `₦${Number(value ?? 0).toLocaleString("en-NG")}`;

const formatDate = (value?: string | null) => {
  if (!value) return "-";

  // Already formatted by the API, e.g. "Wed Dec 30".
  if (/^[A-Za-z]{3}\s+[A-Za-z]{3}\s+\d{1,2}$/.test(value)) return value;

  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return value;

  return new Date(year, month - 1, day).toLocaleDateString("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (value?: string | null) => {
  if (!value) return "-";

  const [h, m] = value.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return value;

  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

const formatDateTime = (value?: string | null) =>
  value
    ? new Date(value).toLocaleString("en-NG", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Africa/Lagos",
      })
    : "-";

const getQuantityText = (booking: AdminSharedServiceBooking) => {
  if (booking.type === "makeup" && booking.numberOfPeople) {
    return `${booking.numberOfPeople} ${booking.numberOfPeople === 1 ? "person" : "people"}`;
  }

  if (booking.durationHours) return `${booking.durationHours} hr`;

  if (booking.startTime && booking.endTime) {
    const [sh, sm] = booking.startTime.split(":").map(Number);
    const [eh, em] = booking.endTime.split(":").map(Number);
    const hours = (eh * 60 + em - (sh * 60 + sm)) / 60;
    if (hours > 0) return `${hours} hr`;
  }

  return null;
};

const getErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;

// Show anything that needs the admin first, otherwise the latest payment.
const getPaymentSummary = (booking: AdminSharedServiceBooking) => {
  const payments = booking.payments ?? [];

  const needsReview = payments.find(
    (p) => p.paymentStatus === "pending_approval",
  );
  if (needsReview) return needsReview.paymentStatus;

  const latest = [...payments].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )[0];

  return latest?.paymentStatus ?? null;
};

// ------------------------------------------------------------
// Small pieces
// ------------------------------------------------------------

const Pill = ({
  label,
  className,
}: {
  label: string;
  className: string;
}) => (
  <span
    className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-medium ${className}`}
  >
    {label}
  </span>
);

const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <section className="border-t border-[#e5dacd] pt-5">
    <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em]">
      {title}
    </h3>
    {children}
  </section>
);

const Row = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="flex items-start justify-between gap-6 py-1.5 text-[13px]">
    <span className="shrink-0 text-[#6f6459]">{label}</span>
    <span className="break-words text-right font-medium">{value || "-"}</span>
  </div>
);

// ------------------------------------------------------------
// Payment review (approve / reject a bank transfer)
// ------------------------------------------------------------

const PaymentReview = ({
  type,
  booking,
  payment,
}: {
  type: SharedServiceType;
  booking: AdminSharedServiceBooking;
  payment: SharedServicePaymentAdminView;
}) => {
  const review = useReviewAdminSharedServicePayment();

  const [mode, setMode] = useState<"approve" | "reject" | null>(null);
  const [amount, setAmount] = useState(String(payment.amount));
  const [reason, setReason] = useState("");

  const parsedAmount = Number(amount);
  const amountValid =
    amount.trim() !== "" &&
    Number.isFinite(parsedAmount) &&
    parsedAmount > 0 &&
    Math.abs(parsedAmount * 100 - Math.round(parsedAmount * 100)) < 1e-6;

  const submit = async () => {
    try {
      if (mode === "approve") {
        if (!amountValid) {
          toast.error("Enter a valid amount (max 2 decimal places).");
          return;
        }

        await review.mutateAsync({
          type,
          id: booking.id,
          paymentId: payment.id,
          payload: { paymentStatus: "paid", actualAmount: parsedAmount },
        });
        toast.success("Payment approved.");
      }

      if (mode === "reject") {
        if (!reason.trim()) {
          toast.error("Please give a reason for rejecting this payment.");
          return;
        }

        await review.mutateAsync({
          type,
          id: booking.id,
          paymentId: payment.id,
          payload: {
            paymentStatus: "rejected",
            paymentRejectionReason: reason.trim(),
          },
        });
        toast.success("Payment rejected.");
      }

      setMode(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not review this payment."));
    }
  };

  if (!mode) {
    return (
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => setMode("approve")}
          className="flex-1 rounded-md bg-emerald-700 px-4 py-2.5 text-[12px] font-medium text-white transition hover:bg-emerald-800"
        >
          Approve
        </button>
        <button
          type="button"
          onClick={() => setMode("reject")}
          className="flex-1 rounded-md border border-red-300 px-4 py-2.5 text-[12px] font-medium text-red-700 transition hover:bg-red-50"
        >
          Reject
        </button>
      </div>
    );
  }

  return (
    <div className="mt-3 space-y-3 rounded-md border border-[#e5dacd] bg-white p-3">
      {mode === "approve" ? (
        <div>
          <label className="mb-1 block text-[12px] font-medium">
            Amount received (₦)
          </label>
          <input
            type="number"
            min={0}
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded-md border border-[#dcd1c2] px-3 py-2 text-[13px] outline-none focus:border-[#2c2825]"
          />
          <p className="mt-1 text-[11px] text-[#6f6459]">
            Customer submitted {formatMoney(payment.amount)}.
          </p>
        </div>
      ) : (
        <div>
          <label className="mb-1 block text-[12px] font-medium">
            Reason for rejecting
          </label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full resize-none rounded-md border border-[#dcd1c2] px-3 py-2 text-[13px] outline-none focus:border-[#2c2825]"
          />
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={submit}
          disabled={review.isPending}
          className={`flex-1 rounded-md px-4 py-2.5 text-[12px] font-medium text-white transition disabled:opacity-50 ${
            mode === "approve"
              ? "bg-emerald-700 hover:bg-emerald-800"
              : "bg-red-700 hover:bg-red-800"
          }`}
        >
          {review.isPending ? "Saving..." : "Confirm"}
        </button>
        <button
          type="button"
          onClick={() => setMode(null)}
          disabled={review.isPending}
          className="rounded-md border border-[#dcd1c2] px-4 py-2.5 text-[12px] font-medium disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

// ------------------------------------------------------------
// Details dialog
// ------------------------------------------------------------

const BookingDetailsDialog = ({
  type,
  booking,
  onClose,
}: {
  type: SharedServiceType;
  booking: AdminSharedServiceBooking | null;
  onClose: () => void;
}) => {
  const updateStatus = useUpdateAdminSharedServiceBookingStatus();

  const summary = booking?.financialSummary;
  const quantity = booking ? getQuantityText(booking) : null;

  const changeStatus = async (status: SharedServiceBookingStatus) => {
    if (!booking || status === booking.status) return;

    if (status === "cancelled" && !window.confirm("Cancel this booking?")) {
      return;
    }

    try {
      await updateStatus.mutateAsync({
        type,
        id: booking.id,
        payload: { status },
      });
      toast.success("Status updated.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update the status."));
    }
  };

  return (
    <Dialog open={!!booking} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-[#e5dacd] bg-white font-['Outfit'] text-[#2C2825] sm:max-w-xl">
        {booking && (
          <>
            <DialogHeader className="text-left">
              <DialogTitle className="text-lg font-semibold">
                {booking.service?.name}
              </DialogTitle>
              <DialogDescription className="break-all text-[12px] text-[#6f6459]">
                {booking.bookingReference}
              </DialogDescription>
            </DialogHeader>

            <select
              value={booking.status}
              disabled={updateStatus.isPending}
              onChange={(e) =>
                changeStatus(e.target.value as SharedServiceBookingStatus)
              }
              className="w-full rounded-md border border-[#dcd1c2] bg-white px-3 py-2.5 text-[13px] font-medium outline-none focus:border-[#2c2825] disabled:opacity-50"
            >
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {bookingStatusStyles[status].label}
                </option>
              ))}
            </select>

            <div className="space-y-5">
              <Section title="Customer">
                <Row label="Name" value={booking.name} />
                <Row label="Email" value={booking.email} />
                <Row label="Phone" value={booking.phone} />
                <Row label="Location" value={booking.location} />
                {(booking.specialRequests || booking.notes) && (
                  <Row
                    label="Notes"
                    value={booking.specialRequests || booking.notes}
                  />
                )}
              </Section>

              <Section title="Booking">
                <Row label="Date" value={formatDate(booking.bookingDate)} />
                <Row
                  label="Time"
                  value={`${formatTime(booking.startTime)} - ${formatTime(booking.endTime)}`}
                />
                {quantity && <Row label="Quantity" value={quantity} />}

                {booking.items?.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {booking.items.map((item) => (
                      <div
                        key={`${item.itemType}-${item.id}`}
                        className="flex items-center justify-between gap-4 rounded-md border border-[#e5dacd] bg-[#faf6f0] px-4 py-2.5 text-[13px]"
                      >
                        <span>
                          <span className="font-semibold">{item.name}</span>
                          <span className="text-[#6f6459]">
                            {" "}
                            × {item.quantity}
                          </span>
                        </span>
                        <span className="font-semibold">
                          {formatMoney(item.subtotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Section>

              <Section title="Payment">
                <Row
                  label="Total"
                  value={formatMoney(summary?.totalBookingCost ?? booking.total)}
                />
                <Row
                  label="Paid"
                  value={formatMoney(summary?.totalPaidApproved)}
                />
                <Row
                  label="Outstanding"
                  value={
                    <span className="font-semibold">
                      {formatMoney(summary?.totalOutstanding)}
                    </span>
                  }
                />

                {booking.payments?.length > 0 && (
                  <div className="mt-4 space-y-3">
                    {booking.payments.map((payment) => (
                      <div
                        key={payment.id}
                        className="rounded-md border border-[#e5dacd] bg-[#faf6f0] p-4 text-[13px]"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-semibold">
                            {payment.method === "paystack"
                              ? "Paystack"
                              : "Bank transfer"}{" "}
                            · {formatMoney(payment.amount)}
                          </span>
                          <Pill
                            {...paymentStatusStyles[payment.paymentStatus]}
                          />
                        </div>

                        <p className="mt-1 text-[12px] text-[#6f6459]">
                          {formatDateTime(
                            payment.submittedAt ?? payment.createdAt,
                          )}
                          {payment.actualAmount !== null &&
                            ` · Received ${formatMoney(payment.actualAmount)}`}
                        </p>

                        {payment.paymentRejectionReason && (
                          <p className="mt-2 text-[12px] font-medium text-red-700">
                            Rejected: {payment.paymentRejectionReason}
                          </p>
                        )}

                        {payment.receiptUrl && (
                          <a
                            href={payment.receiptUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-3 block overflow-hidden rounded-md border border-[#e5dacd] bg-white"
                          >
                            <img
                              src={payment.receiptUrl}
                              alt="Payment receipt"
                              className="max-h-64 w-full object-contain"
                            />
                          </a>
                        )}

                        {payment.method === "bank_transfer" &&
                          payment.paymentStatus === "pending_approval" && (
                            <PaymentReview
                              type={type}
                              booking={booking}
                              payment={payment}
                            />
                          )}
                      </div>
                    ))}
                  </div>
                )}
              </Section>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

// ------------------------------------------------------------
// Main reusable component
// ------------------------------------------------------------

export function AdminSharedServiceBookings({
  type,
  title,
}: {
  type: SharedServiceType;
  title?: string;
}) {
  const { data, isLoading, isError, refetch, isFetching } =
    useAdminSharedServiceBookings(type);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    SharedServiceBookingStatus | "all"
  >("all");
  const [onlyNeedsReview, setOnlyNeedsReview] = useState(false);

  // Accepts the full API response ({ data: [...] }) or a bare array.
  const bookings = useMemo<AdminSharedServiceBooking[]>(() => {
    if (Array.isArray(data)) return data;

    const inner = (data as { data?: unknown } | undefined)?.data;
    return Array.isArray(inner) ? inner : [];
  }, [data]);

  const selected = bookings.find((b) => b.id === selectedId) ?? null;

  const needsReviewCount = bookings.filter(
    (b) => getPaymentSummary(b) === "pending_approval",
  ).length;

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    return bookings.filter((booking) => {
      if (statusFilter !== "all" && booking.status !== statusFilter) {
        return false;
      }

      if (
        onlyNeedsReview &&
        getPaymentSummary(booking) !== "pending_approval"
      ) {
        return false;
      }

      if (!term) return true;

      return [
        booking.bookingReference,
        booking.name,
        booking.email,
        booking.phone ?? "",
        booking.service?.name ?? "",
      ].some((field) => field.toLowerCase().includes(term));
    });
  }, [bookings, search, statusFilter, onlyNeedsReview]);

  const inputClass =
    "rounded-md border border-[#dcd1c2] bg-white px-3 py-2.5 text-[12px] outline-none focus:border-[#2c2825]";

  const headClass =
    "px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-[0.12em] text-[#887a6d]";

  return (
    <div className="font-['Outfit'] text-[#2C2825]">
      <h1 className="mb-6 text-2xl font-medium">{title ?? titles[type]}</h1>

      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email or reference"
          className={`${inputClass} min-w-[240px] flex-1`}
        />

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(
              e.target.value as SharedServiceBookingStatus | "all",
            )
          }
          className={inputClass}
        >
          <option value="all">All statuses</option>
          {statusOptions.map((s) => (
            <option key={s} value={s}>
              {bookingStatusStyles[s].label}
            </option>
          ))}
        </select>

        {needsReviewCount > 0 && (
          <button
            type="button"
            onClick={() => setOnlyNeedsReview((v) => !v)}
            className={`rounded-md border px-3 py-2.5 text-[12px] font-medium transition ${
              onlyNeedsReview
                ? "border-orange-300 bg-orange-100 text-orange-800"
                : "border-[#dcd1c2] bg-white hover:bg-orange-50"
            }`}
          >
            Needs review ({needsReviewCount})
          </button>
        )}
      </div>

      {isError ? (
        <div className="border border-[#dcd1c2] bg-white px-6 py-14 text-center">
          <p className="text-sm">We couldn&apos;t load the bookings.</p>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="mt-4 bg-[#2C2825] px-5 py-2.5 text-xs font-medium text-white transition hover:bg-[#9b654b] disabled:opacity-50"
          >
            {isFetching ? "Retrying..." : "Try again"}
          </button>
        </div>
      ) : isLoading ? (
        <div className="border border-[#dcd1c2] bg-white">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-14 animate-pulse border-b border-[#e5dacd] bg-[#eee4d7]/50 last:border-b-0"
            />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#dcd1c2] bg-white">
          <table className="w-full min-w-[760px] border-collapse text-[12px]">
            <thead>
              <tr className="border-b border-[#dcd1c2] bg-[#eee4d7]/65">
                <th className={headClass}>Booking</th>
                <th className={headClass}>Customer</th>
                <th className={headClass}>Date & time</th>
                <th className={headClass}>Status</th>
                <th className={headClass}>Payment</th>
                <th className={`${headClass} text-right`}>Total</th>
              </tr>
            </thead>

            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-16 text-center text-xs text-[#887a6d]"
                  >
                    {bookings.length
                      ? "No bookings match your filters."
                      : "No bookings yet."}
                  </td>
                </tr>
              ) : (
                filtered.map((booking) => {
                  const payment = getPaymentSummary(booking);

                  return (
                    <tr
                      key={booking.id}
                      onClick={() => setSelectedId(booking.id)}
                      className="cursor-pointer border-b border-[#e5dacd] transition-colors last:border-b-0 hover:bg-[#faf6f0]"
                    >
                      <td className="px-4 py-3.5">
                        <p className="font-medium">
                          {booking.service?.name ?? "-"}
                        </p>
                        <p
                          className="mt-0.5 max-w-[150px] truncate text-[11px] text-[#887a6d]"
                          title={booking.bookingReference}
                        >
                          {booking.bookingReference}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <p>{booking.name}</p>
                        <p className="mt-0.5 text-[11px] text-[#887a6d]">
                          {booking.email}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <p>{formatDate(booking.bookingDate)}</p>
                        <p className="mt-0.5 text-[11px] text-[#887a6d]">
                          {formatTime(booking.startTime)}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <Pill {...bookingStatusStyles[booking.status]} />
                      </td>

                      <td className="px-4 py-3.5">
                        {payment ? (
                          <Pill {...paymentStatusStyles[payment]} />
                        ) : (
                          <span className="text-[11px] text-[#887a6d]">
                            None
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-right font-medium">
                        {formatMoney(booking.total)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      <BookingDetailsDialog
        type={type}
        booking={selected}
        onClose={() => setSelectedId(null)}
      />
    </div>
  );
}

export default AdminSharedServiceBookings;