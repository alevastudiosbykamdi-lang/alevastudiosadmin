import { useState } from "react";
import { CalendarDays, ChevronDown } from "lucide-react";

import type { DateRange } from "@/api/requests/book-keeping";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import {
  DATE_RANGE_PRESETS,
  getDateRangeForPreset,
  getDateRangeLabel,
  type DateRangePreset,
} from "@/utils/book-keeping/dates";

interface DateRangeFilterProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  bookkeepingStartDate?: string | null;
}

type QuickMonthPreset = "this_month" | "last_month" | "last_3_months" | "last_4_months";

const MONTH_PRESETS: { value: QuickMonthPreset; label: string }[] = [
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "last_3_months", label: "Last 3 months" },
  { value: "last_4_months", label: "Last 4 months" },
];

const toDate = (value?: string | null) => {
  if (!value) return undefined;

  const [year, month, day] = value.slice(0, 10).split("-").map(Number);

  return new Date(year, month - 1, day);
};

const toText = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

const pretty = (value?: string) =>
  toDate(value)?.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }) ?? "Select date";

const getMonthRange = (
  preset: QuickMonthPreset,
  bookkeepingStartDate?: string | null
): DateRange => {
  const now = new Date();
  const currentMonthStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    1
  );

  let from: Date;
  let to: Date;

  switch (preset) {
    case "this_month":
      from = currentMonthStart;
      to = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      break;

    case "last_month":
      from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      to = new Date(now.getFullYear(), now.getMonth(), 0);
      break;

    case "last_3_months":
      from = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      to = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      break;

    case "last_4_months":
      from = new Date(now.getFullYear(), now.getMonth() - 3, 1);
      to = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      break;
  }

  const bookkeepingStart = toDate(bookkeepingStartDate);

  if (bookkeepingStart && from < bookkeepingStart) {
    from = bookkeepingStart;
  }

  return {
    from: toText(from),
    to: toText(to),
  };
};

const DateRangeFilter = ({
  value,
  onChange,
  bookkeepingStartDate,
}: DateRangeFilterProps) => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<{ from?: Date; to?: Date }>({});

  const startDate = toDate(bookkeepingStartDate);

  const selectedMonthPreset = MONTH_PRESETS.find((preset) => {
    const range = getMonthRange(preset.value, bookkeepingStartDate);

    return range.from === value.from && range.to === value.to;
  });

  const selectedPreset = DATE_RANGE_PRESETS.find((preset) => {
    const range = getDateRangeForPreset(
      preset.value,
      bookkeepingStartDate
    );

    return range.from === value.from && range.to === value.to;
  });

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setDraft({
        from: toDate(value.from),
        to: toDate(value.to),
      });
    }

    setOpen(next);
  };

  const applyMonthPreset = (preset: QuickMonthPreset) => {
    onChange(getMonthRange(preset, bookkeepingStartDate));
    setOpen(false);
  };

  const applyPreset = (preset: DateRangePreset) => {
    onChange(
      getDateRangeForPreset(preset, bookkeepingStartDate)
    );
    setOpen(false);
  };

  const pickDay = (day: Date) => {
    setDraft((current) => {
      if (!current.from || current.to) {
        return { from: day };
      }

      return day < current.from
        ? { from: day, to: current.from }
        : { from: current.from, to: day };
    });
  };

  const applyDraft = () => {
    if (!draft.from) return;

    onChange({
      from: toText(draft.from),
      to: toText(draft.to ?? draft.from),
    });

    setOpen(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="h-11 gap-3 rounded-full border-[#e5dacd] bg-white px-5 text-[#29251f] shadow-sm hover:bg-[#f7f0e8]"
          >
            <CalendarDays className="h-4 w-4 text-[#9b654b]" />

            <span className="font-medium">
              {pretty(value.from)} – {pretty(value.to)}
            </span>

            <ChevronDown className="h-4 w-4 text-[#887a6d]" />
          </Button>
        </PopoverTrigger>

        <PopoverContent
          align="start"
          className="max-h-[80vh] w-auto max-w-[calc(100vw-2rem)] overflow-auto rounded-2xl border-[#e5dacd] p-0"
        >
          <div className="flex flex-col sm:flex-row">
            <div className="flex flex-wrap gap-1 border-b border-[#e5dacd] bg-[#faf7f2] p-3 sm:w-44 sm:flex-col sm:flex-nowrap sm:border-b-0 sm:border-r">
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#9b654b]">
                Calendar months
              </p>

              {MONTH_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => applyMonthPreset(preset.value)}
                  className={`rounded-lg px-3 py-2 text-left text-sm transition ${
                    selectedMonthPreset?.value === preset.value
                      ? "bg-[#29251f] text-white"
                      : "text-[#5e554c] hover:bg-[#efe6da]"
                  }`}
                >
                  {preset.label}
                </button>
              ))}

              <div className="my-2 border-t border-[#e5dacd]" />

              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#9b654b]">
                Other ranges
              </p>

              {DATE_RANGE_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => applyPreset(preset.value)}
                  className={`rounded-lg px-3 py-2 text-left text-sm transition ${
                    selectedPreset?.value === preset.value
                      ? "bg-[#29251f] text-white"
                      : "text-[#5e554c] hover:bg-[#efe6da]"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div>
              <Calendar
                mode="range"
                numberOfMonths={2}
                defaultMonth={toDate(value.from) ?? new Date()}
                selected={{
                  from: draft.from,
                  to: draft.to,
                }}
                onSelect={(_, day) => pickDay(day)}
                disabled={
                  startDate ? { before: startDate } : undefined
                }
                className="p-3"
              />

              <div className="flex items-center justify-between gap-3 border-t border-[#e5dacd] p-3">
                <p className="text-xs text-[#887a6d]">
                  {!draft.from
                    ? "Pick a start date"
                    : !draft.to
                      ? "Now pick an end date"
                      : `${pretty(toText(draft.from))} – ${pretty(
                          toText(draft.to)
                        )}`}
                </p>

                <Button
                  type="button"
                  size="sm"
                  disabled={!draft.from}
                  onClick={applyDraft}
                  className="bg-[#29251f] hover:bg-[#403a32]"
                >
                  Apply
                </Button>
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      <span className="text-xs text-[#887a6d]">
        {selectedMonthPreset?.label ??
          getDateRangeLabel(value, bookkeepingStartDate)}
      </span>
    </div>
  );
};

export default DateRangeFilter;