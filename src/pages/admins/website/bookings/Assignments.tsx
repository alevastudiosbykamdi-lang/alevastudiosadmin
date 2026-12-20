import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock3,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Search,
  Users,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

import { useStudioBookingGallery } from "@/api/requests/studio-galleries";

import {
  assignPhotographyPhotos,
  getBookingPhotographyAssignments,
  getPhotographyStaff,
  getSelectedPhotographyPhotos,
  reassignPhotographyPhotos,
  type StudioPhotoAssignment,
} from "@/api/requests/assignment";

type AssignmentMap = Record<string, string>;

const PhotographyAssignmentsPage = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [assignments, setAssignments] = useState<AssignmentMap>({});
  const [search, setSearch] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([]);
  const [bulkAssignee, setBulkAssignee] = useState("");

  const {
    data: gallery,
    isLoading: galleryLoading,
    isError: galleryError,
    refetch: refetchGallery,
  } = useStudioBookingGallery(bookingId || "");

  const galleryId = gallery?.id;

  const staffQuery = useQuery({
    queryKey: ["photography-assignment-staff"],
    queryFn: getPhotographyStaff,
  });

  const photosQuery = useQuery({
    queryKey: ["photography-selected-photos", galleryId],
    queryFn: () => getSelectedPhotographyPhotos(galleryId!),
    enabled: !!galleryId,
  });

  const overviewQuery = useQuery({
    queryKey: ["photography-booking-assignments", bookingId],
    queryFn: () => getBookingPhotographyAssignments(bookingId!),
    enabled: !!bookingId,
  });

  const staff = staffQuery.data ?? [];
  const photos = photosQuery.data ?? [];
  const overview = overviewQuery.data;

  // Get the latest assignment for each photo.
  const existingAssignments = useMemo(() => {
    const result: Record<string, StudioPhotoAssignment> = {};

    [...(overview?.assignments ?? [])]
      .sort(
        (a, b) =>
          new Date(a.assignedAt).getTime() -
          new Date(b.assignedAt).getTime()
      )
      .forEach((assignment) => {
        result[assignment.photoId] = assignment;
      });

    return result;
  }, [overview?.assignments]);

  // Initialize selectors using the current backend assignees.
  useEffect(() => {
    if (!overview) return;

    setAssignments((current) => {
      const next = { ...current };

      photos.forEach((photo) => {
        if (next[photo.id] !== undefined) return;

        const existing = existingAssignments[photo.id];

        if (existing) {
          next[photo.id] = existing.staff.id;
        } else {
          next[photo.id] = "";
        }
      });

      return next;
    });
  }, [overview, photos, existingAssignments]);

  // Remove completed photos from any existing bulk selection.
  useEffect(() => {
    setSelectedPhotos((current) =>
      current.filter(
        (photoId) =>
          existingAssignments[photoId]?.status !== "completed"
      )
    );
  }, [existingAssignments]);

  const refreshQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["photography-booking-assignments", bookingId],
      }),
      queryClient.invalidateQueries({
        queryKey: ["photography-selected-photos", galleryId],
      }),
    ]);
  };

  // Save new assignments and reassignment changes.
  const saveMutation = useMutation({
    mutationFn: async () => {
      const newAssignments: {
        photoId: string;
        staffId: string;
      }[] = [];

      const reassigned: {
        photoId: string;
        staffId: string;
      }[] = [];

      Object.entries(assignments).forEach(([photoId, staffId]) => {
        if (!staffId) return;

        const existing = existingAssignments[photoId];

        // Never modify completed assignments.
        if (existing?.status === "completed") return;

        if (!existing) {
          newAssignments.push({ photoId, staffId });
        } else if (existing.staff.id !== staffId) {
          reassigned.push({ photoId, staffId });
        }
      });

      if (newAssignments.length) {
        await assignPhotographyPhotos({
          assignments: newAssignments,
        });
      }

      if (reassigned.length) {
        await reassignPhotographyPhotos({
          assignments: reassigned,
        });
      }

      return {
        assigned: newAssignments.length,
        reassigned: reassigned.length,
      };
    },

    onSuccess: async (result) => {
      await refreshQueries();
      setSelectedPhotos([]);

      toast.success(
        `Saved successfully. ${result.assigned} assigned, ${result.reassigned} reassigned.`
      );
    },

    onError: (error: Error) => {
      toast.error(error.message || "Could not save assignments.");
    },
  });

  // Filter photos.
  const filteredPhotos = useMemo(() => {
    return photos.filter((photo) => {
      const filename = photo.originalFileName || "";

      const matchesSearch = filename
        .toLowerCase()
        .includes(search.toLowerCase());

      const selectedAssignee = assignments[photo.id] ?? "";

      const matchesAssignee =
        assigneeFilter === "all" ||
        (assigneeFilter === "unassigned" && !selectedAssignee) ||
        selectedAssignee === assigneeFilter;

      return matchesSearch && matchesAssignee;
    });
  }, [photos, search, assigneeFilter, assignments]);

  // Count only changes that can actually be saved.
  const pendingChanges = useMemo(() => {
    return Object.entries(assignments).filter(([photoId, staffId]) => {
      if (!staffId) return false;

      const existing = existingAssignments[photoId];

      // Completed assignments are locked.
      if (existing?.status === "completed") return false;

      return !existing || existing.staff.id !== staffId;
    }).length;
  }, [assignments, existingAssignments]);

  const assignedCount = overview?.counts.assigned ?? 0;
  const completedCount = overview?.counts.completed ?? 0;
  const inProgressCount = overview?.counts.inProgress ?? 0;
  const unassignedCount = overview?.counts.unassigned ?? 0;
  const selectedCount = overview?.counts.selected ?? photos.length;

  const getStatus = (photoId: string) => {
    return existingAssignments[photoId]?.status ?? "unassigned";
  };

  const getStatusLabel = (photoId: string) => {
    const assignment = existingAssignments[photoId];
    const status = assignment?.status;

    if (!assignment) return "Unassigned";

    if (
      status === "in_progress" &&
      assignment.editedPhoto?.imageUrl?.trim()
    ) {
      return "Awaiting approval";
    }

    if (status === "completed") return "Completed";
    if (status === "in_progress") return "In progress";
    if (status === "assigned") return "Assigned";

    return "Unassigned";
  };

  const getStatusStyle = (photoId: string) => {
    const assignment = existingAssignments[photoId];
    const status = assignment?.status;

    if (!assignment) {
      return "bg-[#f1ece7] text-[#81766e]";
    }

    if (status === "completed") {
      return "bg-emerald-100 text-emerald-700";
    }

    if (
      status === "in_progress" &&
      assignment.editedPhoto?.imageUrl?.trim()
    ) {
      return "bg-blue-100 text-blue-700";
    }

    if (status === "in_progress") {
      return "bg-amber-100 text-amber-700";
    }

    if (status === "assigned") {
      return "bg-[#29251f] text-white";
    }

    return "bg-[#f1ece7] text-[#81766e]";
  };

  const togglePhoto = (photoId: string) => {
    // Completed photos cannot be selected.
    if (existingAssignments[photoId]?.status === "completed") return;

    setSelectedPhotos((current) =>
      current.includes(photoId)
        ? current.filter((id) => id !== photoId)
        : [...current, photoId]
    );
  };

  const assignSelectedTo = () => {
    if (!bulkAssignee) {
      toast.error("Choose a team member first.");
      return;
    }

    setAssignments((current) => {
      const next = { ...current };

      selectedPhotos.forEach((photoId) => {
        // Extra protection against assigning completed photos.
        if (existingAssignments[photoId]?.status === "completed") {
          return;
        }

        next[photoId] = bulkAssignee;
      });

      return next;
    });

    setSelectedPhotos([]);
    setBulkAssignee("");

    toast.success("Assignee applied to selected photos.");
  };

  const isLoading =
    !bookingId ||
    galleryLoading ||
    staffQuery.isLoading ||
    (!!galleryId &&
      (photosQuery.isLoading || overviewQuery.isLoading));

  const hasError =
    galleryError ||
    staffQuery.isError ||
    photosQuery.isError ||
    overviewQuery.isError;

  const retry = () => {
    refetchGallery();
    staffQuery.refetch();
    photosQuery.refetch();
    overviewQuery.refetch();
  };

  const progressPercentage = selectedCount
    ? Math.min((completedCount / selectedCount) * 100, 100)
    : 0;

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#9b654b]" />
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="font-medium text-red-700">
          Could not load photography assignments.
        </p>

        <button
          onClick={retry}
          className="mt-3 text-sm font-semibold text-red-700 underline"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!gallery) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-[#766b63] hover:text-[#29251f]"
        >
          <ArrowLeft size={17} />
          Back
        </button>

        <div className="rounded-xl border border-dashed border-[#e8dfd7] bg-white px-6 py-14 text-center">
          <ImageIcon size={30} className="mx-auto text-[#c4b5aa]" />

          <p className="mt-3 font-semibold text-[#51463e]">
            No gallery found for this booking
          </p>

          <p className="mt-1 text-sm text-[#9a8e85]">
            Create a gallery before assigning photography edits.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7 pb-10">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            onClick={() => navigate(-1)}
            className="mb-4 flex items-center gap-2 text-sm text-[#766b63] transition hover:text-[#29251f]"
          >
            <ArrowLeft size={17} />
            Back to booking
          </button>

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f7f0e8] text-[#9b654b]">
              <ImageIcon size={21} />
            </div>

            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-[#29251f]">
                Photography Assignments
              </h1>

              <p className="mt-1 text-sm text-[#81766e]">
                Allocate selected gallery photos to your team and track their progress.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={retry}
          className="flex items-center gap-2 rounded-lg border border-[#e8dfd7] px-4 py-2.5 text-sm font-medium text-[#51463e] transition hover:bg-[#faf7f4]"
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {/* BOOKING DETAILS */}
      <div className="rounded-xl border border-[#eee6df] bg-white p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-[#9a8e85]">
          Current booking
        </p>

        <p className="mt-1 text-sm font-semibold text-[#29251f]">
          {gallery.customer?.fullName || "Customer"}
        </p>

        <p className="mt-1 text-xs text-[#8b8078]">
          Booking reference: {bookingId}
        </p>
      </div>

      {/* SUMMARY */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          {
            label: "Selected photos",
            value: selectedCount,
            icon: ImageIcon,
          },
          {
            label: "Assigned",
            value: assignedCount,
            icon: UserPlus,
          },
          {
            label: "Unassigned",
            value: unassignedCount,
            icon: Users,
          },
          {
            label: "In progress",
            value: inProgressCount,
            icon: Clock3,
          },
          {
            label: "Completed",
            value: completedCount,
            icon: CheckCircle2,
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-xl border border-[#eee6df] bg-white p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#8b8078]">
                  {item.label}
                </span>

                <Icon size={17} className="text-[#a17a62]" />
              </div>

              <p className="mt-3 text-2xl font-semibold text-[#29251f]">
                {item.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* PROGRESS */}
      <section className="rounded-xl border border-[#eee6df] bg-white p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-[#29251f]">
              Assignment progress
            </h2>

            <p className="mt-1 text-xs text-[#8b8078]">
              Track the status of all selected photos.
            </p>
          </div>

          <span className="text-sm font-semibold text-[#9b654b]">
            {Math.round(progressPercentage)}%
          </span>
        </div>

        <div className="h-2.5 overflow-hidden rounded-full bg-[#f1ece7]">
          <div
            className="h-full rounded-full bg-[#9b654b] transition-all"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#81766e]">
          <span>{assignedCount} assigned</span>
          <span>{inProgressCount} in progress</span>
          <span>{completedCount} completed</span>
          <span>{unassignedCount} awaiting assignment</span>
        </div>

        {completedCount === selectedCount && selectedCount > 0 && (
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <CheckCircle2 size={17} />
            All selected photos have been completed and approved.
          </div>
        )}
      </section>

      {/* TEAM WORKLOAD */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-[#29251f]">
            Team workload
          </h2>

          <p className="mt-1 text-sm text-[#81766e]">
            See how assignments are distributed across your team.
          </p>
        </div>

        {overview?.staff?.length ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {overview.staff.map((member) => (
              <div
                key={member.staff.id}
                className="rounded-xl border border-[#eee6df] bg-white p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f7f0e8] text-sm font-semibold text-[#9b654b]">
                    {member.staff.fullName
                      .split(" ")
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#29251f]">
                      {member.staff.fullName}
                    </p>

                    <p className="truncate text-xs text-[#8b8078]">
                      {member.staff.email}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#f1ece7] pt-3">
                  <div>
                    <p className="text-lg font-semibold text-[#29251f]">
                      {member.counts.assigned}
                    </p>
                    <p className="text-[11px] text-[#8b8078]">
                      Assigned
                    </p>
                  </div>

                  <div>
                    <p className="text-lg font-semibold text-amber-700">
                      {member.counts.inProgress}
                    </p>
                    <p className="text-[11px] text-[#8b8078]">
                      In progress
                    </p>
                  </div>

                  <div>
                    <p className="text-lg font-semibold text-green-700">
                      {member.counts.completed}
                    </p>
                    <p className="text-[11px] text-[#8b8078]">
                      Completed
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#e8dfd7] p-6 text-center text-sm text-[#8b8078]">
            No assignments have been made yet.
          </div>
        )}
      </section>

      {/* SELECTED PHOTOS */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#29251f]">
              Selected gallery photos
            </h2>

            <p className="mt-1 text-sm text-[#81766e]">
              Select photos individually or assign several photos to one person.
              Completed photos are locked.
            </p>
          </div>

          <span className="text-sm text-[#8b8078]">
            {filteredPhotos.length} photos
          </span>
        </div>

        {/* FILTERS */}
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9b9088]"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by filename..."
              className="w-full rounded-lg border border-[#e8dfd7] bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-[#9b654b]"
            />
          </div>

          <select
            value={assigneeFilter}
            onChange={(event) => setAssigneeFilter(event.target.value)}
            className="rounded-lg border border-[#e8dfd7] bg-white px-3 py-2.5 text-sm text-[#51463e] outline-none focus:border-[#9b654b]"
          >
            <option value="all">All assignees</option>
            <option value="unassigned">Unassigned</option>

            {staff.map((member) => (
              <option key={member.id} value={member.id}>
                {member.fullName}
              </option>
            ))}
          </select>
        </div>

        {/* BULK ASSIGNMENT */}
        {selectedPhotos.length > 0 && (
          <div className="sticky top-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d8ad91] bg-[#fcf8f4] p-4 shadow-sm">
            <div>
              <p className="text-sm font-semibold text-[#29251f]">
                {selectedPhotos.length} photos selected
              </p>

              <button
                onClick={() => setSelectedPhotos([])}
                className="mt-1 text-xs text-[#9b654b] underline"
              >
                Clear selection
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={bulkAssignee}
                onChange={(event) => setBulkAssignee(event.target.value)}
                className="max-w-[220px] rounded-lg border border-[#e8dfd7] bg-white px-3 py-2 text-sm outline-none"
              >
                <option value="">Choose team member</option>

                {staff.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.fullName}
                  </option>
                ))}
              </select>

              <button
                onClick={assignSelectedTo}
                className="rounded-lg bg-[#29251f] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#44382f]"
              >
                Apply assignment
              </button>
            </div>
          </div>
        )}

        {/* PHOTO GRID */}
        {filteredPhotos.length ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filteredPhotos.map((photo) => {
              const currentAssignment = existingAssignments[photo.id];
              const selectedAssignee = assignments[photo.id] ?? "";
              const status = getStatus(photo.id);
              const isCompleted = status === "completed";
              const isSelected = selectedPhotos.includes(photo.id);

              const isChanged =
                !!currentAssignment &&
                !isCompleted &&
                selectedAssignee !== currentAssignment.staff.id;

              const statusLabel = getStatusLabel(photo.id);
              const statusStyle = getStatusStyle(photo.id);

              return (
                <div
                  key={photo.id}
                  className={`overflow-hidden rounded-xl border bg-white transition ${
                    isSelected
                      ? "border-[#9b654b] ring-2 ring-[#d8ad91]/40"
                      : "border-[#eee6df]"
                  }`}
                >
                  <div className="relative aspect-square bg-[#f7f0e8]">
                    <img
                      src={photo.imageUrl}
                      alt={photo.originalFileName || "Selected gallery photo"}
                      className="h-full w-full object-cover"
                    />

                    {!isCompleted && (
                      <button
                        onClick={() => togglePhoto(photo.id)}
                        className={`absolute left-3 top-3 flex h-7 w-7 items-center justify-center rounded-md border shadow-sm transition ${
                          isSelected
                            ? "border-[#9b654b] bg-[#9b654b] text-white"
                            : "border-white bg-white/90 text-[#51463e] hover:bg-white"
                        }`}
                        aria-label={
                          isSelected ? "Deselect photo" : "Select photo"
                        }
                      >
                        {isSelected && <Check size={15} />}
                      </button>
                    )}

                    <div className="absolute right-2 top-2">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusStyle}`}
                      >
                        {statusLabel}
                      </span>
                    </div>

                    {isCompleted && (
                      <div className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-semibold text-white">
                        <CheckCircle2 size={12} />
                        Approved
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 p-3">
                    <div className="min-w-0">
                      <p
                        className="truncate text-xs font-semibold text-[#29251f]"
                        title={photo.originalFileName || "Untitled photo"}
                      >
                        {photo.originalFileName || "Untitled photo"}
                      </p>

                      <p className="mt-1 text-[11px] text-[#9a8e85]">
                        {currentAssignment
                          ? `Assigned ${new Date(
                              currentAssignment.assignedAt
                            ).toLocaleDateString()}`
                          : "Awaiting assignment"}
                      </p>
                    </div>

                    {currentAssignment?.editedPhoto?.imageUrl && (
                      <div className="rounded-lg bg-[#f7f3ef] px-3 py-2">
                        <p className="text-[11px] font-medium text-[#81766e]">
                          Edited photo uploaded
                        </p>

                        <a
                          href={currentAssignment.editedPhoto.imageUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-block text-xs font-semibold text-[#9b654b] underline underline-offset-2"
                        >
                          View edited photo
                        </a>
                      </div>
                    )}

                    {!isCompleted && (
                    
                      <div>
                        <label className="mb-1.5 block text-[11px] font-medium text-[#81766e]">
                          Assign to
                        </label>

                        <select
                          value={selectedAssignee}
                          onChange={(event) =>
                            setAssignments((current) => ({
                              ...current,
                              [photo.id]: event.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-[#e8dfd7] bg-white px-2.5 py-2 text-xs text-[#51463e] outline-none focus:border-[#9b654b]"
                        >
                          <option value="">Choose team member</option>

                          {staff.map((member) => (
                            <option key={member.id} value={member.id}>
                              {member.fullName}
                            </option>
                          ))}
                        </select>

                        {currentAssignment && (
                          <p className="mt-2 text-[10px] text-[#8b8078]">
                            Currently assigned to{" "}
                            <span className="font-semibold text-[#51463e]">
                              {currentAssignment.staff.fullName}
                            </span>
                          </p>
                        )}

                        {isChanged && (
                          <p className="mt-1 text-[10px] font-medium text-[#9b654b]">
                            Reassignment pending
                          </p>
                        )}

                        {status === "in_progress" &&
                          currentAssignment?.editedPhoto?.imageUrl && (
                            <p className="mt-2 text-[10px] font-medium text-blue-700">
                              This photo is waiting for admin approval.
                            </p>
                          )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#e8dfd7] bg-white px-6 py-14 text-center">
            <ImageIcon
              size={30}
              className="mx-auto text-[#c4b5aa]"
            />

            <p className="mt-3 text-sm font-semibold text-[#51463e]">
              No selected photos found
            </p>

            <p className="mt-1 text-xs text-[#9a8e85]">
              Photos selected by the customer will appear here.
            </p>
          </div>
        )}

        {/* SAVE */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eee6df] pt-5">
          <div>
            <p className="text-sm font-semibold text-[#29251f]">
              {pendingChanges} pending changes
            </p>

            <p className="mt-1 text-xs text-[#8b8078]">
              Completed photos cannot be reassigned or modified.
            </p>
          </div>

          <button
            onClick={() => saveMutation.mutate()}
            disabled={pendingChanges === 0 || saveMutation.isPending}
            className="flex items-center gap-2 rounded-lg bg-[#29251f] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#44382f] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {saveMutation.isPending ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <CheckCircle2 size={16} />
                Save assignments
              </>
            )}
          </button>
        </div>
      </section>
    </div>
  );
};

export default PhotographyAssignmentsPage;