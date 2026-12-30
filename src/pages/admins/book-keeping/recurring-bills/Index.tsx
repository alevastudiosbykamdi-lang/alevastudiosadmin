
import { useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  PauseCircle,
  Plus,
  ReceiptText,
  Wallet,
} from "lucide-react";

import {
  useBookkeepingVendors,
  useCreateRecurringBill,
  useExpenseCategories,
  useGenerateRecurringBillExpense,
  useRecurringBills,
  useUpdateRecurringBill,
  type BillFrequency,
  type RecurringBill,
} from "@/api/requests/book-keeping";

import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import {
  ErrorText,
  FormDrawer,
  LedgerTable,
  PageTitle,
  today,
  type Field,
} from "@/components/shared/book-keeping/Ledger";

import { formatDate } from "@/utils/book-keeping/dates";
import { formatLabel, formatMoney } from "@/utils/book-keeping/formatters";

const RecurringBills = () => {
  const { data = [], isLoading, isError } = useRecurringBills();
  const categories = useExpenseCategories().data ?? [];
  const vendors = useBookkeepingVendors().data ?? [];

  const create = useCreateRecurringBill();
  const update = useUpdateRecurringBill();
  const generate = useGenerateRecurringBillExpense();

  const [editing, setEditing] = useState<RecurringBill | "new" | null>(null);
  const [billToGenerate, setBillToGenerate] =
    useState<RecurringBill | null>(null);

  const current = editing && editing !== "new" ? editing : null;

  const activeBills = data.filter((bill) => bill.isActive);
  const pausedBills = data.filter((bill) => !bill.isActive);

  const totalAmount = data.reduce(
    (total, bill) => total + Number(bill.amount || 0),
    0,
  );

  const activeAmount = activeBills.reduce(
    (total, bill) => total + Number(bill.amount || 0),
    0,
  );

  const upcomingBills = useMemo(() => {
    const currentDate = today();

    return activeBills.filter(
      (bill) => bill.nextDueDate.slice(0, 10) >= currentDate,
    );
  }, [activeBills]);

  const open = (bill: RecurringBill | "new") => {
    create.reset();
    update.reset();
    setEditing(bill);
  };

  const fields: Field[] = [
    { name: "name", label: "Bill name", required: true },
    {
      name: "categoryId",
      label: "Category",
      type: "select",
      required: true,
      options: categories
        .filter((category) => category.isActive || category.id === current?.categoryId)
        .map((category) => ({
          value: category.id,
          label: category.name,
        })),
    },
    {
      name: "vendorId",
      label: "Vendor",
      type: "select",
      options: vendors.map((vendor) => ({
        value: vendor.id,
        label: vendor.name,
      })),
    },
    { name: "amount", label: "Amount", type: "number", required: true },
    {
      name: "frequency",
      label: "Frequency",
      type: "select",
      required: true,
      options: ["weekly", "monthly", "quarterly", "yearly"].map((value) => ({
        value,
        label: formatLabel(value),
      })),
    },
    { name: "startDate", label: "Start date", type: "date", required: true },
    {
      name: "nextDueDate",
      label: "Next due date",
      type: "date",
      required: true,
    },
    { name: "endDate", label: "End date", type: "date" },
    { name: "notes", label: "Notes" },
  ];

  const save = (values: Record<string, string>) => {
    const payload = {
      name: values.name,
      categoryId: values.categoryId,
      vendorId: values.vendorId || null,
      amount: Number(values.amount),
      frequency: values.frequency as BillFrequency,
      startDate: values.startDate,
      nextDueDate: values.nextDueDate,
      endDate: values.endDate || null,
      notes: values.notes || null,
    };

    const options = { onSuccess: () => setEditing(null) };

    if (current) update.mutate({ id: current.id, payload }, options);
    else create.mutate(payload, options);
  };

  const summaryCards = [
    {
      title: "Total recurring bills",
      value: data.length,
      detail: "All recorded bill schedules",
      icon: ReceiptText,
      background: "bg-[#f7f0e8]",
      iconBackground: "bg-white",
    },
    {
      title: "Active bills",
      value: activeBills.length,
      detail: `${formatMoney(activeAmount)} scheduled amount`,
      icon: CheckCircle2,
      background: "bg-white",
      iconBackground: "bg-[#e9f4eb]",
    },
    {
      title: "Paused bills",
      value: pausedBills.length,
      detail: "Schedules currently inactive",
      icon: PauseCircle,
      background: "bg-[#f4eee9]",
      iconBackground: "bg-white",
    },
    {
      title: "Upcoming schedules",
      value: upcomingBills.length,
      detail: "Active bills with upcoming due dates",
      icon: CalendarDays,
      background: "bg-white",
      iconBackground: "bg-[#f7f0e8]",
    },
  ];

  return (
    <div className="space-y-6">
      <PageTitle
        title="Recurring Bills"
        subtitle="Manage regular business costs, track upcoming payments and generate expenses from your schedules."
        action={
          <Button onClick={() => open("new")} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Bill
          </Button>
        }
      />

      <ErrorText error={generate.error ?? update.error} />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className={`border border-[#e5dacd] p-4 ${card.background}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-[#887a6d]">{card.title}</p>
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-[#29251f]">
                    {card.value}
                  </p>
                </div>
                <div className={`rounded-lg p-2.5 ${card.iconBackground}`}>
                  <Icon className="h-5 w-5 text-[#9b654b]" />
                </div>
              </div>
              <p className="mt-3 text-xs text-[#887a6d]">{card.detail}</p>
            </div>
          );
        })}
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        <div className="flex items-center justify-between gap-4 border border-[#e5dacd] bg-[#29251f] p-5 text-white">
          <div>
            <p className="text-xs uppercase tracking-wider text-white/60">
              Total scheduled bill value
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {formatMoney(totalAmount)}
            </p>
            <p className="mt-1 text-xs text-white/60">
              Across all recurring bill schedules
            </p>
          </div>
          <Wallet className="h-7 w-7 text-[#d8ad91]" />
        </div>

        <div className="flex items-center justify-between gap-4 border border-[#e5dacd] bg-[#f7f0e8] p-5">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#887a6d]">
              Active scheduled value
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-[#29251f]">
              {formatMoney(activeAmount)}
            </p>
            <p className="mt-1 text-xs text-[#887a6d]">
              Value of currently active schedules
            </p>
          </div>
          <Clock3 className="h-7 w-7 text-[#9b654b]" />
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#29251f]">
              Bill directory
            </h2>
            <p className="text-sm text-muted-foreground">
              Your recurring expense schedules and their next due dates.
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            {data.length} {data.length === 1 ? "schedule" : "schedules"}
          </p>
        </div>

        <LedgerTable
          rows={data}
          rowKey={(bill) => bill.id}
          loading={isLoading}
          failed={isError}
          empty="No recurring bills yet."
          columns={[
            {
              header: "Bill",
              cell: (bill) => (
                <div className="min-w-[150px]">
                  <p className="font-semibold text-[#29251f]">{bill.name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {bill.vendorName || "No vendor assigned"}
                  </p>
                </div>
              ),
            },
            {
              header: "Category",
              cell: (bill) => bill.categoryName,
            },
            {
              header: "Frequency",
              cell: (bill) => (
                <span className="inline-flex rounded-full bg-[#f7f0e8] px-2.5 py-1 text-xs font-medium text-[#76503d]">
                  {formatLabel(bill.frequency)}
                </span>
              ),
            },
            {
              header: "Next due",
              cell: (bill) => (
                <div>
                  <p className="font-medium text-[#29251f]">
                    {formatDate(bill.nextDueDate)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {bill.isActive ? "Scheduled" : "Paused"}
                  </p>
                </div>
              ),
            },
            {
              header: "Amount",
              right: true,
              cell: (bill) => (
                <span className="font-semibold tabular-nums text-[#29251f]">
                  {formatMoney(bill.amount)}
                </span>
              ),
            },
            {
              header: "Status",
              cell: (bill) => (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                    bill.isActive
                      ? "bg-green-50 text-green-700"
                      : "bg-[#f1eeeb] text-[#887a6d]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      bill.isActive ? "bg-green-600" : "bg-[#887a6d]"
                    }`}
                  />
                  {bill.isActive ? "Active" : "Paused"}
                </span>
              ),
            },
            {
              header: "Actions",
              right: true,
              cell: (bill) => (
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => open(bill)}
                  >
                    Edit
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!bill.isActive || generate.isPending}
                    onClick={() => setBillToGenerate(bill)}
                  >
                    Generate expense
                  </Button>

                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={update.isPending}
                    onClick={() =>
                      update.mutate({
                        id: bill.id,
                        payload: { isActive: !bill.isActive },
                      })
                    }
                  >
                    {bill.isActive ? "Pause" : "Resume"}
                  </Button>
                </div>
              ),
            },
          ]}
        />
      </section>

      <FormDrawer
        open={!!editing}
        title={current ? "Edit Recurring Bill" : "Add Recurring Bill"}
        fields={fields}
        initial={{
          name: current?.name ?? "",
          categoryId: current?.categoryId ?? "",
          vendorId: current?.vendorId ?? "",
          amount: current ? String(current.amount) : "",
          frequency: current?.frequency ?? "monthly",
          startDate: current?.startDate.slice(0, 10) ?? today(),
          nextDueDate: current?.nextDueDate.slice(0, 10) ?? today(),
          endDate: current?.endDate?.slice(0, 10) ?? "",
          notes: current?.notes ?? "",
        }}
        onSubmit={save}
        onCancel={() => setEditing(null)}
        pending={create.isPending || update.isPending}
        error={create.error ?? update.error}
      />

      <AlertDialog
        open={!!billToGenerate}
        onOpenChange={(open) => {
          if (!open && !generate.isPending) setBillToGenerate(null);
        }}
      >
        <AlertDialogContent className="max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Generate expense?</AlertDialogTitle>
            <AlertDialogDescription>
              This will create an expense for{" "}
              <strong>{billToGenerate?.name}</strong> worth{" "}
              <strong>
                {billToGenerate ? formatMoney(billToGenerate.amount) : ""}
              </strong>
              .
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={generate.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={generate.isPending}
              onClick={() => {
                if (!billToGenerate) return;

                generate.mutate(billToGenerate.id, {
                  onSuccess: () => setBillToGenerate(null),
                });
              }}
            >
              {generate.isPending ? "Generating..." : "Generate expense"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default RecurringBills;
