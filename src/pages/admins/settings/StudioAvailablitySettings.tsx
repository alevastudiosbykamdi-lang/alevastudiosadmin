
import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  useStudioOperatingHours,
  useUpdateStudioOperatingHours,
  useStudioHourlyCapacity,
  useUpdateStudioHourlyCapacity,
  type StudioOperatingHours,
  type StudioDay,
} from "@/api/requests/admin-settings";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const days: { key: StudioDay; label: string }[] = [
  { key: "monday", label: "Monday" },
  { key: "tuesday", label: "Tuesday" },
  { key: "wednesday", label: "Wednesday" },
  { key: "thursday", label: "Thursday" },
  { key: "friday", label: "Friday" },
  { key: "saturday", label: "Saturday" },
  { key: "sunday", label: "Sunday" },
];

const defaultHours: StudioOperatingHours = {
  monday: { isOpen: true, openingTime: "09:00", closingTime: "19:00" },
  tuesday: { isOpen: true, openingTime: "09:00", closingTime: "19:00" },
  wednesday: { isOpen: true, openingTime: "09:00", closingTime: "19:00" },
  thursday: { isOpen: true, openingTime: "09:00", closingTime: "19:00" },
  friday: { isOpen: true, openingTime: "09:00", closingTime: "19:00" },
  saturday: { isOpen: true, openingTime: "09:00", closingTime: "19:00" },
  sunday: { isOpen: true, openingTime: "13:00", closingTime: "19:00" },
};

const getValidHours = (
  data?: Partial<StudioOperatingHours> | null,
): StudioOperatingHours => {
  return Object.fromEntries(
    days.map(({ key }) => [
      key,
      {
        ...defaultHours[key],
        ...(data?.[key] ?? {}),
      },
    ]),
  ) as StudioOperatingHours;
};

const StudioAvailabilitySettings = () => {
  const hoursQuery = useStudioOperatingHours();
  const capacityQuery = useStudioHourlyCapacity();

  const updateHours = useUpdateStudioOperatingHours();
  const updateCapacity = useUpdateStudioHourlyCapacity();

  const [hours, setHours] = useState<StudioOperatingHours>(defaultHours);
  const [capacity, setCapacity] = useState("4");

  useEffect(() => {
    if (hoursQuery.data) {
      setHours(getValidHours(hoursQuery.data));
    }
  }, [hoursQuery.data]);

  useEffect(() => {
    if (capacityQuery.data !== undefined && capacityQuery.data !== null) {
      setCapacity(String(capacityQuery.data));
    }
  }, [capacityQuery.data]);

  const updateDay = (
    day: StudioDay,
    field: "isOpen" | "openingTime" | "closingTime",
    value: boolean | string,
  ) => {
    setHours((current) => ({
      ...current,
      [day]: {
        ...current[day],
        [field]: value,
      },
    }));
  };

  const handleSave = async () => {
    const capacityValue = Number(capacity);

    if (!Number.isInteger(capacityValue) || capacityValue < 1) {
      toast.error("Hourly capacity must be a positive whole number.");
      return;
    }

    for (const { key, label } of days) {
      const schedule = hours[key];

      if (!schedule) {
        toast.error(`Missing operating hours for ${label}.`);
        return;
      }

      if (!schedule.isOpen) continue;

      const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

      if (
        !timePattern.test(schedule.openingTime) ||
        !timePattern.test(schedule.closingTime)
      ) {
        toast.error(`Enter valid opening and closing times for ${label}.`);
        return;
      }

      if (schedule.closingTime <= schedule.openingTime) {
        toast.error(
          `${label}: closing time must be later than opening time.`,
        );
        return;
      }
    }

    try {
      await Promise.all([
        updateHours.mutateAsync({
          valueJson: hours,
        }),
        updateCapacity.mutateAsync({
          value: capacityValue,
        }),
      ]);

      toast.success("Studio availability settings updated");
    } catch {
      toast.error("Unable to update Studio availability settings");
    }
  };

  const isLoading = hoursQuery.isLoading || capacityQuery.isLoading;
  const hasError = hoursQuery.isError || capacityQuery.isError;
  const isSaving = updateHours.isPending || updateCapacity.isPending;

  if (isLoading) {
    return (
      <p className="text-xs text-[#918477]">
        Loading Studio availability...
      </p>
    );
  }

  if (hasError) {
    return (
      <p className="text-xs text-red-600">
        Unable to load Studio availability settings.
      </p>
    );
  }

  return (
    <div className="space-y-7">
      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-[#29251f]">
          Hourly booking capacity
        </h3>

        <p className="text-xs text-[#918477]">
          Maximum number of Studio bookings allowed in the same occupied hour.
        </p>

        <div className="max-w-xs">
          <Input
            type="number"
            min="1"
            step="1"
            value={capacity}
            onChange={(event) => setCapacity(event.target.value)}
            className="rounded-none border-[#d9cebf] text-xs"
          />
        </div>
      </section>

      <section className="space-y-4 border-t border-[#ded4c6] pt-6">
        <div>
          <h3 className="text-sm font-semibold text-[#29251f]">
            Weekly operating hours
          </h3>

          <p className="mt-1 text-xs text-[#918477]">
            Set the opening and closing times for each day.
          </p>
        </div>

        <div className="space-y-3">
          {days.map(({ key, label }) => {
            const schedule = hours[key] ?? defaultHours[key];

            return (
              <div
                key={key}
                className="grid gap-4 border border-[#e5dbcf] p-4 md:grid-cols-[120px_100px_minmax(0,1fr)_minmax(0,1fr)] md:items-center"
              >
                <p className="text-xs font-semibold text-[#29251f]">
                  {label}
                </p>

                <label className="flex items-center gap-2 text-xs text-[#655b51]">
                  <input
                    type="checkbox"
                    checked={schedule.isOpen}
                    onChange={(event) =>
                      updateDay(key, "isOpen", event.target.checked)
                    }
                    className="h-4 w-4 accent-[#29251f]"
                  />
                  {schedule.isOpen ? "Open" : "Closed"}
                </label>

                <div className="space-y-1">
                  <label className="text-[10px] text-[#918477]">
                    Opens
                  </label>

                  <Input
                    type="time"
                    value={schedule.openingTime}
                    disabled={!schedule.isOpen}
                    onChange={(event) =>
                      updateDay(key, "openingTime", event.target.value)
                    }
                    className="rounded-none border-[#d9cebf] text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-[#918477]">
                    Closes
                  </label>

                  <Input
                    type="time"
                    value={schedule.closingTime}
                    disabled={!schedule.isOpen}
                    onChange={(event) =>
                      updateDay(key, "closingTime", event.target.value)
                    }
                    className="rounded-none border-[#d9cebf] text-xs"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="flex justify-end border-t border-[#ded4c6] pt-5">
        <Button
          onClick={handleSave}
          disabled={isSaving}
          className="rounded-none bg-[#29251f] text-xs hover:bg-[#453a32]"
        >
          {isSaving ? "Saving..." : "Save availability settings"}
        </Button>
      </div>
    </div>
  );
};

export default StudioAvailabilitySettings;
