import { useState, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AppDrawer } from "@/components/shared/drawer/DataDrawer";

export const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(
    new Date(),
  );

export const PageTitle = ({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: ReactNode;
}) => (
  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
    <div className="space-y-1">
      <h1 className="text-2xl font-semibold tracking-tight text-[#29251f]">
        {title}
      </h1>
      <p className="text-sm text-muted-foreground">{subtitle}</p>
    </div>
    {action}
  </div>
);

export const ErrorText = ({ error }: { error: Error | null }) =>
  error ? (
    <p role="alert" className="text-sm text-red-600">
      {error.message || "Something went wrong. Please try again."}
    </p>
  ) : null;

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  right?: boolean;
}

export function LedgerTable<T>({
  rows,
  columns,
  rowKey,
  loading,
  failed,
  empty,
  footer,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T, index: number) => string;
  loading?: boolean;
  failed?: boolean;
  empty: string;
  footer?: ReactNode[];
}) {
  if (loading || failed || !rows.length) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center">
        <p
          className={`text-sm ${
            failed ? "text-red-600" : "text-muted-foreground"
          }`}
        >
          {loading
            ? "Loading..."
            : failed
              ? "Unable to load this page."
              : empty}
        </p>
      </div>
    );
  }

  const align = (right?: boolean) => (right ? "text-right" : "text-left");

  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <Table className="min-w-[640px] text-sm tabular-nums">
        <TableHeader>
          <TableRow className="bg-muted/50 hover:bg-muted/50">
            {columns.map((column) => (
              <TableHead
                key={column.header}
                className={`h-12 whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-muted-foreground ${align(
                  column.right,
                )}`}
              >
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>

        <TableBody>
          {rows.map((row, index) => (
            <TableRow key={rowKey(row, index)}>
              {columns.map((column) => (
                <TableCell
                  key={column.header}
                  className={`p-3 align-top ${align(column.right)}`}
                >
                  {column.cell(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>

        {footer && (
          <TableFooter>
            <TableRow>
              {footer.map((value, index) => (
                <TableCell
                  key={index}
                  className={`p-3 font-semibold ${align(
                    columns[index]?.right,
                  )}`}
                >
                  {value}
                </TableCell>
              ))}
            </TableRow>
          </TableFooter>
        )}
      </Table>
    </div>
  );
}

export interface Field {
  name: string;
  label: string;
  type?: "text" | "number" | "date" | "email" | "tel" | "select";
  required?: boolean;
  options?: { value: string; label: string }[];
  /** Only show the field when this returns true. */
  showIf?: (values: Record<string, string>) => boolean;
}

interface FormProps {
  fields: Field[];
  initial: Record<string, string>;
  onSubmit: (values: Record<string, string>) => void;
  onCancel: () => void;
  pending: boolean;
  error: Error | null;
  submitLabel?: string;
}

const RecordForm = ({
  fields,
  initial,
  onSubmit,
  onCancel,
  pending,
  error,
  submitLabel = "Save",
}: FormProps) => {
  const [values, setValues] = useState(initial);
  const visible = fields.filter((field) => field.showIf?.(values) ?? true);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(
      Object.fromEntries(
        visible.map((field) => [
          field.name,
          (values[field.name] ?? "").trim(),
        ]),
      ),
    );
  };

  return (
    <form onSubmit={submit} className="space-y-4 p-5">
      {visible.map((field) => {
        const shared = {
          required: field.required,
          value: values[field.name] ?? "",
          onChange: (event: { target: { value: string } }) =>
            setValues((current) => ({
              ...current,
              [field.name]: event.target.value,
            })),
        };

        return (
          <label key={field.name} className="block space-y-2 text-sm">
            <span>
              {field.label}
              {!field.required && " (optional)"}
            </span>

            {field.type === "select" ? (
              <select
                {...shared}
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="">Select</option>
                {field.options?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : (
              <Input
                {...shared}
                type={field.type ?? "text"}
                {...(field.type === "number" && {
                  min: 0.01,
                  step: "0.01",
                })}
              />
            )}
          </label>
        );
      })}

      <ErrorText error={error} />

      <div className="flex justify-end gap-3 border-t pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>

        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  );
};

export const FormDrawer = ({
  open,
  title,
  ...form
}: FormProps & { open: boolean; title: string }) => (
  <AppDrawer
    open={open}
    onOpenChange={(next: boolean) => {
      if (!next) form.onCancel();
    }}
    title={title}
    width="w-[90%]! sm:max-w-[560px]!"
  >
    {open && <RecordForm {...form} />}
  </AppDrawer>
);