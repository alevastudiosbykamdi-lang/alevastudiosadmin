import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost } from "../clients";

/* -------------------------------- */
/* Types                             */
/* -------------------------------- */

export type RefundStatus =
  | "pending"
  | "approved"
  | "processing"
  | "failed"
  | "rejected"
  | "paid";

export interface AdminRefund {
  id: string;
  bookingType: "studio" | "shared_service";
  bookingId: string;
  amount: string;
  policyPercentage: string | null;
  exceedsReceived: boolean;
  reason: string;
  decisionNote: string | null;
  status: RefundStatus;
  createdAt: string;
  reviewedAt: string | null;
  bookingReference: string | null;
  customerName: string | null;
  customerEmail: string | null;
  bookingTotal: string;
}

export interface GetAdminRefundsParams {
  from?: string;
  to?: string;
  status?: RefundStatus;
}

/* -------------------------------- */
/* Requests                          */
/* -------------------------------- */

export const getAdminRefunds = (params?: GetAdminRefundsParams) => {
  const query = new URLSearchParams();

  if (params?.from) query.set("from", params.from);
  if (params?.to) query.set("to", params.to);
  if (params?.status) query.set("status", params.status);

  const queryString = query.toString();

  return apiGet<AdminRefund[]>(
    `/api/admin/bookkeeping/refunds${queryString ? `?${queryString}` : ""}`
  );
};

export const approveRefund = ({
  id,
  reason,
}: {
  id: string;
  reason?: string;
}) =>
  apiPost<AdminRefund>(
    `/api/admin/bookkeeping/refunds/${encodeURIComponent(id)}/approve`,
    reason ? { reason } : {}
  );

export const rejectRefund = ({ id, reason }: { id: string; reason: string }) =>
  apiPost<AdminRefund>(
    `/api/admin/bookkeeping/refunds/${encodeURIComponent(id)}/reject`,
    { reason }
  );

/* -------------------------------- */
/* Hooks                             */
/* -------------------------------- */

export const refundKeys = {
  all: ["bookkeeping", "refunds"] as const,
  adminList: (filters: GetAdminRefundsParams) =>
    ["bookkeeping", "refunds", "list", filters] as const,
};

export const useAdminRefunds = (filters: GetAdminRefundsParams = {}) =>
  useQuery({
    queryKey: refundKeys.adminList(filters),
    queryFn: () => getAdminRefunds(filters),
  });

const useRefundDecision = <T,>(mutationFn: (input: T) => Promise<unknown>) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    // Also refetch after a failure, in case someone else already decided it.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: refundKeys.all });
      queryClient.invalidateQueries({
        queryKey: ["bookkeeping", "reports", "refunds"],
      });
    },
  });
};

export const useApproveRefund = () => useRefundDecision(approveRefund);
export const useRejectRefund = () => useRefundDecision(rejectRefund);