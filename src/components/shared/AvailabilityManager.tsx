
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Ban,
  Check,
  Loader2,
  LockKeyhole,
  Unlock,
  Plus,
  Trash2,
  Clock,
  Pencil,
  X,
} from "lucide-react";

import {
  type SharedServiceType,
  // type SharedServiceAvailabilityDate,
  type SharedServiceAvailabilitySlot,
  useGetSharedServiceAvailability,
  useCreateSharedServiceAvailabilityDate,
  useUpdateSharedServiceAvailabilityDate,
  useDeleteSharedServiceAvailabilityDate,
  useCreateSharedServiceAvailabilitySlot,
  useUpdateSharedServiceAvailabilitySlot,
  useDeleteSharedServiceAvailabilitySlot,
} from "@/api/requests/shared-service";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface SharedAvailabilityManagerProps {
  type: SharedServiceType;
  serviceId: string;
}

interface SlotForm {
  startTime: string;
  endTime: string;
  capacity: string;
}

const EMPTY_SLOT_FORM: SlotForm = {
  startTime: "09:00",
  endTime: "10:00",
  capacity: "1",
};

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong.";

const pad = (value: number) => String(value).padStart(2, "0");

const formatDate = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const getMonthStart = (date: Date) =>
  formatDate(new Date(date.getFullYear(), date.getMonth(), 1));

const getMonthEnd = (date: Date) =>
  formatDate(new Date(date.getFullYear(), date.getMonth() + 1, 0));

const formatDisplayDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en-NG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const getCalendarDays = (date: Date) => {
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0);

  const startOffset = firstDay.getDay();
  const totalDays =
    Math.ceil((startOffset + lastDay.getDate()) / 7) * 7;

  return Array.from({ length: totalDays }, (_, index) => {
    const day = index - startOffset + 1;

    if (day < 1 || day > lastDay.getDate()) return null;

    return new Date(date.getFullYear(), date.getMonth(), day);
  });
};

const formatTime = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);

  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(
    "en-NG",
    {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    },
  );
};

const SharedAvailabilityManager = ({
  type,
  serviceId,
}: SharedAvailabilityManagerProps) => {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [selectedDate, setSelectedDate] = useState(formatDate(new Date()));
  const [dateNotes, setDateNotes] = useState("");

  const [slotForm, setSlotForm] =
    useState<SlotForm>(EMPTY_SLOT_FORM);

  const [editingSlotId, setEditingSlotId] = useState<string | null>(
    null,
  );


  const from = getMonthStart(currentMonth);
  const to = getMonthEnd(currentMonth);

  const filters = useMemo(
    () => ({
      from,
      to,
      status: "all" as const,
    }),
    [from, to],
  );

  const {
    data: availabilityDates = [],
    isLoading,
    isError,
  } = useGetSharedServiceAvailability(
    type,
    serviceId,
    filters,
  );

  const createDateMutation =
    useCreateSharedServiceAvailabilityDate();

  const updateDateMutation =
    useUpdateSharedServiceAvailabilityDate();

  const deleteDateMutation =
    useDeleteSharedServiceAvailabilityDate();

  const createSlotMutation =
    useCreateSharedServiceAvailabilitySlot();

  const updateSlotMutation =
    useUpdateSharedServiceAvailabilitySlot();

  const deleteSlotMutation =
    useDeleteSharedServiceAvailabilitySlot();

  const isSaving =
    createDateMutation.isPending ||
    updateDateMutation.isPending ||
    deleteDateMutation.isPending ||
    createSlotMutation.isPending ||
    updateSlotMutation.isPending ||
    deleteSlotMutation.isPending;

  const selectedRecord = availabilityDates.find(
    (item) => item.date === selectedDate,
  );

  const calendarDays = useMemo(
    () => getCalendarDays(currentMonth),
    [currentMonth],
  );

  const today = formatDate(new Date());

  const sortedDates = useMemo(
    () =>
      [...availabilityDates].sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
    [availabilityDates],
  );

 

  const changeMonth = (amount: number) => {
    setCurrentMonth(
      new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() + amount,
        1,
      ),
    );
  };

  const selectDate = (date: Date) => {
    const value = formatDate(date);

    setSelectedDate(value);

    const record = availabilityDates.find(
      (item) => item.date === value,
    );

    setDateNotes(record?.notes ?? "");
    resetSlotForm();
  };

  const goToToday = () => {
    const now = new Date();

    setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    selectDate(now);
  };

  const resetSlotForm = () => {
    setSlotForm(EMPTY_SLOT_FORM);
    setEditingSlotId(null);
  };

  const handleCreateDate = async (isOpen: boolean) => {
    try {
      await createDateMutation.mutateAsync({
        type,
        serviceId,
        payload: {
          date: selectedDate,
          isOpen,
          notes: dateNotes.trim() || null,
        },
      });

      toast.success(
        isOpen
          ? "Date availability created"
          : "Date closed successfully",
      );
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const handleUpdateDate = async (payload: {
    isOpen?: boolean;
    notes?: string | null;
  }) => {
    if (!selectedRecord) return;

    try {
      await updateDateMutation.mutateAsync({
        type,
        serviceId,
        dateId: selectedRecord.id,
        payload,
      });

      toast.success(
        payload.isOpen === undefined
          ? "Note updated successfully"
          : payload.isOpen
            ? "Date reopened successfully"
            : "Date closed successfully",
      );
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const handleDeleteDate = async () => {
    if (!selectedRecord) return;

    const confirmed = window.confirm(
      "Delete this availability date and its slots?",
    );

    if (!confirmed) return;

    try {
      await deleteDateMutation.mutateAsync({
        type,
        serviceId,
        dateId: selectedRecord.id,
      });

      setDateNotes("");
      resetSlotForm();
      toast.success("Availability date deleted");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const handleSaveNotes = () => {
    if (!selectedRecord) return;

    if (dateNotes.trim() === (selectedRecord.notes ?? "")) return;

    handleUpdateDate({
      notes: dateNotes.trim() || null,
    });
  };

  const handleSaveSlot = async () => {
    if (!selectedRecord) return;

    if (!slotForm.startTime || !slotForm.endTime) {
      toast.error("Please enter a start and end time.");
      return;
    }

    if (slotForm.startTime >= slotForm.endTime) {
      toast.error("End time must be after start time.");
      return;
    }

    const capacity = Number(slotForm.capacity);

    if (!Number.isInteger(capacity) || capacity < 1) {
      toast.error("Capacity must be at least 1.");
      return;
    }

    try {
      if (editingSlotId) {
        await updateSlotMutation.mutateAsync({
          type,
          serviceId,
          slotId: editingSlotId,
          payload: {
            startTime: slotForm.startTime,
            endTime: slotForm.endTime,
            capacity,
          },
        });

        toast.success("Time slot updated");
      } else {
        await createSlotMutation.mutateAsync({
          type,
          serviceId,
          dateId: selectedRecord.id,
          payload: {
            startTime: slotForm.startTime,
            endTime: slotForm.endTime,
            capacity,
            isOpen: true,
          },
        });

        toast.success("Time slot created");
      }

      resetSlotForm();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const handleEditSlot = (slot: SharedServiceAvailabilitySlot) => {
    setEditingSlotId(slot.id);

    setSlotForm({
      startTime: slot.startTime,
      endTime: slot.endTime,
      capacity: String(slot.capacity),
    });
  };

  const handleToggleSlot = async (
    slot: SharedServiceAvailabilitySlot,
  ) => {
    try {
      await updateSlotMutation.mutateAsync({
        type,
        serviceId,
        slotId: slot.id,
        payload: {
          isOpen: !slot.isOpen,
        },
      });

      toast.success(
        slot.isOpen ? "Time slot closed" : "Time slot reopened",
      );
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const handleDeleteSlot = async (slotId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this time slot?",
    );

    if (!confirmed) return;

    try {
      await deleteSlotMutation.mutateAsync({
        type,
        serviceId,
        slotId,
      });

      if (editingSlotId === slotId) resetSlotForm();

      toast.success("Time slot deleted");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const closedDatesCount = availabilityDates.filter(
    (item) => !item.isOpen,
  ).length;

  const openDatesCount = availabilityDates.filter(
    (item) => item.isOpen,
  ).length;

  const serviceLabel =
    type === "makeup"
      ? "Makeup"
      : type === "videography"
        ? "Videography"
        : "Rentals";

  return (
    <div className="space-y-7 pb-10">
      {/* Header */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#a08d79]">
            <CalendarDays size={14} />
            Service management
          </div>

          <h1 className="font-serif text-2xl text-[#2c2825] sm:text-3xl">
            {serviceLabel} Availability
          </h1>

          <p className="mt-1 max-w-lg text-sm text-[#887b6e]">
            Manage available dates and booking time slots for this
            service.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-[#e7ded3] bg-white px-4 py-3">
          <Check size={16} className="text-[#718267]" />
          <span className="text-xs text-[#6d5e50]">
            Dates without overrides use default availability
          </span>
        </div>
      </div>

      {/* Overview */}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[#e7ded3] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#887b6e]">
              Open dates this month
            </span>

            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#edf2e9] text-[#718267]">
              <Check size={16} />
            </span>
          </div>

          <p className="mt-3 font-serif text-2xl text-[#2c2825]">
            {isLoading ? "—" : openDatesCount}
          </p>
          <p className="mt-1 text-[11px] text-[#998b7d]">
            Dates with availability overrides
          </p>
        </div>

        <div className="rounded-xl border border-[#e7ded3] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#887b6e]">
              Closed dates this month
            </span>

            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f5eee7] text-[#a17b60]">
              <Ban size={16} />
            </span>
          </div>

          <p className="mt-3 font-serif text-2xl text-[#2c2825]">
            {isLoading ? "—" : closedDatesCount}
          </p>
          <p className="mt-1 text-[11px] text-[#998b7d]">
            Dates unavailable for bookings
          </p>
        </div>

        <div className="rounded-xl border border-[#e7ded3] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#887b6e]">
              Default availability
            </span>

            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#edf2e9] text-[#718267]">
              <CalendarDays size={16} />
            </span>
          </div>

          <p className="mt-3 font-serif text-2xl text-[#2c2825]">
            Automatic
          </p>
          <p className="mt-1 text-[11px] text-[#998b7d]">
            Dates without overrides
          </p>
        </div>
      </div>

      {/* Calendar and selected date */}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Calendar */}

        <div className="rounded-xl border border-[#e7ded3] bg-white">
          <div className="flex flex-col gap-3 border-b border-[#eee6dc] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <h2 className="font-serif text-lg text-[#2c2825]">
                {currentMonth.toLocaleDateString("en-NG", {
                  month: "long",
                  year: "numeric",
                })}
              </h2>

              <p className="mt-0.5 text-[11px] text-[#998b7d]">
                Select a date to manage its availability
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={goToToday}
                className="border-[#e7ded3] text-xs text-[#6d5e50]"
              >
                Today
              </Button>

              <button
                type="button"
                onClick={() => changeMonth(-1)}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-[#e7ded3] text-[#887b6e] hover:bg-[#f5f0ea]"
                aria-label="Previous month"
              >
                <ChevronLeft size={16} />
              </button>

              <button
                type="button"
                onClick={() => changeMonth(1)}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-[#e7ded3] text-[#887b6e] hover:bg-[#f5f0ea]"
                aria-label="Next month"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="p-3 sm:p-5">
            <div className="mb-2 grid grid-cols-7">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                (day) => (
                  <div
                    key={day}
                    className="py-2 text-center text-[10px] font-medium uppercase tracking-wider text-[#a99a89] sm:text-[11px]"
                  >
                    {day}
                  </div>
                ),
              )}
            </div>

            {isLoading ? (
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: 35 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-16 animate-pulse rounded-lg bg-[#f5f0ea] sm:h-24"
                  />
                ))}
              </div>
            ) : isError ? (
              <div className="rounded-lg border border-red-200 bg-red-50 p-5 text-center text-sm text-red-600">
                Unable to load availability. Please try again.
              </div>
            ) : (
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((day, index) => {
                  if (!day) {
                    return (
                      <div
                        key={`empty-${index}`}
                        className="h-16 sm:h-24"
                      />
                    );
                  }

                  const dateString = formatDate(day);

                  const record = availabilityDates.find(
                    (item) => item.date === dateString,
                  );

                  const isSelected = selectedDate === dateString;
                  const isToday = today === dateString;
                  const isClosed = record ? !record.isOpen : false;

                  return (
                    <button
                      key={dateString}
                      type="button"
                      onClick={() => selectDate(day)}
                      className={`relative flex h-16 flex-col items-center rounded-lg border p-1.5 transition sm:h-24 sm:items-start sm:p-2 ${
                        isSelected
                          ? "border-[#8f7963] bg-[#f5f0ea] ring-1 ring-[#8f7963]"
                          : isClosed
                            ? "border-[#ead9ca] bg-[#faf3ed] hover:border-[#c4a98f]"
                            : "border-transparent bg-white hover:border-[#e7ded3] hover:bg-[#fcfaf7]"
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                          isToday
                            ? "bg-[#2c2825] font-semibold text-white"
                            : isSelected
                              ? "font-semibold text-[#2c2825]"
                              : "text-[#65594e]"
                        }`}
                      >
                        {day.getDate()}
                      </span>

                      {record ? (
                        <div className="mt-1.5 flex w-full flex-col items-center gap-1 sm:items-start">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isClosed
                                ? "bg-[#bd8969]"
                                : "bg-[#718267]"
                            }`}
                          />

                          <span
                            className={`hidden text-[10px] sm:block ${
                              isClosed
                                ? "text-[#a17b60]"
                                : "text-[#718267]"
                            }`}
                          >
                            {isClosed ? "Closed" : "Open"}
                          </span>
                        </div>
                      ) : (
                        <span className="mt-2 hidden text-[10px] text-[#9ba58e] sm:block">
                          Default
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-4 border-t border-[#eee6dc] pt-4">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#9ba58e]" />
                <span className="text-[11px] text-[#887b6e]">
                  Open override
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#bd8969]" />
                <span className="text-[11px] text-[#887b6e]">
                  Closed
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full border border-[#cfc3b5]" />
                <span className="text-[11px] text-[#887b6e]">
                  Default
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Selected date panel */}

        <div className="rounded-xl border border-[#e7ded3] bg-white p-5">
          <div className="mb-5">
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#a08d79]">
              Selected date
            </p>

            <h3 className="mt-2 font-serif text-xl text-[#2c2825]">
              {formatDisplayDate(selectedDate)}
            </h3>
          </div>

          {!selectedRecord ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-lg border border-[#e2e9dc] bg-[#f4f7f1] p-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#e7eee0] text-[#718267]">
                  <Check size={17} />
                </div>

                <div>
                  <p className="text-sm font-medium text-[#58694d]">
                    Default availability
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#829075]">
                    No date override has been created.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs text-[#51473e]">
                  Reason / Note (optional)
                </Label>

                <Input
                  value={dateNotes}
                  onChange={(event) =>
                    setDateNotes(event.target.value)
                  }
                  placeholder="e.g. Special availability"
                  className="border-[#e7ded3] bg-white"
                />
              </div>

              <Button
                type="button"
                disabled={isSaving}
                onClick={() => handleCreateDate(true)}
                className="w-full bg-[#2c2825] text-white hover:bg-[#403832]"
              >
                {createDateMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="mr-2 h-4 w-4" />
                )}
                Set up this date
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={() => handleCreateDate(false)}
                className="w-full border-[#e7ded3] text-[#745944]"
              >
                <Ban className="mr-2 h-4 w-4" />
                Close this date
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div
                className={`flex items-center gap-3 rounded-lg border p-3 ${
                  selectedRecord.isOpen
                    ? "border-[#e2e9dc] bg-[#f4f7f1]"
                    : "border-[#ead9ca] bg-[#faf3ed]"
                }`}
              >
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                    selectedRecord.isOpen
                      ? "bg-[#e7eee0] text-[#718267]"
                      : "bg-[#f1e2d6] text-[#a17b60]"
                  }`}
                >
                  {selectedRecord.isOpen ? (
                    <Unlock size={17} />
                  ) : (
                    <LockKeyhole size={17} />
                  )}
                </div>

                <div>
                  <p
                    className={`text-sm font-medium ${
                      selectedRecord.isOpen
                        ? "text-[#58694d]"
                        : "text-[#745944]"
                    }`}
                  >
                    {selectedRecord.isOpen
                      ? "Date is open"
                      : "Date is closed"}
                  </p>

                  <p className="mt-0.5 text-[11px] text-[#998b7d]">
                    {selectedRecord.isOpen
                      ? "This date has an availability override."
                      : "Customers cannot book this date."}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs text-[#51473e]">
                  Reason / Note
                </Label>

                <Input
                  value={dateNotes}
                  onChange={(event) =>
                    setDateNotes(event.target.value)
                  }
                  placeholder="e.g. Studio maintenance"
                  className="border-[#e7ded3] bg-white"
                />

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={
                    isSaving ||
                    dateNotes.trim() ===
                      (selectedRecord.notes ?? "")
                  }
                  onClick={handleSaveNotes}
                  className="w-full border-[#d9cbbb] text-[#66594d]"
                >
                  Save note
                </Button>
              </div>

              <Button
                type="button"
                disabled={isSaving}
                onClick={() =>
                  handleUpdateDate({
                    isOpen: !selectedRecord.isOpen,
                  })
                }
                className="w-full bg-[#2c2825] text-white hover:bg-[#403832]"
              >
                {isSaving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : selectedRecord.isOpen ? (
                  <Ban className="mr-2 h-4 w-4" />
                ) : (
                  <Unlock className="mr-2 h-4 w-4" />
                )}

                {selectedRecord.isOpen
                  ? "Close this date"
                  : "Reopen this date"}
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={handleDeleteDate}
                className="w-full border-red-200 text-red-600 hover:bg-red-50"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete availability record
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Time slots */}

      {selectedRecord && (
        <div className="rounded-xl border border-[#e7ded3] bg-white">
          <div className="flex flex-col gap-3 border-b border-[#eee6dc] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <h2 className="font-serif text-lg text-[#2c2825]">
                Time slots
              </h2>
              <p className="mt-1 text-[11px] text-[#998b7d]">
                Manage booking times and capacity for this date.
              </p>
            </div>

            <span className="rounded-full bg-[#f5eee7] px-3 py-1 text-xs text-[#947c65]">
              {selectedRecord.slots.length}{" "}
              {selectedRecord.slots.length === 1 ? "slot" : "slots"}
            </span>
          </div>

          <div className="grid items-start gap-6 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            {/* Existing slots */}

            <div>
              {selectedRecord.slots.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#e7ded3] py-10 text-center">
                  <Clock
                    size={22}
                    className="mx-auto text-[#a99a89]"
                  />
                  <p className="mt-3 text-sm font-medium text-[#51473e]">
                    No time slots added
                  </p>
                  <p className="mt-1 text-xs text-[#998b7d]">
                    Add booking times for this date.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {[...selectedRecord.slots]
                    .sort((a, b) =>
                      a.startTime.localeCompare(b.startTime),
                    )
                    .map((slot) => (
                      <div
                        key={slot.id}
                        className={`flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between ${
                          slot.isOpen
                            ? "border-[#eee6dc]"
                            : "border-[#ead9ca] bg-[#faf7f3]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#f5eee7] text-[#947c65]">
                            <Clock size={17} />
                          </div>

                          <div>
                            <p className="text-sm font-medium text-[#39322c]">
                              {formatTime(slot.startTime)} –{" "}
                              {formatTime(slot.endTime)}
                            </p>

                            <p className="mt-1 text-[11px] text-[#998b7d]">
                              {slot.bookedCount} booked ·{" "}
                              {slot.remainingCapacity} remaining ·{" "}
                              Capacity {slot.capacity}
                            </p>

                            <p
                              className={`mt-1 text-[10px] font-medium ${
                                slot.isOpen
                                  ? "text-[#718267]"
                                  : "text-[#a17b60]"
                              }`}
                            >
                              {slot.isOpen ? "Open" : "Closed"}
                              {slot.isAvailable
                                ? " · Available for booking"
                                : ""}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={isSaving}
                            onClick={() => handleEditSlot(slot)}
                            className="h-8 w-8 text-[#887b6e]"
                            title="Edit slot"
                          >
                            <Pencil size={15} />
                          </Button>

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={isSaving}
                            onClick={() => handleToggleSlot(slot)}
                            className="h-8 w-8 text-[#887b6e]"
                            title={
                              slot.isOpen ? "Close slot" : "Reopen slot"
                            }
                          >
                            {slot.isOpen ? (
                              <LockKeyhole size={15} />
                            ) : (
                              <Unlock size={15} />
                            )}
                          </Button>

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={isSaving}
                            onClick={() => handleDeleteSlot(slot.id)}
                            className="h-8 w-8 text-red-500 hover:bg-red-50 hover:text-red-600"
                            title="Delete slot"
                          >
                            <Trash2 size={15} />
                          </Button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Add / edit slot */}

            <div className="rounded-lg border border-[#e7ded3] bg-[#fcfaf7] p-4">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-serif text-base text-[#2c2825]">
                  {editingSlotId ? "Edit time slot" : "Add time slot"}
                </h3>

                {editingSlotId && (
                  <button
                    type="button"
                    onClick={resetSlotForm}
                    className="text-[#998b7d] hover:text-[#2c2825]"
                    aria-label="Cancel editing"
                  >
                    <X size={17} />
                  </button>
                )}
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-[#51473e]">
                    Start time
                  </Label>
                  <Input
                    type="time"
                    value={slotForm.startTime}
                    onChange={(event) =>
                      setSlotForm((current) => ({
                        ...current,
                        startTime: event.target.value,
                      }))
                    }
                    className="border-[#e7ded3] bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-[#51473e]">
                    End time
                  </Label>
                  <Input
                    type="time"
                    value={slotForm.endTime}
                    onChange={(event) =>
                      setSlotForm((current) => ({
                        ...current,
                        endTime: event.target.value,
                      }))
                    }
                    className="border-[#e7ded3] bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-[#51473e]">
                    Capacity
                  </Label>
                  <Input
                    type="number"
                    min="1"
                    step="1"
                    value={slotForm.capacity}
                    onChange={(event) =>
                      setSlotForm((current) => ({
                        ...current,
                        capacity: event.target.value,
                      }))
                    }
                    className="border-[#e7ded3] bg-white"
                  />
                </div>

                <Button
                  type="button"
                  disabled={isSaving || !selectedRecord.isOpen}
                  onClick={handleSaveSlot}
                  className="w-full bg-[#2c2825] text-white hover:bg-[#403832]"
                >
                  {createSlotMutation.isPending ||
                  updateSlotMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : editingSlotId ? (
                    <Check className="mr-2 h-4 w-4" />
                  ) : (
                    <Plus className="mr-2 h-4 w-4" />
                  )}

                  {editingSlotId ? "Save changes" : "Add time slot"}
                </Button>

                {!selectedRecord.isOpen && (
                  <p className="text-center text-[11px] text-[#a17b60]">
                    Reopen this date before adding time slots.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Availability dates list */}

      <div className="rounded-xl border border-[#e7ded3] bg-white">
        <div className="flex items-center justify-between border-b border-[#eee6dc] px-5 py-4">
          <div>
            <h2 className="font-serif text-lg text-[#2c2825]">
              Availability dates
            </h2>
            <p className="mt-1 text-[11px] text-[#998b7d]">
              Dates with specific availability settings this month.
            </p>
          </div>

          <span className="rounded-full bg-[#f5eee7] px-3 py-1 text-xs text-[#947c65]">
            {availabilityDates.length}
          </span>
        </div>

        <div className="p-4">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-14 animate-pulse rounded-lg bg-[#f5f0ea]"
                />
              ))}
            </div>
          ) : isError ? (
            <p className="py-5 text-center text-sm text-red-500">
              Unable to load availability dates.
            </p>
          ) : sortedDates.length === 0 ? (
            <div className="py-8 text-center">
              <CalendarDays
                size={22}
                className="mx-auto text-[#a99a89]"
              />
              <p className="mt-3 text-sm font-medium text-[#51473e]">
                No availability overrides this month
              </p>
              <p className="mt-1 text-xs text-[#998b7d]">
                Dates currently use their default availability.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {sortedDates.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedDate(item.date);
                    setDateNotes(item.notes ?? "");
                    resetSlotForm();
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg border p-3 text-left transition ${
                    selectedDate === item.date
                      ? "border-[#bda58e] bg-[#faf5ef]"
                      : "border-[#eee6dc] hover:border-[#d9cbbb] hover:bg-[#fcfaf7]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        item.isOpen
                          ? "bg-[#edf2e9] text-[#718267]"
                          : "bg-[#f5eee7] text-[#a17b60]"
                      }`}
                    >
                      {item.isOpen ? (
                        <Check size={16} />
                      ) : (
                        <Ban size={16} />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#39322c]">
                        {formatDisplayDate(item.date)}
                      </p>

                      <p className="mt-0.5 truncate text-[11px] text-[#998b7d]">
                        {item.notes ||
                          `${item.slots.length} time slots`}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 text-[11px] font-medium ${
                      item.isOpen
                        ? "text-[#718267]"
                        : "text-[#a17b60]"
                    }`}
                  >
                    {item.isOpen ? "Open" : "Closed"}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SharedAvailabilityManager;
