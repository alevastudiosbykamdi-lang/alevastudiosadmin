
import { useMemo, useState } from "react";
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Mail,
  MapPin,
  Phone,
  Plus,
  ReceiptText,
  Users,
  Wallet,
} from "lucide-react";

import {
  useBookkeepingVendors,
  useCreateVendor,
  useUpdateVendor,
  useVendorPayments,
  type DateRange,
  type Vendor,
} from "@/api/requests/book-keeping";
import { Button } from "@/components/ui/button";
import DateRangeFilter from "@/components/shared/book-keeping/DateRangeFilter";
import {
  ErrorText,
  FormDrawer,
  LedgerTable,
  PageTitle,
  type Field,
} from "@/components/shared/book-keeping/Ledger";
import { formatDate, getDefaultDateRange } from "@/utils/book-keeping/dates";
import { formatLabel, formatMoney } from "@/utils/book-keeping/formatters";

const FIELDS: Field[] = [
  { name: "name", label: "Vendor name", required: true },
  { name: "contactPerson", label: "Contact person" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "email", label: "Email", type: "email" },
  { name: "address", label: "Address" },
  { name: "notes", label: "Notes" },
];

const Vendors = () => {
  const { data = [], isLoading, isError } = useBookkeepingVendors();
  const create = useCreateVendor();
  const update = useUpdateVendor();

  const [editing, setEditing] = useState<Vendor | "new" | null>(null);
  const [viewing, setViewing] = useState<Vendor | null>(null);
  const [range, setRange] = useState<DateRange>(getDefaultDateRange);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");

  const payments = useVendorPayments(viewing?.id ?? "", range);

  const open = (vendor: Vendor | "new") => {
    create.reset();
    update.reset();
    setEditing(vendor);
  };

  const current = editing && editing !== "new" ? editing : null;

  const save = (values: Record<string, string>) => {
    const payload = {
      name: values.name,
      contactPerson: values.contactPerson || null,
      phone: values.phone || null,
      email: values.email || null,
      address: values.address || null,
      notes: values.notes || null,
    };

    const options = { onSuccess: () => setEditing(null) };

    if (current) update.mutate({ id: current.id, payload }, options);
    else create.mutate(payload, options);
  };

  const filteredVendors = useMemo(() => {
    return data.filter((vendor) => {
      const query = search.toLowerCase();

      const matchesSearch =
        !query ||
        [
          vendor.name,
          vendor.contactPerson,
          vendor.phone,
          vendor.email,
        ].some((value) => value?.toLowerCase().includes(query));

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && vendor.isActive) ||
        (statusFilter === "inactive" && !vendor.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [data, search, statusFilter]);

  const activeCount = data.filter((vendor) => vendor.isActive).length;
  const inactiveCount = data.length - activeCount;

  const paymentTotal = (payments.data ?? []).reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0,
  );

  const averagePayment =
    payments.data?.length ? paymentTotal / payments.data.length : 0;

  return (
    <div className="space-y-7">
      <PageTitle
        title="Vendors"
        subtitle="Manage the people and businesses your studio works with and pays."
        action={
          <Button onClick={() => open("new")} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Vendor
          </Button>
        }
      />

      <ErrorText error={update.error} />

      {/* Overview */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Total vendors</p>
            <div className="rounded-lg bg-muted p-2.5">
              <Users className="h-5 w-5 text-muted-foreground" />
            </div>
          </div>
          <p className="mt-4 text-2xl font-semibold tabular-nums">
            {isLoading ? "—" : data.length}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            All registered vendors
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-900 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
              Active vendors
            </p>
            <CheckCircle2 className="h-5 w-5 text-emerald-700 dark:text-emerald-300" />
          </div>
          <p className="mt-4 text-2xl font-semibold tabular-nums text-emerald-900 dark:text-emerald-200">
            {isLoading ? "—" : activeCount}
          </p>
          <p className="mt-1 text-xs text-emerald-800/70 dark:text-emerald-300/70">
            Currently available for use
          </p>
        </div>

        <div className="rounded-xl border bg-[#f7f0e8]/80 p-5 dark:bg-muted/30">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Inactive vendors</p>
            <Building2 className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="mt-4 text-2xl font-semibold tabular-nums">
            {isLoading ? "—" : inactiveCount}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Vendors currently deactivated
          </p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Vendor directory</p>
            <Wallet className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="mt-4 text-2xl font-semibold tabular-nums">
            {isLoading ? "—" : filteredVendors.length}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Vendors matching your filters
          </p>
        </div>
      </div>

      {/* Vendor directory */}
      <section className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Vendor directory</h2>
            <p className="text-sm text-muted-foreground">
              Keep track of your studio's suppliers and service providers.
            </p>
          </div>
          <span className="text-sm text-muted-foreground">
            {filteredVendors.length}{" "}
            {filteredVendors.length === 1 ? "vendor" : "vendors"}
          </span>
        </div>

        <div className="rounded-xl border bg-card p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search vendors, contacts, phone or email..."
              className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring md:max-w-md"
            />

            <div className="flex flex-wrap gap-2">
              {(["all", "active", "inactive"] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-lg border px-3 py-2 text-sm capitalize transition-colors ${
                    statusFilter === status
                      ? "border-[#29251f] bg-[#29251f] font-medium text-white"
                      : "bg-background text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </div>

        <LedgerTable
          rows={filteredVendors}
          rowKey={(vendor) => vendor.id}
          loading={isLoading}
          failed={isError}
          empty="No vendors match your search."
          columns={[
            {
              header: "Vendor",
              cell: (vendor) => (
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#f7f0e8] text-[#9b654b] dark:bg-muted">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold">{vendor.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {vendor.contactPerson || "No contact person"}
                    </p>
                  </div>
                </div>
              ),
            },
            {
              header: "Contact details",
              cell: (vendor) => (
                <div className="space-y-1.5">
                  {vendor.phone && (
                    <p className="flex items-center gap-2 text-sm">
                      <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                      {vendor.phone}
                    </p>
                  )}
                  {vendor.email && (
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mail className="h-3.5 w-3.5" />
                      {vendor.email}
                    </p>
                  )}
                  {!vendor.phone && !vendor.email && "—"}
                </div>
              ),
            },
            {
              header: "Address",
              cell: (vendor) =>
                vendor.address ? (
                  <span className="flex max-w-48 items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{vendor.address}</span>
                  </span>
                ) : (
                  "—"
                ),
            },
            {
              header: "Status",
              cell: (vendor) => (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                    vendor.isActive
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      vendor.isActive ? "bg-emerald-600" : "bg-muted-foreground"
                    }`}
                  />
                  {vendor.isActive ? "Active" : "Inactive"}
                </span>
              ),
            },
            {
              header: "Actions",
              right: true,
              cell: (vendor) => (
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setViewing(vendor)}
                  >
                    <ReceiptText className="mr-1.5 h-3.5 w-3.5" />
                    Payments
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => open(vendor)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={update.isPending}
                    onClick={() =>
                      update.mutate({
                        id: vendor.id,
                        payload: { isActive: !vendor.isActive },
                      })
                    }
                  >
                    {vendor.isActive ? "Deactivate" : "Activate"}
                  </Button>
                </div>
              ),
            },
          ]}
        />
      </section>

      {/* Vendor payment activity */}
      {viewing && (
        <section className="space-y-5 rounded-xl border bg-card p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-[#f7f0e8] p-3 text-[#9b654b] dark:bg-muted">
                <ReceiptText className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Vendor payment activity
                </p>
                <h2 className="mt-1 text-lg font-semibold">{viewing.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Payment history and amounts recorded for this vendor.
                </p>
              </div>
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setViewing(null)}
            >
              Close
            </Button>
          </div>

          <div className="flex flex-col gap-3 rounded-lg bg-muted/40 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Payment date range</span>
            </div>
            <DateRangeFilter value={range} onChange={setRange} />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border bg-[#f7f0e8]/70 p-4 dark:bg-muted/30">
              <p className="text-sm text-muted-foreground">Total paid</p>
              <p className="mt-2 text-xl font-semibold tabular-nums">
                {payments.isLoading ? "—" : formatMoney(paymentTotal)}
              </p>
            </div>
            <div className="rounded-lg border bg-card p-4">
              <p className="text-sm text-muted-foreground">Payments recorded</p>
              <p className="mt-2 text-xl font-semibold tabular-nums">
                {payments.isLoading ? "—" : payments.data?.length ?? 0}
              </p>
            </div>
            <div className="rounded-lg border bg-card p-4">
              <p className="text-sm text-muted-foreground">Average payment</p>
              <p className="mt-2 text-xl font-semibold tabular-nums">
                {payments.isLoading ? "—" : formatMoney(averagePayment)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Clock3 className="h-4 w-4 text-muted-foreground" />
            <h3 className="font-semibold">Payment history</h3>
          </div>

          <LedgerTable
            rows={payments.data ?? []}
            rowKey={(payment) => payment.id}
            loading={payments.isLoading}
            failed={payments.isError}
            empty="No payments in this period."
            columns={[
              {
                header: "Date",
                cell: (payment) => formatDate(payment.paidOn),
              },
              {
                header: "Particulars",
                cell: (payment) => payment.description,
              },
              {
                header: "Method",
                cell: (payment) => formatLabel(payment.paymentMethod),
              },
              {
                header: "Reference",
                cell: (payment) => payment.reference || "—",
              },
              {
                header: "Amount",
                right: true,
                cell: (payment) => (
                  <span className="font-semibold tabular-nums">
                    {formatMoney(payment.amount)}
                  </span>
                ),
              },
            ]}
            footer={[
              "Total",
              "",
              "",
              "",
              formatMoney(paymentTotal),
            ]}
          />
        </section>
      )}

      <FormDrawer
        open={!!editing}
        title={current ? "Edit Vendor" : "Add Vendor"}
        fields={FIELDS}
        initial={{
          name: current?.name ?? "",
          contactPerson: current?.contactPerson ?? "",
          phone: current?.phone ?? "",
          email: current?.email ?? "",
          address: current?.address ?? "",
          notes: current?.notes ?? "",
        }}
        onSubmit={save}
        onCancel={() => setEditing(null)}
        pending={create.isPending || update.isPending}
        error={create.error ?? update.error}
      />
    </div>
  );
};

export default Vendors;
