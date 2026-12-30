import { useState } from "react";
import {
  useAdminRefunds,
  useApproveRefund,
  useRejectRefund,
  type AdminRefund,
} from "@/api/requests/refunds";

const formatCurrency = (amount: string | number) =>
  `₦${Number(amount).toLocaleString("en-NG")}`;

const statusStyles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  approved: "bg-blue-50 text-blue-700",
  paid: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-700",
  failed: "bg-red-50 text-red-700",
};

const RefundCard = ({ refund }: { refund: AdminRefund }) => {
  const [mode, setMode] = useState<"approve" | "reject" | null>(null);
  const [note, setNote] = useState("");
  const approve = useApproveRefund();
  const reject = useRejectRefund();

  const isPending = approve.isPending || reject.isPending;
  const error = approve.error ?? reject.error;

  const open = (next: "approve" | "reject") => {
    approve.reset();
    reject.reset();
    setNote("");
    setMode(next);
  };

  const confirm = () => {
    const reason = note.trim();
    const options = { onSuccess: () => setMode(null) };

    if (mode === "approve") {
      approve.mutate({ id: refund.id, reason }, options);
    } else if (reason) {
      reject.mutate({ id: refund.id, reason }, options);
    }
  };

  return (
    <div className="rounded-xl border border-[#eee7df] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-lg font-semibold text-[#29251f]">
            {formatCurrency(refund.amount)}
          </p>
          <p className="mt-1 text-xs text-[#887a6d]">
            Booking total {formatCurrency(refund.bookingTotal)}
            {refund.policyPercentage &&
              ` · ${Number(refund.policyPercentage)}% policy`}{" "}
            · Requested{" "}
            {new Date(refund.createdAt).toLocaleDateString("en-GB")}
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1.5 text-[11px] font-medium capitalize ${
            statusStyles[refund.status] ?? "bg-[#f5eee7] text-[#8b5e46]"
          }`}
        >
          {refund.status}
        </span>
      </div>

      <p className="mt-4 text-xs font-medium text-[#887a6d]">
        Customer’s reason
      </p>
      <p className="mt-1 whitespace-pre-wrap text-sm text-[#51483f]">
        {refund.reason}
      </p>

      {refund.decisionNote && (
        <p className="mt-3 text-xs text-[#887a6d]">
          Decision note: {refund.decisionNote}
        </p>
      )}

      {refund.exceedsReceived && (
        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-700">
          This refund is flagged as more than the money received. Check the
          payments before approving.
        </p>
      )}

      {refund.status === "pending" && !mode && (
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => open("approve")}
            className="rounded-lg bg-[#72513e] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#5d4031]"
          >
            Approve refund
          </button>
          <button
            type="button"
            onClick={() => open("reject")}
            className="rounded-lg border border-red-200 px-4 py-2.5 text-xs font-medium text-red-600 hover:bg-red-50"
          >
            Reject refund
          </button>
        </div>
      )}

      {refund.status === "pending" && mode && (
        <div className="mt-4 rounded-xl border border-[#e8ded3] bg-[#fdfaf7] p-4">
          <label className="block text-xs font-medium text-[#51483f]">
            {mode === "approve" ? "Note (optional)" : "Reason for rejection"}
            <textarea
              rows={3}
              maxLength={2000}
              value={note}
              disabled={isPending}
              onChange={(event) => setNote(event.target.value)}
              className="mt-2 w-full resize-none rounded-lg border border-[#e8ded3] bg-white p-3 text-sm font-normal outline-none focus:border-[#9b654b]"
            />
          </label>

          {mode === "approve" && (
            <p className="mt-2 text-xs text-[#887a6d]">
              Approving doesn’t send money. Pay the customer, then record the
              payout.
            </p>
          )}

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={confirm}
              disabled={isPending || (mode === "reject" && !note.trim())}
              className={`rounded-lg px-4 py-2.5 text-xs font-medium text-white disabled:opacity-50 ${
                mode === "approve" ? "bg-[#72513e]" : "bg-red-600"
              }`}
            >
              {isPending
                ? "Processing..."
                : mode === "approve"
                  ? "Confirm approval"
                  : "Confirm rejection"}
            </button>
            <button
              type="button"
              onClick={() => setMode(null)}
              disabled={isPending}
              className="rounded-lg border border-[#e8ded3] bg-white px-4 py-2.5 text-xs text-[#51483f]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-xs text-red-600">
          {error.message}
        </p>
      )}
    </div>
  );
};

const BookingRefunds = ({ bookingId }: { bookingId: string }) => {
  // There's no per-booking admin endpoint, so filter the full list.
  const { data, isLoading, isError } = useAdminRefunds();
  const refunds = (data ?? []).filter((item) => item.bookingId === bookingId);

  return (
    <section className="rounded-2xl border border-[#eee7df] bg-white p-5 sm:p-6">
      <h2 className="mb-4 text-base font-semibold text-[#29251f]">
        Refund requests
      </h2>

      {isLoading ? (
        <p className="text-sm text-[#887a6d]">Loading refunds...</p>
      ) : isError ? (
        <p className="text-sm text-red-600">Unable to load refunds.</p>
      ) : refunds.length === 0 ? (
        <p className="text-sm text-[#887a6d]">No refund requests.</p>
      ) : (
        <div className="space-y-4">
          {refunds.map((refund) => (
            <RefundCard key={refund.id} refund={refund} />
          ))}
        </div>
      )}
    </section>
  );
};

export default BookingRefunds;