
import type { DateRange } from "@/api/requests/book-keeping";

 interface DateRangePresetOption {
  label: string;
  value: string;
  days?: number;
  months?: number;
}

export const DATE_RANGE_PRESETS: DateRangePresetOption[] = [
  { label: "3 days", value: "3_days", days: 3 },
  { label: "1 week", value: "1_week", days: 7 },
  { label: "2 weeks", value: "2_weeks", days: 14 },
  { label: "1 month", value: "1_month", months: 1 },
  { label: "3 months", value: "3_months", months: 3 },
  { label: "6 months", value: "6_months", months: 6 },
  { label: "9 months", value: "9_months", months: 9 },
  { label: "12 months", value: "12_months", months: 12 },
];

export type DateRangePreset =
  (typeof DATE_RANGE_PRESETS)[number]["value"];
export const getToday = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
  }).format(new Date());

const parseDate = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const formatDateInput = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const subtractDays = (date: Date, days: number) => {
  const result = new Date(date);
  result.setDate(result.getDate() - days);
  return result;
};

const subtractMonths = (date: Date, months: number) => {
  const result = new Date(date);
  const originalDay = result.getDate();

  result.setDate(1);
  result.setMonth(result.getMonth() - months);

  const lastDay = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0,
  ).getDate();

  result.setDate(Math.min(originalDay, lastDay));

  return result;
};

export const getDefaultDateRange = (
  bookkeepingStartDate?: string | null,
): DateRange => {
  const to = getToday();
  const defaultFrom = formatDateInput(
    subtractMonths(parseDate(to), 6),
  );

  return {
    from:
      bookkeepingStartDate && bookkeepingStartDate > defaultFrom
        ? bookkeepingStartDate
        : defaultFrom,
    to,
  };
};

export const getDateRangeForPreset = (
  preset: DateRangePreset,
  bookkeepingStartDate?: string | null,
): DateRange => {
  const to = getToday();
  const selectedPreset = DATE_RANGE_PRESETS.find(
    (item) => item.value === preset,
  );

  if (!selectedPreset) {
    return getDefaultDateRange(bookkeepingStartDate);
  }

  const today = parseDate(to);

  const from = selectedPreset.days
    ? subtractDays(today, selectedPreset.days - 1)
    : subtractMonths(today, selectedPreset.months ?? 0);

  const calculatedFrom = formatDateInput(from);

  return {
    from:
      bookkeepingStartDate && bookkeepingStartDate > calculatedFrom
        ? bookkeepingStartDate
        : calculatedFrom,
    to,
  };
};

export const getMatchingDateRangePreset = (
  range: DateRange,
  bookkeepingStartDate?: string | null,
): DateRangePreset | null => {
  const matchingPreset = DATE_RANGE_PRESETS.find((preset) => {
    const expectedRange = getDateRangeForPreset(
      preset.value,
      bookkeepingStartDate,
    );

    return (
      range.from === expectedRange.from &&
      range.to === expectedRange.to
    );
  });

  return matchingPreset?.value ?? null;
};

export const getDateRangeLabel = (
  range: DateRange,
  bookkeepingStartDate?: string | null,
) => {
  const matchingPreset = getMatchingDateRangePreset(
    range,
    bookkeepingStartDate,
  );

  if (matchingPreset) {
    return DATE_RANGE_PRESETS.find(
      (preset) => preset.value === matchingPreset,
    )?.label ?? "Custom range";
  }

  return "Custom range";
};

export const formatDate = (value?: string | null) => {
  if (!value) return "—";

  const date = new Date(`${value.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

export const formatMonth = (value: string) => {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-NG", {
    month: "short",
    year: "numeric",
  }).format(date);
};
