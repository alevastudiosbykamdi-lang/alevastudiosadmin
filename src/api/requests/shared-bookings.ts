import { apiGet, apiPatch } from "../clients";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

// ============================================================
// TYPES
// ============================================================

export type SharedServiceType = "makeup" | "videography" | "rentals";

export type SharedServiceBookingStatus =
  | "pending_review"
  | "in_progress"
  | "completed"
  | "cancelled";

export type SharedServicePaymentMethod = "bank_transfer" | "paystack";

export type SharedServicePaymentStatus =
  | "initializing"
  | "pending"
  | "pending_approval"
  | "paid"
  | "rejected"
  | "failed";

export interface SharedServiceBookingItem {
  itemType: "service" | "addon";
  id: string;
  name: string;
  description: string | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface SharedServicePaymentAdminView {
  id: string;
  method: SharedServicePaymentMethod;
  reference: string;
  amount: number;
  actualAmount: number | null;
  paymentStatus: SharedServicePaymentStatus;
  receiptUrl: string | null;
  receiptPublicId: string | null;
  authorizationUrl: string | null;
  accessCode: string | null;
  paymentRejectionReason: string | null;
  submittedAt: string | null;
  approvedAt: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SharedServiceFinancialSummary {
  totalBookingCost: number;
  initialDepositRequired: number;
  totalPaidApproved: number;
  totalOutstanding: number;
}

export interface AdminSharedServiceBooking {
  id: string;
  bookingReference: string;
  type: SharedServiceType;
  serviceId: string;
  name: string;
  email: string;
  phone: string | null;
  location: string | null;
  specialRequests: string | null;
  service: {
    name: string;
    slug: string;
    images: string[];
  };
  status: SharedServiceBookingStatus;
  bookingDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  numberOfPeople: number | null;
  durationHours: number | null;
  rentalQuantity: number | null;
  items: SharedServiceBookingItem[];
  total: number;
  notes: string | null;
  payments: SharedServicePaymentAdminView[];
  financialSummary: SharedServiceFinancialSummary;
  createdAt: string;
  updatedAt: string;
}

export type ReviewSharedServicePaymentRequest =
  | {
      paymentStatus: "paid";
      actualAmount: number;
    }
  | {
      paymentStatus: "rejected";
      paymentRejectionReason: string;
    };

export interface UpdateSharedServiceBookingStatusRequest {
  status: SharedServiceBookingStatus;
}

// ============================================================
// QUERY KEYS
// ============================================================

export const ADMIN_SHARED_BOOKINGS_KEY = [
  "admin-shared-service-bookings",
] as const;

export const adminSharedBookingKeys = {
  all: ADMIN_SHARED_BOOKINGS_KEY,

  list: (type: SharedServiceType) =>
    [...ADMIN_SHARED_BOOKINGS_KEY, "list", type] as const,

  detail: (type: SharedServiceType, id: string) =>
    [...ADMIN_SHARED_BOOKINGS_KEY, "detail", type, id] as const,
};

// ============================================================
// API
// ============================================================

export const getAdminSharedServiceBookings = (
  type: SharedServiceType,
) =>
  apiGet<AdminSharedServiceBooking[]>(
    `/api/admin/service-bookings/${type}`,
  );

export const getAdminSharedServiceBooking = (
  type: SharedServiceType,
  id: string,
) =>
  apiGet<AdminSharedServiceBooking>(
    `/api/admin/service-bookings/${type}/${id}`,
  );

export const updateAdminSharedServiceBookingStatus = (
  type: SharedServiceType,
  id: string,
  payload: UpdateSharedServiceBookingStatusRequest,
) =>
  apiPatch<AdminSharedServiceBooking>(
    `/api/admin/service-bookings/${type}/${id}/status`,
    payload,
  );

export const reviewAdminSharedServicePayment = (
  type: SharedServiceType,
  id: string,
  paymentId: string,
  payload: ReviewSharedServicePaymentRequest,
) =>
  apiPatch<AdminSharedServiceBooking>(
    `/api/admin/service-bookings/${type}/${id}/payments/${paymentId}`,
    payload,
  );

// ============================================================
// HOOKS
// ============================================================

export const useAdminSharedServiceBookings = (
  type: SharedServiceType,
) =>
  useQuery({
    queryKey: adminSharedBookingKeys.list(type),
    queryFn: () => getAdminSharedServiceBookings(type),
  });

export const useAdminSharedServiceBooking = (
  type: SharedServiceType,
  id: string,
) =>
  useQuery({
    queryKey: adminSharedBookingKeys.detail(type, id),
    queryFn: () => getAdminSharedServiceBooking(type, id),
    enabled: !!id,
  });

export const useUpdateAdminSharedServiceBookingStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      id,
      payload,
    }: {
      type: SharedServiceType;
      id: string;
      payload: UpdateSharedServiceBookingStatusRequest;
    }) => updateAdminSharedServiceBookingStatus(type, id, payload),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: adminSharedBookingKeys.list(variables.type),
      });
      queryClient.invalidateQueries({
        queryKey: adminSharedBookingKeys.detail(
          variables.type,
          variables.id,
        ),
      });
    },
  });
};

export const useReviewAdminSharedServicePayment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      id,
      paymentId,
      payload,
    }: {
      type: SharedServiceType;
      id: string;
      paymentId: string;
      payload: ReviewSharedServicePaymentRequest;
    }) =>
      reviewAdminSharedServicePayment(type, id, paymentId, payload),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: adminSharedBookingKeys.list(variables.type),
      });
      queryClient.invalidateQueries({
        queryKey: adminSharedBookingKeys.detail(
          variables.type,
          variables.id,
        ),
      });
    },
  });
};
