
export const formatMoney = (
  value: number | string | null | undefined,
) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

export const formatNumber = (
  value: number | string | null | undefined,
) =>
  new Intl.NumberFormat("en-NG").format(Number(value) || 0);

export const toChartNumber = (
  value: number | string | null | undefined,
) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const formatLabel = (value?: string | null) => {
  if (!value) return "—";

  return value
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
};

export const formatPaymentMethod = (value?: string | null) => {
  if (!value) return "—";

  const labels: Record<string, string> = {
    bank_transfer: "Bank transfer",
    paystack: "Paystack",
    cash: "Cash",
  };

  return labels[value] ?? formatLabel(value);
};

export const formatStatus = (value?: string | null) => {
  if (!value) return "—";

  return formatLabel(value);
};
