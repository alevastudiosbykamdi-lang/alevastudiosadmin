import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useStudioBookingGallery } from "@/api/requests/studio-galleries";
import { imageUpload } from "@/lib/ImageUpload";
import {
  getMyPhotographyAssignments,
  getUnassignedPhotographyPhotos,
  assignPhotographyPhotos,
  updatePhotographyAssignmentStatus,
  type StudioPhotoAssignment,
  type SelectedPhotographyPhoto,
} from "@/api/requests/assignment";
import { getCurrentUser } from "@/api/requests/auth";

type PhotoItem = {
  photo: SelectedPhotographyPhoto;
  assignment?: StudioPhotoAssignment;
  isUnassigned: boolean;
};

const PhotographyMyAssignmentsPage = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();

  const { data: galleryData, isLoading: galleryLoading } =
    useStudioBookingGallery(bookingId || "");

  const gallery = galleryData;
  const galleryId = gallery?.id;

  const [user, setUser] = useState<{
    id: string;
    email: string;
    fullName: string;
    avatarUrl: string | null;
    isActive: boolean;
    phone: string | null;
    role: string;
  } | null>(null);

  const [authLoading, setAuthLoading] = useState(true);
  const [assignments, setAssignments] = useState<StudioPhotoAssignment[]>([]);
  const [unassignedPhotos, setUnassignedPhotos] = useState<
    SelectedPhotographyPhoto[]
  >([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [uploadingPhotoId, setUploadingPhotoId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<PhotoItem | null>(null);

  const userId = user?.id;
  const role = user?.role;
  const isAdmin = role === "admin" || role === "super_admin";

  useEffect(() => {
    const loadUser = async () => {
      try {
        const response = await getCurrentUser();
        // Works whether getCurrentUser returns { data: user } or the user.
        setUser(response?.data ?? response);
      } catch (err) {
        console.error(err);
        setError("Unable to load your account details.");
      } finally {
        setAuthLoading(false);
      }
    };

    loadUser();
  }, []);

  // silent = refresh in the background without swapping the page for the
  // full-screen loader.
  const loadAssignments = async (silent = false) => {
    if (!bookingId) return;

    if (!silent) setLoading(true);
    setError("");

    try {
      const result = await getMyPhotographyAssignments();
      const myAssignments = Array.isArray(result)
        ? result
        : result ?? [];

      setAssignments(
        myAssignments.filter(
          (assignment: StudioPhotoAssignment) =>
            assignment.bookingId === bookingId
        )
      );
    } catch (err) {
      console.error(err);
      setError("Unable to load your photo assignments.");
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const loadUnassignedPhotos = async () => {
    if (!galleryId || !isAdmin) return;

    try {
      const result = await getUnassignedPhotographyPhotos(galleryId);
      setUnassignedPhotos(
        Array.isArray(result) ? result : result ?? []
      );
    } catch (err) {
      console.error(err);
      setError("Unable to load unassigned photos.");
    }
  };

  // "My assignments" doesn't depend on the user object, so load it right away.
  useEffect(() => {
    loadAssignments();
  }, [bookingId]);

  // Unassigned photos need the admin role and the gallery id.
  useEffect(() => {
    if (galleryId && isAdmin) {
      loadUnassignedPhotos();
    }
  }, [galleryId, isAdmin]);

  const photos = useMemo<PhotoItem[]>(() => {
    const assigned: PhotoItem[] = assignments.map((assignment) => ({
      photo: {
        id: assignment.photoId,
        imageUrl: assignment.imageUrl,
        imagePublicId: assignment.imagePublicId,
        originalFileName: assignment.originalFileName,
        caption: null,
        sortOrder: 0,
        createdAt: assignment.assignedAt,
        updatedAt: assignment.assignedAt,
      },
      assignment,
      isUnassigned: false,
    }));

    const unassigned: PhotoItem[] = isAdmin
      ? unassignedPhotos.map((photo) => ({
          photo,
          isUnassigned: true,
        }))
      : [];

    return [...assigned, ...unassigned];
  }, [assignments, unassignedPhotos, isAdmin]);

  const filteredPhotos = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return photos;

    return photos.filter((item) =>
      (item.photo.originalFileName || "unnamed photo")
        .toLowerCase()
        .includes(query)
    );
  }, [photos, search]);

  const assignedCount = assignments.length;
  const completedCount = assignments.filter(
    (item) => item.status === "completed"
  ).length;
  const inProgressCount = assignments.filter(
    (item) => item.status === "in_progress"
  ).length;

  const openUpload = (item: PhotoItem) => {
    setSelectedPhoto(item);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file || !selectedPhoto) return;

    const item = selectedPhoto;
    const photoId = item.photo.id;

    setUploadingPhotoId(photoId);
    setError("");
    setSuccess("");

    try {
      const uploaded = await imageUpload(file);

      let assignmentId = item.assignment?.id;

      if (item.isUnassigned) {
        if (!userId) {
          throw new Error("Unable to identify the logged-in admin.");
        }

        const assignmentResult = await assignPhotographyPhotos({
          assignments: [{ photoId, staffId: userId }],
        });

        const createdAssignments = Array.isArray(assignmentResult)
          ? assignmentResult
          : assignmentResult ?? [];

        const createdAssignment = createdAssignments.find(
          (assignment: StudioPhotoAssignment) =>
            assignment.photoId === photoId
        );

        assignmentId = createdAssignment?.id;

        if (!assignmentId) {
          const refreshed = await getMyPhotographyAssignments();
          const refreshedAssignments = Array.isArray(refreshed)
            ? refreshed
            : refreshed ?? [];

          const created = refreshedAssignments.find(
            (assignment: StudioPhotoAssignment) =>
              assignment.bookingId === bookingId &&
              assignment.photoId === photoId
          );

          assignmentId = created?.id;
        }
      }

      if (!assignmentId) {
        throw new Error("Could not find the photo assignment.");
      }

      await updatePhotographyAssignmentStatus({
        assignmentId,
        payload: {
          status: "in_progress",
          editedPhoto: {
            imageUrl: uploaded.secureUrl,
            imagePublicId: uploaded.publicId ?? "",
          },
        },
      });

      setSuccess("Edited photo uploaded successfully.");
      setSelectedPhoto(null);

      await loadAssignments(true);

      if (isAdmin) {
        await loadUnassignedPhotos();
      }
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Unable to upload the edited photo.");
    } finally {
      setUploadingPhotoId(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  if (!bookingId) {
    return (
      <div className="p-6 text-sm text-red-600">
        Booking ID is missing from the URL.
      </div>
    );
  }

  if (authLoading || galleryLoading || loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="text-sm text-[#756b63]">
          Loading photo assignments...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f0e8] px-4 py-6 md:px-8">
      <div className="mx-auto max-w-7xl">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-6 flex items-center gap-2 text-sm font-medium text-[#756b63] transition hover:text-[#29251f]"
        >
          <span aria-hidden="true">←</span>
          Back
        </button>

        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#9b654b]">
              Photography workspace
            </p>

            <h1 className="text-2xl font-semibold text-[#29251f] md:text-3xl">
              My Photo Assignments
            </h1>

            <p className="mt-2 text-sm text-[#756b63]">
              View your assigned photos and upload their edited versions.
            </p>
          </div>

          <div className="rounded-xl border border-[#e8d9cc] bg-white px-4 py-3">
            <p className="text-xs text-[#8a7b70]">Booking reference</p>
            <p className="mt-1 text-sm font-semibold text-[#29251f]">
              {bookingId}
            </p>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          <div className="rounded-xl border border-[#eaded4] bg-white p-4">
            <p className="text-xs text-[#8a7b70]">My assignments</p>
            <p className="mt-2 text-2xl font-semibold text-[#29251f]">
              {assignedCount}
            </p>
          </div>

          <div className="rounded-xl border border-[#eaded4] bg-white p-4">
            <p className="text-xs text-[#8a7b70]">In progress</p>
            <p className="mt-2 text-2xl font-semibold text-[#9b654b]">
              {inProgressCount}
            </p>
          </div>

          <div className="rounded-xl border border-[#eaded4] bg-white p-4">
            <p className="text-xs text-[#8a7b70]">Completed</p>
            <p className="mt-2 text-2xl font-semibold text-[#29251f]">
              {completedCount}
            </p>
          </div>

          {isAdmin && (
            <div className="rounded-xl border border-[#eaded4] bg-white p-4">
              <p className="text-xs text-[#8a7b70]">Unassigned photos</p>
              <p className="mt-2 text-2xl font-semibold text-[#29251f]">
                {unassignedPhotos.length}
              </p>
            </div>
          )}
        </div>

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9b8b7e]">
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m16 16 4 4" />
              </svg>
            </span>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by original filename..."
              className="w-full rounded-xl border border-[#e4d5c9] bg-white py-3 pl-11 pr-4 text-sm text-[#29251f] outline-none transition placeholder:text-[#a99b90] focus:border-[#9b654b]"
            />
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={async () => {
              setRefreshing(true);
              await Promise.all([
                loadAssignments(true),
                isAdmin ? loadUnassignedPhotos() : Promise.resolve(),
              ]);
              setRefreshing(false);
            }}
            className="rounded-xl border border-[#d9c5b6] bg-white px-5 py-3 text-sm font-medium text-[#6c5142] transition hover:bg-[#fbf7f3] disabled:opacity-60"
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {isAdmin && unassignedPhotos.length > 0 && (
          <div className="mb-5 rounded-xl border border-[#e6d3c3] bg-[#fdf9f5] px-4 py-3">
            <p className="text-sm font-medium text-[#6c5142]">
              Unassigned photos
            </p>
            <p className="mt-1 text-xs leading-5 text-[#8a7b70]">
              You can upload an edited version of an unassigned photo. It will
              first be assigned to you so the assignment history is preserved.
            </p>
          </div>
        )}

        {filteredPhotos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#ddcbbd] bg-white px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#f7f0e8] text-[#9b654b]">
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="m21 15-5-5L5 21" />
              </svg>
            </div>

            <h2 className="text-base font-semibold text-[#29251f]">
              {search ? "No matching photos" : "No photos available"}
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-[#8a7b70]">
              {search
                ? "Try another filename or a shorter search term."
                : isAdmin
                  ? "There are currently no assignments or unassigned selected photos for this booking."
                  : "You don't have any photos assigned to you for this booking yet."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPhotos.map((item) => {
              const assignment = item.assignment;
              const isCompleted = assignment?.status === "completed";
              const isUploading = uploadingPhotoId === item.photo.id;

              return (
                <div
                  key={item.photo.id}
                  className="overflow-hidden rounded-2xl border border-[#eaded4] bg-white"
                >
                  <div className="relative aspect-[4/3] bg-[#eee5dc]">
                    <img
                      src={item.photo.imageUrl}
                      alt={item.photo.originalFileName || "Original photo"}
                      className="h-full w-full object-cover"
                    />

                    <div className="absolute left-3 top-3">
                      {item.isUnassigned ? (
                        <span className="rounded-full bg-[#fff4e8] px-3 py-1.5 text-xs font-medium text-[#9b654b]">
                          Unassigned
                        </span>
                      ) : (
                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                            isCompleted
                              ? "bg-green-100 text-green-700"
                              : assignment?.status === "in_progress"
                                ? "bg-blue-100 text-blue-700"
                                : "bg-[#fff4e8] text-[#9b654b]"
                          }`}
                        >
                          {assignment?.status === "completed"
                            ? "Completed"
                            : assignment?.status === "in_progress"
                              ? "In progress"
                              : "Assigned"}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9b654b]">
                      Original filename
                    </p>

                    <p
                      className="mt-1 break-all text-sm font-medium text-[#29251f]"
                      title={item.photo.originalFileName || "Unnamed photo"}
                    >
                      {item.photo.originalFileName || "Unnamed photo"}
                    </p>

                    {assignment && (
                      <div className="mt-3 flex items-center justify-between border-t border-[#f0e8e1] pt-3 text-xs text-[#8a7b70]">
                        <span>Assigned to</span>
                        <span className="font-medium text-[#51443b]">
                          {assignment.staff?.fullName || "You"}
                        </span>
                      </div>
                    )}

                    {isCompleted && assignment?.editedPhoto && (
                      <div className="mt-3">
                        <p className="mb-2 text-xs font-medium text-green-700">
                          Edited version uploaded
                        </p>
                        <a
                          href={assignment.editedPhoto.imageUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-medium text-[#9b654b] underline underline-offset-4"
                        >
                          View edited photo
                        </a>
                      </div>
                    )}

                    <div className="mt-4 flex flex-col gap-2">
                      {assignment && !isCompleted && (
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={() => openUpload(item)}
                          className="w-full rounded-lg bg-[#29251f] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#493b31] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isUploading
                            ? "Uploading..."
                            : "Upload edited photo"}
                        </button>
                      )}

                      {item.isUnassigned && isAdmin && (
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={() => openUpload(item)}
                          className="w-full rounded-lg bg-[#29251f] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#493b31] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isUploading
                            ? "Uploading..."
                            : "Take responsibility & upload"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>
    </div>
  );
};

export default PhotographyMyAssignmentsPage;