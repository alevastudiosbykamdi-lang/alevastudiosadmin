import { useEffect, useMemo, useState } from "react";
import {
  Camera,
  ImagePlus,
  Loader2,
  Trash2,
  Upload,
  Send,
  CheckCircle2,
  Clock3,
  Sparkles,
  Users,
  UserPlus,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQuery } from "@tanstack/react-query";

import { imageUpload } from "@/lib/ImageUpload";
import { apiPatch } from "@/api/clients";
import {
  useStudioBookingGallery,
  useCreateStudioGallery,
  useAddStudioGalleryPhotos,
  useAddStudioGalleryEdit,
} from "@/api/requests/studio-galleries";
import { 
    getPhotographyStaff,
  getUnassignedPhotographyPhotos,
  getBookingPhotographyAssignments,
  assignPhotographyPhotos,
  reassignPhotographyPhotos,
  type StudioPhotoAssignment
 } from "@/api/requests/assignment";

getPhotographyStaff
interface BookingPhotoUploadPanelProps {
  bookingId: string;
}

interface PhotoDraft {
  id: string;
  imageUrl: string;
  imagePublicId: string;
  originalFileName: string;
  isUploading: boolean;
}

const BookingPhotoUploadPanel = ({
  bookingId,
}: BookingPhotoUploadPanelProps) => {
  const [photos, setPhotos] = useState<PhotoDraft[]>([]);
  const [uploadingEditIds, setUploadingEditIds] = useState<string[]>([]);
  const [photoStaffAssignments, setPhotoStaffAssignments] = useState<
    Record<string, string>
  >({});
  const [isSavingAssignments, setIsSavingAssignments] = useState(false);

  const {
    data: gallery,
    isLoading,
    isError,
    refetch,
  } = useStudioBookingGallery(bookingId);

  const createGallery = useCreateStudioGallery();
  const addPhotos = useAddStudioGalleryPhotos();
  const addEdit = useAddStudioGalleryEdit();

  const publishGallery = useMutation({
    mutationFn: () =>
      apiPatch(`/api/admin/studio/galleries/${gallery?.id}`, {
        status: "available",
      }),
    onSuccess: async () => {
      toast.success("Gallery is now available to the customer.");
      await refetch();
    },
    onError: () => {
      toast.error("Unable to publish gallery. Please try again.");
    },
  });

  const isSubmitting = createGallery.isPending || addPhotos.isPending;
  const hasUploadingPhotos = photos.some((photo) => photo.isUploading);

  const uploadedPhotos = photos.filter(
    (photo) => photo.imageUrl && photo.imagePublicId,
  );

  const hasOriginalPhotos = Boolean(gallery?.originalPhotos?.length);

  const selectedPhotos =
    gallery?.originalPhotos.filter((photo) => photo.isSelected) ?? [];

  const selectionSubmitted = Boolean(gallery?.selectionSubmittedAt);

  // ============================================
  // ASSIGNMENT QUERIES
  // ============================================

  const {
    data: photographyStaff = [],
    isLoading: isLoadingStaff,
    isError: isStaffError,
    refetch: refetchStaff,
  } = useQuery({
    queryKey: ["photography-staff"],
    queryFn: getPhotographyStaff,
    enabled: selectionSubmitted && selectedPhotos.length > 0,
  });

  const {
    data: assignmentOverview,
    isLoading: isLoadingAssignments,
    isError: isAssignmentError,
    refetch: refetchAssignments,
  } = useQuery({
    queryKey: ["booking-photography-assignments", bookingId],
    queryFn: () => getBookingPhotographyAssignments(bookingId),
    enabled: selectionSubmitted && selectedPhotos.length > 0,
  });

  const {
    // data: unassignedPhotos = [],
    refetch: refetchUnassignedPhotos,
  } = useQuery({
    queryKey: ["unassigned-photography-photos", gallery?.id],
    queryFn: () => getUnassignedPhotographyPhotos(gallery!.id),
    enabled:
      Boolean(gallery?.id) &&
      selectionSubmitted &&
      selectedPhotos.length > 0,
  });

  const assignmentsByPhoto = useMemo(() => {
    const result: Record<string, StudioPhotoAssignment> = {};

    const assignments = assignmentOverview?.assignments ?? [];

    assignments.forEach((assignment) => {
      const existing = result[assignment.photoId];

      if (
        !existing ||
        new Date(assignment.assignedAt).getTime() >
          new Date(existing.assignedAt).getTime()
      ) {
        result[assignment.photoId] = assignment;
      }
    });

    return result;
  }, [assignmentOverview]);

  // Keep the selectors aligned with existing assignments.
  useEffect(() => {
    if (!assignmentOverview) return;

    setPhotoStaffAssignments((previous) => {
      const next = { ...previous };

      assignmentOverview.assignments.forEach((assignment) => {
        const existing = next[assignment.photoId];

        if (!existing) {
          next[assignment.photoId] = assignment.staff.id;
        }
      });

      return next;
    });
  }, [assignmentOverview]);

  const assignedPhotoIds = new Set(
    Object.keys(assignmentsByPhoto),
  );

  const pendingAssignmentCount = selectedPhotos.filter(
    (photo) => !assignedPhotoIds.has(photo.id),
  ).length;

  const getEditingStatus = () => {
    if (!selectionSubmitted) return "Awaiting customer selections";
    if (!selectedPhotos.length) return "No photos selected";
    if (editedCount === selectedPhotos.length) return "Editing completed";
    if (editedCount > 0) return "Editing in progress";
    return "Selections received";
  };

  const editedOriginalIds = new Set(
    gallery?.editedPhotos
      .filter((photo) => photo.originalPhotoId)
      .map((photo) => photo.originalPhotoId),
  );

  const editedCount = selectedPhotos.filter((photo) =>
    editedOriginalIds.has(photo.id),
  ).length;

  // ============================================
  // ORIGINAL PHOTO UPLOAD
  // ============================================

  const handleFilesUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (!files.length || hasOriginalPhotos) return;

    const drafts: PhotoDraft[] = files.map((file) => ({
      id: crypto.randomUUID(),
      imageUrl: "",
      imagePublicId: "",
      originalFileName: file.name,
      isUploading: true,
    }));

    setPhotos((prev) => [...prev, ...drafts]);

    const results = await Promise.allSettled(
      files.map((file) => imageUpload(file)),
    );

    let successCount = 0;

    results.forEach((result, index) => {
      const draftId = drafts[index].id;

      if (
        result.status === "fulfilled" &&
        result.value.secureUrl &&
        result.value.publicId
      ) {
        setPhotos((prev) =>
          prev.map((photo) =>
            photo.id === draftId
              ? {
                  ...photo,
                  imageUrl: result.value.secureUrl,
                  imagePublicId: result.value.publicId!,
                  isUploading: false,
                }
              : photo,
          ),
        );

        successCount++;
      } else {
        setPhotos((prev) => prev.filter((photo) => photo.id !== draftId));
      }
    });

    if (successCount > 0) {
      toast.success(`${successCount} photo(s) uploaded successfully`);
    }

    if (successCount < files.length) {
      toast.error(
        `${files.length - successCount} photo(s) failed to upload`,
      );
    }
  };

  const removePhoto = (id: string) => {
    setPhotos((prev) => prev.filter((photo) => photo.id !== id));
  };

  const handleSubmit = async () => {
    if (
      !uploadedPhotos.length ||
      hasUploadingPhotos ||
      isSubmitting ||
      hasOriginalPhotos
    ) {
      return;
    }

    try {
      let activeGallery = gallery;

      if (!activeGallery) {
        activeGallery = await createGallery.mutateAsync({
          bookingId,
        });
      }

      await addPhotos.mutateAsync({
        galleryId: activeGallery.id,
        payload: {
          photos: uploadedPhotos.map((photo, index) => ({
            imageUrl: photo.imageUrl,
            imagePublicId: photo.imagePublicId,
            originalFileName: photo.originalFileName,
            sortOrder: activeGallery.originalPhotos.length + index,
          })),
        },
      });

      setPhotos([]);
      await refetch();
    } catch {
      // Mutation hooks display the error toast.
    }
  };

  const handlePublish = () => {
    if (!gallery || !gallery.originalPhotos.length) return;
    publishGallery.mutate();
  };

  // ============================================
  // PHOTO ASSIGNMENTS
  // ============================================

  const handleStaffSelection = (
    photoId: string,
    staffId: string,
  ) => {
    setPhotoStaffAssignments((previous) => ({
      ...previous,
      [photoId]: staffId,
    }));
  };

  const handleSaveAssignments = async () => {
    const allocations = selectedPhotos
      .filter((photo) => Boolean(photoStaffAssignments[photo.id]))
      .map((photo) => ({
        photoId: photo.id,
        staffId: photoStaffAssignments[photo.id],
      }));

    if (!allocations.length) {
      toast.error("Select a staff member for at least one photo.");
      return;
    }

    const newAssignments = allocations.filter(
      (allocation) => !assignmentsByPhoto[allocation.photoId],
    );

    const reassignedPhotos = allocations.filter((allocation) => {
      const existing = assignmentsByPhoto[allocation.photoId];

      return existing && existing.staff.id !== allocation.staffId;
    });

 
    if (!newAssignments.length && !reassignedPhotos.length) {
      toast.info("There are no assignment changes to save.");
      return;
    }

    setIsSavingAssignments(true);

    try {
      if (newAssignments.length) {
        await assignPhotographyPhotos({
          assignments: newAssignments,
        });
      }

      if (reassignedPhotos.length) {
        await reassignPhotographyPhotos({
          assignments: reassignedPhotos,
        });
      }

      await Promise.all([
        refetchAssignments(),
        refetchUnassignedPhotos(),
      ]);

      toast.success(
        `${newAssignments.length + reassignedPhotos.length} photo assignment(s) saved.`,
      );
    } catch {
      toast.error("Unable to save photo assignments. Please try again.");
    } finally {
      setIsSavingAssignments(false);
    }
  };

  const handleRefreshAssignments = async () => {
    await Promise.all([
      refetchStaff(),
      refetchAssignments(),
      refetchUnassignedPhotos(),
    ]);
  };

  const getAssignmentStatus = (status?: string) => {
    switch (status) {
      case "completed":
        return {
          label: "Completed",
          className: "bg-[#f0f7f1] text-green-700",
        };
      case "in_progress":
        return {
          label: "In progress",
          className: "bg-blue-50 text-blue-700",
        };
      case "assigned":
        return {
          label: "Assigned",
          className: "bg-[#f8f1eb] text-[#9b654b]",
        };
      default:
        return {
          label: "Not assigned",
          className: "bg-gray-100 text-gray-600",
        };
    }
  };

  // ============================================
  // EDITED PHOTO UPLOAD
  // ============================================

  const handleEditedPhotoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
    originalPhotoId: string,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file || !gallery || uploadingEditIds.includes(originalPhotoId)) {
      return;
    }

    setUploadingEditIds((prev) => [...prev, originalPhotoId]);

    try {
      const uploaded = await imageUpload(file);

      if (!uploaded.secureUrl || !uploaded.publicId) {
        throw new Error("Unable to upload edited photo.");
      }

      await addEdit.mutateAsync({
        galleryId: gallery.id,
        payload: {
          imageUrl: uploaded.secureUrl,
          imagePublicId: uploaded.publicId,
          originalPhotoId,
        },
      });

      await refetch();
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Unable to upload edited photo. Please try again.");
      }
    } finally {
      setUploadingEditIds((prev) =>
        prev.filter((id) => id !== originalPhotoId),
      );
    }
  };

  // ============================================
  // LOADING / ERROR STATES
  // ============================================

  if (isLoading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-[#e8dfd5] bg-white p-10">
        <Loader2 className="animate-spin text-[#9b654b]" size={22} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-[#e8dfd5] bg-white p-6">
        <p className="text-sm text-red-500">
          Unable to load this booking's gallery.
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-3 text-sm font-medium text-[#9b654b] hover:underline"
        >
          Try again
        </button>
      </div>
    );
  }

  // ============================================
  // RENDER
  // ============================================

  return (
    <div className="space-y-6 rounded-2xl border border-[#e8dfd5] bg-white p-6">
      {/* ORIGINAL PHOTOGRAPHS */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-[#2c2825]">
            Original photographs
          </h3>
          <p className="mt-1 text-xs text-[#887a6d]">
            {hasOriginalPhotos
              ? "Original photos uploaded for this booking."
              : "Upload the original photos for the customer to select."}
          </p>
        </div>

        <span className="rounded-full bg-[#f8f1eb] px-3 py-1.5 text-xs font-medium text-[#9b654b]">
          {gallery?.originalPhotos.length ?? 0} uploaded
        </span>
      </div>

      {!hasOriginalPhotos && (
        <>
          <label
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#dcd1c2] bg-[#faf7f3] px-6 py-10 text-center transition hover:border-[#9b654b] hover:bg-[#f8f1eb] ${
              hasUploadingPhotos || isSubmitting
                ? "pointer-events-none opacity-50"
                : ""
            }`}
          >
            <div className="mb-3 rounded-full bg-white p-4">
              <ImagePlus size={26} className="text-[#9b654b]" />
            </div>

            <p className="text-sm font-semibold text-[#2c2825]">
              Select photos
            </p>

            <p className="mt-1 text-xs text-[#887a6d]">
              Choose multiple images from your device
            </p>

            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              disabled={hasUploadingPhotos || isSubmitting}
              onChange={handleFilesUpload}
            />
          </label>

          {photos.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-[#2c2825]">
                  Selected photos ({photos.length})
                </h4>

                <button
                  type="button"
                  onClick={() => setPhotos([])}
                  disabled={hasUploadingPhotos || isSubmitting}
                  className="text-xs text-red-500 hover:underline disabled:opacity-50"
                >
                  Clear all
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="group overflow-hidden rounded-xl border border-[#e8dfd5] bg-[#faf7f3]"
                  >
                    <div className="relative aspect-square">
                      {photo.imageUrl ? (
                        <img
                          src={photo.imageUrl}
                          alt={photo.originalFileName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-2">
                          <Loader2
                            size={22}
                            className="animate-spin text-[#9b654b]"
                          />
                          <span className="text-xs text-[#887a6d]">
                            Uploading...
                          </span>
                        </div>
                      )}

                      {!photo.isUploading && (
                        <button
                          type="button"
                          onClick={() => removePhoto(photo.id)}
                          disabled={isSubmitting}
                          className="absolute right-2 top-2 rounded-full bg-white/90 p-2 text-red-500 opacity-100 shadow-sm transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
                          aria-label="Remove photo"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>

                    <div className="border-t border-[#e8dfd5] px-3 py-2">
                      <p
                        className="truncate text-xs font-medium text-[#65574d]"
                        title={photo.originalFileName}
                      >
                        {photo.originalFileName}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eee7df] pt-4">
                <p className="text-xs text-[#887a6d]">
                  {uploadedPhotos.length} of {photos.length} photos ready
                </p>

                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={
                    !uploadedPhotos.length ||
                    hasUploadingPhotos ||
                    isSubmitting
                  }
                  className="inline-flex items-center gap-2 rounded-lg bg-[#9b654b] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#80513d] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      Saving photos...
                    </>
                  ) : (
                    <>
                      <Upload size={15} />
                      Add Client's Photos
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {hasOriginalPhotos && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {gallery!.originalPhotos.map((photo) => (
              <div
                key={photo.id}
                className="overflow-hidden rounded-xl border border-[#e8dfd5] bg-[#faf7f3]"
              >
                <div className="relative aspect-square">
                  <img
                    src={photo.imageUrl}
                    alt={
                      photo.caption ||
                      photo.originalFileName ||
                      "Original photograph"
                    }
                    className="h-full w-full object-cover"
                  />

                  {photo.isSelected && (
                    <span className="absolute bottom-2 left-2 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-green-700 shadow-sm">
                      Selected by customer
                    </span>
                  )}
                </div>

                <div className="border-t border-[#e8dfd5] px-3 py-2">
                  <p
                    className="truncate text-xs font-medium text-[#65574d]"
                    title={photo.originalFileName || "Original photograph"}
                  >
                    {photo.originalFileName || "Unnamed photo"}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-[#f8f1eb] p-3 text-xs text-[#80513d]">
            <CheckCircle2 size={16} />
            Original photos have been saved. Initial upload is complete.
          </div>
        </div>
      )}

      {/* PUBLISH GALLERY */}

      {gallery &&
        gallery.status !== "available" &&
        hasOriginalPhotos && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#eee7df] pt-5">
            <div>
              <h4 className="text-sm font-semibold text-[#2c2825]">
                Make gallery available
              </h4>
              <p className="mt-1 text-xs text-[#887a6d]">
                The customer will be able to view and select photos.
              </p>
            </div>

            <button
              type="button"
              onClick={handlePublish}
              disabled={publishGallery.isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-[#9b654b] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#80513d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {publishGallery.isPending ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Publishing...
                </>
              ) : (
                <>
                  <Send size={15} />
                  Make Gallery Available
                </>
              )}
            </button>
          </div>
        )}

      {gallery?.status === "available" && (
        <div className="flex items-center gap-2 rounded-lg bg-[#f0f7f1] p-3 text-xs font-medium text-green-700">
          <CheckCircle2 size={16} />
          This gallery is available to the customer.
        </div>
      )}

      {/* CUSTOMER SELECTIONS */}

      {hasOriginalPhotos && (
        <div className="space-y-5 border-t border-[#eee7df] pt-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-[#2c2825]">
                Customer selections & editing
              </h3>
              <p className="mt-1 text-xs text-[#887a6d]">
                Track the customer's choices, assign selected photos to staff,
                and monitor editing progress.
              </p>
            </div>

            <span
              className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                selectionSubmitted
                  ? "bg-[#f0f7f1] text-green-700"
                  : "bg-[#f8f1eb] text-[#9b654b]"
              }`}
            >
              {getEditingStatus()}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-[#faf7f3] p-4">
              <p className="text-xs text-[#887a6d]">Selected photos</p>
              <p className="mt-2 text-xl font-semibold text-[#2c2825]">
                {selectedPhotos.length}
              </p>
            </div>

            <div className="rounded-xl bg-[#faf7f3] p-4">
              <p className="text-xs text-[#887a6d]">Edited photos</p>
              <p className="mt-2 text-xl font-semibold text-[#2c2825]">
                {editedCount}
              </p>
            </div>

            <div className="col-span-2 rounded-xl bg-[#faf7f3] p-4 sm:col-span-1">
              <p className="text-xs text-[#887a6d]">Remaining</p>
              <p className="mt-2 text-xl font-semibold text-[#2c2825]">
                {Math.max(selectedPhotos.length - editedCount, 0)}
              </p>
            </div>
          </div>

          {!selectionSubmitted ? (
            <div className="flex items-start gap-3 rounded-xl border border-[#e8dfd5] bg-[#faf7f3] p-4">
              <Clock3 size={19} className="mt-0.5 shrink-0 text-[#9b654b]" />
              <div>
                <p className="text-sm font-semibold text-[#2c2825]">
                  Awaiting customer selections
                </p>
                <p className="mt-1 text-xs leading-5 text-[#887a6d]">
                  The editing and assignment section will become available
                  once the customer has selected and submitted their photos.
                </p>
              </div>
            </div>
          ) : selectedPhotos.length === 0 ? (
            <div className="rounded-xl border border-[#e8dfd5] bg-[#faf7f3] p-4">
              <p className="text-sm font-semibold text-[#2c2825]">
                No photos selected
              </p>
              <p className="mt-1 text-xs text-[#887a6d]">
                The customer has submitted their selection, but no original
                photos are marked as selected.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* ASSIGNMENT MANAGEMENT */}

              <section className="space-y-4 rounded-xl border border-[#e8dfd5] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Users size={18} className="text-[#9b654b]" />
                    <div>
                      <h4 className="text-sm font-semibold text-[#2c2825]">
                        Staff photo assignments
                      </h4>
                      <p className="mt-1 text-xs text-[#887a6d]">
                        Assign each selected photo to a staff member.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleRefreshAssignments}
                    disabled={
                      isLoadingStaff ||
                      isLoadingAssignments ||
                      isSavingAssignments
                    }
                    className="inline-flex items-center gap-2 rounded-lg border border-[#e8dfd5] px-3 py-2 text-xs font-medium text-[#65574d] transition hover:bg-[#faf7f3] disabled:opacity-50"
                  >
                    <RefreshCw
                      size={13}
                      className={
                        isLoadingStaff || isLoadingAssignments
                          ? "animate-spin"
                          : ""
                      }
                    />
                    Refresh
                  </button>
                </div>

                {assignmentOverview && (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div className="rounded-lg bg-[#faf7f3] p-3">
                      <p className="text-[11px] text-[#887a6d]">Assigned</p>
                      <p className="mt-1 text-lg font-semibold text-[#2c2825]">
                        {assignmentOverview.counts.assigned}
                      </p>
                    </div>

                    <div className="rounded-lg bg-[#faf7f3] p-3">
                      <p className="text-[11px] text-[#887a6d]">
                        Unassigned
                      </p>
                      <p className="mt-1 text-lg font-semibold text-[#2c2825]">
                        {assignmentOverview.counts.unassigned}
                      </p>
                    </div>

                    <div className="rounded-lg bg-[#faf7f3] p-3">
                      <p className="text-[11px] text-[#887a6d]">
                        In progress
                      </p>
                      <p className="mt-1 text-lg font-semibold text-[#2c2825]">
                        {assignmentOverview.counts.inProgress}
                      </p>
                    </div>

                    <div className="rounded-lg bg-[#faf7f3] p-3">
                      <p className="text-[11px] text-[#887a6d]">Completed</p>
                      <p className="mt-1 text-lg font-semibold text-[#2c2825]">
                        {assignmentOverview.counts.completed}
                      </p>
                    </div>
                  </div>
                )}

                {isLoadingStaff || isLoadingAssignments ? (
                  <div className="flex items-center justify-center gap-2 rounded-lg bg-[#faf7f3] p-6 text-xs text-[#887a6d]">
                    <Loader2
                      size={17}
                      className="animate-spin text-[#9b654b]"
                    />
                    Loading staff and assignment details...
                  </div>
                ) : isStaffError || isAssignmentError ? (
                  <div className="rounded-lg border border-red-100 bg-red-50 p-4">
                    <p className="text-xs text-red-600">
                      Unable to load staff or assignment details.
                    </p>
                    <button
                      type="button"
                      onClick={handleRefreshAssignments}
                      className="mt-2 text-xs font-semibold text-red-700 hover:underline"
                    >
                      Try again
                    </button>
                  </div>
                ) : photographyStaff.length === 0 ? (
                  <div className="rounded-lg border border-[#e8dfd5] bg-[#faf7f3] p-4">
                    <div className="flex items-center gap-2">
                      <Users size={17} className="text-[#9b654b]" />
                      <p className="text-sm font-semibold text-[#2c2825]">
                        No eligible staff found
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-[#887a6d]">
                      There are currently no eligible active staff members
                      available for photo assignments.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-[#887a6d]">
                        {selectedPhotos.length} selected photos ·{" "}
                        {pendingAssignmentCount} without an existing
                        assignment
                      </p>

                      <span className="text-xs text-[#887a6d]">
                        {photographyStaff.length} eligible staff
                      </span>
                    </div>

                    <div className="space-y-3">
                      {selectedPhotos.map((photo, index) => {
                        const assignment = assignmentsByPhoto[photo.id];
                        const status = getAssignmentStatus(
                          assignment?.status,
                        );

                        const selectedStaffId =
                          photoStaffAssignments[photo.id] ?? "";

                        return (
                          <div
                            key={photo.id}
                            className="grid gap-3 rounded-xl border border-[#eee7df] p-3 sm:grid-cols-[76px_1fr]"
                          >
                            <div className="flex gap-3 sm:block">
                              <div className="h-[76px] w-[76px] shrink-0 overflow-hidden rounded-lg bg-[#faf7f3]">
                                <img
                                  src={photo.imageUrl}
                                  alt={
                                    photo.originalFileName ||
                                    `Selected photo ${index + 1}`
                                  }
                                  className="h-full w-full object-cover"
                                />
                              </div>

                              <div className="min-w-0 sm:hidden">
                                <p className="break-words text-xs font-semibold text-[#65574d]">
                                  {photo.originalFileName || "Unnamed photo"}
                                </p>
                                <span
                                  className={`mt-2 inline-flex rounded-full px-2 py-1 text-[10px] font-medium ${status.className}`}
                                >
                                  {status.label}
                                </span>
                              </div>
                            </div>

                            <div className="min-w-0 space-y-3">
                              <div className="hidden flex-wrap items-center justify-between gap-2 sm:flex">
                                <p
                                  className="min-w-0 truncate text-xs font-semibold text-[#65574d]"
                                  title={photo.originalFileName || ""}
                                >
                                  {photo.originalFileName || "Unnamed photo"}
                                </p>

                                <span
                                  className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-medium ${status.className}`}
                                >
                                  {status.label}
                                </span>
                              </div>

                              {assignment && (
                                <p className="text-xs text-[#887a6d]">
                                  Currently assigned to{" "}
                                  <span className="font-semibold text-[#65574d]">
                                    {assignment.staff.fullName}
                                  </span>
                                </p>
                              )}

                              <div className="flex flex-col gap-2 sm:flex-row">
                                <div className="relative min-w-0 flex-1">
                                  <UserPlus
                                    size={15}
                                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9b654b]"
                                  />

                                  <select
                                    value={selectedStaffId}
                                    onChange={(event) =>
                                      handleStaffSelection(
                                        photo.id,
                                        event.target.value,
                                      )
                                    }
                                    className="w-full appearance-none rounded-lg border border-[#e8dfd5] bg-white py-2.5 pl-9 pr-3 text-xs text-[#2c2825] outline-none transition focus:border-[#9b654b]"
                                  >
                                    <option value="">
                                      Select staff member
                                    </option>

                                    {photographyStaff.map((staff) => (
                                      <option
                                        key={staff.id}
                                        value={staff.id}
                                      >
                                        {staff.fullName} — {staff.email}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                {assignment &&
                                  selectedStaffId !== assignment.staff.id && (
                                    <span className="inline-flex items-center gap-1 self-start rounded-lg bg-[#fff7ed] px-3 py-2 text-[11px] font-medium text-[#9b654b] sm:self-center">
                                      <RefreshCw size={12} />
                                      Reassignment
                                    </span>
                                  )}
                              </div>

                              {assignment?.completedAt && (
                                <p className="text-[11px] text-green-700">
                                  Completed{" "}
                                  {new Date(
                                    assignment.completedAt,
                                  ).toLocaleDateString()}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eee7df] pt-4">
                      <p className="text-xs text-[#887a6d]">
                        Choose a staff member for each photo. You can assign
                        different photos to different people.
                      </p>

                      <button
                        type="button"
                        onClick={handleSaveAssignments}
                        disabled={
                          isSavingAssignments ||
                          !selectedPhotos.some(
                            (photo) =>
                              photoStaffAssignments[photo.id] &&
                              photoStaffAssignments[photo.id] !==
                                assignmentsByPhoto[photo.id]?.staff.id,
                          )
                        }
                        className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#9b654b] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#80513d] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isSavingAssignments ? (
                          <>
                            <Loader2
                              size={15}
                              className="animate-spin"
                            />
                            Saving assignments...
                          </>
                        ) : (
                          <>
                            <UserPlus size={15} />
                            Save assignments
                          </>
                        )}
                      </button>
                    </div>
                  </>
                )}
              </section>

              {/* EDITED PHOTO UPLOADS */}

              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles size={17} className="text-[#9b654b]" />
                  <h4 className="text-sm font-semibold text-[#2c2825]">
                    Photos selected by customer
                  </h4>
                </div>

                {selectedPhotos.map((photo, index) => {
                  const edits =
                    gallery?.editedPhotos.filter(
                      (edit) => edit.originalPhotoId === photo.id,
                    ) ?? [];

                  const isUploading = uploadingEditIds.includes(photo.id);

                  return (
                    <div
                      key={photo.id}
                      className="rounded-xl border border-[#e8dfd5] p-4"
                    >
                      <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
                        <div>
                          <div className="relative aspect-square overflow-hidden rounded-lg bg-[#faf7f3]">
                            <img
                              src={photo.imageUrl}
                              alt={
                                photo.caption ||
                                photo.originalFileName ||
                                "Selected original"
                              }
                              className="h-full w-full object-cover"
                            />
                            <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-1 text-[10px] font-semibold text-[#80513d]">
                              Original {index + 1}
                            </span>
                          </div>

                          <p
                            className="mt-2 break-words text-xs font-medium text-[#65574d]"
                            title={photo.originalFileName || ""}
                          >
                            {photo.originalFileName || "Unnamed photo"}
                          </p>
                        </div>

                        <div className="min-w-0 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-[#2c2825]">
                                {photo.caption ||
                                  photo.originalFileName ||
                                  `Selected photo ${index + 1}`}
                              </p>
                              <p className="mt-1 text-xs text-[#887a6d]">
                                {edits.length
                                  ? `${edits.length} edited version(s) uploaded`
                                  : "No edited version uploaded yet"}
                              </p>
                            </div>

                            {edits.length > 0 && (
                              <span className="rounded-full bg-[#f0f7f1] px-2.5 py-1 text-[10px] font-medium text-green-700">
                                Edited
                              </span>
                            )}
                          </div>

                          {edits.length > 0 && (
                            <div className="grid grid-cols-3 gap-2">
                              {edits.map((edit) => (
                                <div key={edit.id} className="space-y-1">
                                  <div className="aspect-square overflow-hidden rounded-lg border border-[#e8dfd5]">
                                    <img
                                      src={edit.imageUrl}
                                      alt={edit.caption || "Edited photograph"}
                                      className="h-full w-full object-cover"
                                    />
                                  </div>
                                  <p className="text-[10px] text-[#887a6d]">
                                    Edited version
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}

                          <label
                            className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#9b654b] px-4 py-2.5 text-xs font-semibold text-[#9b654b] transition hover:bg-[#f8f1eb] ${
                              isUploading
                                ? "pointer-events-none opacity-50"
                                : ""
                            }`}
                          >
                            {isUploading ? (
                              <>
                                <Loader2
                                  size={15}
                                  className="animate-spin"
                                />
                                Uploading edited photo...
                              </>
                            ) : (
                              <>
                                <Camera size={15} />
                                {edits.length
                                  ? "Upload another edit"
                                  : "Upload edited photo"}
                              </>
                            )}

                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              disabled={isUploading}
                              onChange={(event) =>
                                handleEditedPhotoUpload(event, photo.id)
                              }
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BookingPhotoUploadPanel;