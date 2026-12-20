import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  X,
  Eye,
  AlertTriangle,
  Check,
} from "lucide-react";

import {
  getBookingPhotographyAssignments,
  updatePhotographyAssignmentStatus,
  type StudioPhotoAssignment,
} from "@/api/requests/assignment";

const PhotographyApprovalPage = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const queryClient = useQueryClient();

  const [selectedImage, setSelectedImage] =
    useState<StudioPhotoAssignment | null>(null);

  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [approvalResult, setApprovalResult] = useState<{
    successful: number;
    failed: number;
  } | null>(null);

  const [search, setSearch] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const overviewQuery = useQuery({
    queryKey: ["photography-booking-assignments", bookingId],
    queryFn: () => getBookingPhotographyAssignments(bookingId!),
    enabled: !!bookingId,
  });

  const overview = overviewQuery.data;
  const assignments = overview?.assignments ?? [];

  // Only assignments with an uploaded edited photo can be approved.
  const awaitingApproval = useMemo(() => {
    return assignments.filter(
      (assignment) =>
        assignment.status === "in_progress" &&
        typeof assignment.editedPhoto?.imageUrl === "string" &&
        assignment.editedPhoto.imageUrl.trim().length > 0
    );
  }, [assignments]);

  const filteredAssignments = useMemo(() => {
    if (!search.trim()) return awaitingApproval;

    const searchTerm = search.toLowerCase();

    return awaitingApproval.filter((assignment) => {
      return (
        assignment.id.toLowerCase().includes(searchTerm) ||
        assignment.editedPhoto?.imageUrl
          .toLowerCase()
          .includes(searchTerm)
      );
    });
  }, [awaitingApproval, search]);

  const refreshAssignments = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["photography-booking-assignments", bookingId],
    });
  };

  const handleApproveAll = async () => {
    if (!awaitingApproval.length) return;

    setIsApproving(true);
    setErrorMessage("");
    setApprovalResult(null);

    const results = await Promise.allSettled(
      awaitingApproval.map((assignment) =>
        updatePhotographyAssignmentStatus({
          assignmentId: assignment.id,
          payload: {
            status: "completed",
            editedPhoto: {
              imageUrl: assignment.editedPhoto!.imageUrl,
              imagePublicId:
                assignment.editedPhoto!.imagePublicId ?? "",
            },
          },
        })
      )
    );

    const successful = results.filter(
      (result) => result.status === "fulfilled"
    ).length;

    const failed = results.length - successful;

    setApprovalResult({ successful, failed });
    setIsApproving(false);
    setShowApprovalModal(false);

    await refreshAssignments();

    if (failed > 0) {
      setErrorMessage(
        `${successful} photo(s) approved successfully. ${failed} photo(s) could not be approved. Please try again.`
      );
    }
  };

  const completedCount = overview?.counts.completed ?? 0;
  const inProgressCount = overview?.counts.inProgress ?? 0;
  const selectedCount = overview?.counts.selected ?? 0;

  if (overviewQuery.isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#9b654b]" />
      </div>
    );
  }

  if (overviewQuery.isError) {
    return (
      <div className="rounded-xl border border-red-100 bg-red-50 p-6 text-center">
        <p className="text-sm font-medium text-red-700">
          Unable to load photography assignments.
        </p>
        <button
          onClick={() => overviewQuery.refetch()}
          className="mt-3 text-sm font-semibold text-[#9b654b]"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-7 pb-10">
      {/* Page heading */}
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#9b654b]">
          Photography
        </p>

        <h1 className="mt-2 text-2xl font-semibold text-[#29251f]">
          Photo Approval
        </h1>

        <p className="mt-1 max-w-2xl text-sm text-[#8d8178]">
          Review the edited photos submitted by your team and approve
          them for the customer's gallery.
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-[#eee7e1] bg-white p-4">
          <div className="flex items-center gap-2 text-[#9a8e85]">
            <ImageIcon size={16} />
            <span className="text-xs">Selected photos</span>
          </div>
          <p className="mt-3 text-2xl font-semibold text-[#29251f]">
            {selectedCount}
          </p>
        </div>

        <div className="rounded-xl border border-[#eee7e1] bg-white p-4">
          <div className="flex items-center gap-2 text-[#9a8e85]">
            <Loader2 size={16} />
            <span className="text-xs">In progress</span>
          </div>
          <p className="mt-3 text-2xl font-semibold text-[#29251f]">
            {inProgressCount}
          </p>
        </div>

        <div className="rounded-xl border border-[#eee7e1] bg-white p-4">
          <div className="flex items-center gap-2 text-[#9b654b]">
            <Eye size={16} />
            <span className="text-xs">Awaiting approval</span>
          </div>
          <p className="mt-3 text-2xl font-semibold text-[#29251f]">
            {awaitingApproval.length}
          </p>
        </div>

        <div className="rounded-xl border border-[#eee7e1] bg-white p-4">
          <div className="flex items-center gap-2 text-emerald-600">
            <CheckCircle2 size={16} />
            <span className="text-xs">Completed</span>
          </div>
          <p className="mt-3 text-2xl font-semibold text-[#29251f]">
            {completedCount}
          </p>
        </div>
      </div>

      {/* Approval section */}
      <div className="rounded-xl border border-[#eee7e1] bg-white">
        <div className="flex flex-col gap-4 border-b border-[#f0eae5] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#29251f]">
              Edited photos
            </h2>
            <p className="mt-1 text-xs text-[#9a8e85]">
              {awaitingApproval.length} photo(s) waiting for approval
            </p>
          </div>

          {awaitingApproval.length > 0 && (
            <button
              onClick={() => setShowApprovalModal(true)}
              disabled={isApproving}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#29251f] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#453a31] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Check size={16} />
              Approve all photos
            </button>
          )}
        </div>

        {awaitingApproval.length > 0 && (
          <div className="border-b border-[#f0eae5] p-5">
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search photos..."
              className="w-full rounded-lg border border-[#e8dfd7] bg-[#fdfcfb] px-4 py-3 text-sm text-[#29251f] outline-none transition placeholder:text-[#b4aaa2] focus:border-[#9b654b] sm:max-w-sm"
            />
          </div>
        )}

        {errorMessage && (
          <div className="mx-5 mt-5 rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700">
            {errorMessage}
          </div>
        )}

        {approvalResult && approvalResult.failed === 0 && (
          <div className="mx-5 mt-5 rounded-lg border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-700">
            Successfully approved all {approvalResult.successful} photo(s).
          </div>
        )}

        {filteredAssignments.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3 lg:grid-cols-4">
            {filteredAssignments.map((assignment) => (
              <button
                key={assignment.id}
                type="button"
                onClick={() => setSelectedImage(assignment)}
                className="group relative overflow-hidden rounded-xl border border-[#eee7e1] bg-[#f7f3ef] text-left"
              >
                <div className="aspect-square overflow-hidden">
                  <img
                    src={assignment.editedPhoto!.imageUrl}
                    alt="Edited photography"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>

                <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/30">
                  <span className="flex items-center gap-2 rounded-full bg-white/95 px-3 py-2 text-xs font-medium text-[#29251f] opacity-0 shadow-sm transition group-hover:opacity-100">
                    <Eye size={14} />
                    View photo
                  </span>
                </div>

                <div className="absolute left-2 top-2 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-medium text-[#9b654b]">
                  Awaiting approval
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="px-6 py-14 text-center">
            {awaitingApproval.length === 0 &&
            completedCount > 0 ? (
              <>
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <CheckCircle2 size={23} />
                </div>

                <p className="mt-4 text-sm font-semibold text-[#29251f]">
                  All photos have been approved!
                </p>

                <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-[#9a8e85]">
                  All {completedCount} assigned photos have been
                  completed and approved. The customer's gallery is
                  ready with the approved edited photos.
                </p>
              </>
            ) : awaitingApproval.length === 0 ? (
              <>
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f7f0e8] text-[#9b654b]">
                  <ImageIcon size={22} />
                </div>

                <p className="mt-4 text-sm font-semibold text-[#29251f]">
                  No photos are awaiting approval
                </p>

                <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-[#9a8e85]">
                  Edited photos uploaded by your team will appear here
                  when they are ready for approval.
                </p>
              </>
            ) : (
              <>
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f7f0e8] text-[#9b654b]">
                  <ImageIcon size={22} />
                </div>

                <p className="mt-4 text-sm font-semibold text-[#29251f]">
                  No matching photos found
                </p>

                <p className="mt-1 text-xs text-[#9a8e85]">
                  Try searching with a different filename or staff
                  member.
                </p>

                <button
                  onClick={() => setSearch("")}
                  className="mt-3 text-xs font-semibold text-[#9b654b] underline"
                >
                  Clear search
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Image preview modal */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setSelectedImage(null)}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#eee7e1] px-5 py-4">
              <div>
                <h3 className="text-sm font-semibold text-[#29251f]">
                  Edited photo preview
                </h3>
                <p className="mt-1 text-xs text-[#9a8e85]">
                  Review the edited image before approval.
                </p>
              </div>

              <button
                onClick={() => setSelectedImage(null)}
                className="rounded-full p-2 text-[#75685f] transition hover:bg-[#f7f0e8]"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-[#1d1a18] p-3">
              <img
                src={selectedImage.editedPhoto!.imageUrl}
                alt="Edited photo preview"
                className="max-h-[75vh] max-w-full object-contain"
              />
            </div>

            <div className="flex items-center justify-between border-t border-[#eee7e1] px-5 py-3">
              <span className="text-xs text-[#9a8e85]">
                Awaiting approval
              </span>

              <button
                onClick={() => setSelectedImage(null)}
                className="rounded-lg border border-[#e8dfd7] px-4 py-2 text-xs font-medium text-[#29251f] transition hover:bg-[#f7f0e8]"
              >
                Close preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Approve all confirmation modal */}
      {showApprovalModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <AlertTriangle size={23} />
            </div>

            <h3 className="mt-5 text-lg font-semibold text-[#29251f]">
              Approve all edited photos?
            </h3>

            <p className="mt-2 text-sm leading-6 text-[#82766e]">
              You are about to approve all{" "}
              <strong className="text-[#29251f]">
                {awaitingApproval.length} edited photo(s)
              </strong>{" "}
              for this booking.
            </p>

            <p className="mt-3 text-sm leading-6 text-[#82766e]">
              Once approved, these photos will be marked as completed
              and made available in the customer's gallery. This
              action will apply to all photos awaiting approval.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                onClick={() => setShowApprovalModal(false)}
                disabled={isApproving}
                className="rounded-lg border border-[#e8dfd7] px-5 py-3 text-sm font-medium text-[#51463e] transition hover:bg-[#f7f0e8] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                onClick={handleApproveAll}
                disabled={isApproving}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#29251f] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#453a31] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isApproving ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Approving photos...
                  </>
                ) : (
                  <>
                    <Check size={16} />
                    Yes, approve all
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PhotographyApprovalPage;