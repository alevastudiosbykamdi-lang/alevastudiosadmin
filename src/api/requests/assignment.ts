
import {  apiGet, apiPatch, apiPost } from "../clients";

// ============================================
// TYPES
// ============================================

export type StudioPhotoAssignmentStatus =
  | "assigned"
  | "in_progress"
  | "completed";

export interface EligiblePhotographyStaff {
  id: string;
  fullName: string;
  email: string;
}

export interface StudioGalleryPhoto {
  id: string;
  imageUrl: string;
  imagePublicId: string;
  originalFileName: string | null;
  caption: string | null;
  sortOrder: number;
  isSelected: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SelectedPhotographyPhoto {
  id: string;
  imageUrl: string;
  imagePublicId: string;
  originalFileName: string | null;
  caption: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface PhotographyAllocationRequest {
  assignments: {
    photoId: string;
    staffId: string;
  }[];
}

export interface PhotographyAssignmentStatusRequest {
  status: "in_progress" | "completed";
  editedPhoto?: {
    imageUrl: string;
    imagePublicId: string;
  };
}

export interface StudioPhotoAssignmentHistory {
  id: string;
  action: "assigned" | "reassigned" | "status_changed" | "completed";
  previousStaffId: string | null;
  staffId: string;
  actorId: string;
  previousStatus: string | null;
  status: string;
  editedImageUrl: string | null;
  editedImagePublicId: string | null;
  createdAt: string;
}

export interface StudioPhotoAssignment {
  id: string;
  bookingId: string;
  galleryId: string;
  photoId: string;
  originalFileName: string | null;
  imageUrl: string;
  imagePublicId: string;
  staff: EligiblePhotographyStaff;
  assignedBy: {
    id: string;
    fullName: string;
  };
  status: StudioPhotoAssignmentStatus;
  assignedAt: string;
  completedAt: string | null;
  editedPhoto: {
    imageUrl: string;
    imagePublicId: string;
  } | null;
  history?: StudioPhotoAssignmentHistory[];
}

export interface AssignmentOverview {
  bookingId: string;
  counts: {
    selected: number;
    assigned: number;
    unassigned: number;
    completed: number;
    inProgress: number;
    pending: number;
  };
  staff: {
    staff: EligiblePhotographyStaff;
    counts: {
      assigned: number;
      completed: number;
      inProgress: number;
      pending: number;
    };
    assignments: StudioPhotoAssignment[];
  }[];
  assignments: StudioPhotoAssignment[];
}

// ============================================
// STAFF
// ============================================

export const getPhotographyStaff = () =>
  apiGet<EligiblePhotographyStaff[]>(
    "/api/admin/studio/staff"
  );

// ============================================
// GALLERY PHOTOS
// ============================================

export const getSelectedPhotographyPhotos = (
  galleryId: string
) =>
  apiGet<SelectedPhotographyPhoto[]>(
    `/api/admin/studio/galleries/${encodeURIComponent(
      galleryId
    )}/selected-photos`
  );

export const getUnassignedPhotographyPhotos = (
  galleryId: string
) =>
  apiGet<SelectedPhotographyPhoto[]>(
    `/api/admin/studio/galleries/${encodeURIComponent(
      galleryId
    )}/unassigned-photos`
  );

// ============================================
// PHOTO ASSIGNMENTS
// ============================================

export const assignPhotographyPhotos = (
  payload: PhotographyAllocationRequest
) =>
  apiPost<StudioPhotoAssignment[]>(
    "/api/admin/studio/assignments",
    payload
  );

// ============================================
// REASSIGNMENT
// ============================================

export const reassignPhotographyPhotos = (
  payload: PhotographyAllocationRequest
) =>
  apiPost<StudioPhotoAssignment[]>(
    "/api/admin/studio/assignments/reassign",
    payload
  );

// ============================================
// ADMIN ASSIGNMENT OVERVIEW
// ============================================

export const getBookingPhotographyAssignments = (
  bookingId: string
) =>
  apiGet<AssignmentOverview>(
    `/api/admin/studio/bookings/${encodeURIComponent(
      bookingId
    )}/assignments`
  );

// ============================================
// STAFF ASSIGNMENTS
// ============================================

export const getMyPhotographyAssignments = () =>
  apiGet<StudioPhotoAssignment[]>(
    "/api/studio/assignments/mine"
  );

// ============================================
// UPDATE ASSIGNMENT STATUS
// ============================================

export const updatePhotographyAssignmentStatus = ({
  assignmentId,
  payload,
}: {
  assignmentId: string;
  payload: PhotographyAssignmentStatusRequest;
}) =>
  apiPatch<StudioPhotoAssignment>(
    `/api/studio/assignments/${encodeURIComponent(
      assignmentId
    )}/status`,
    payload
  );
