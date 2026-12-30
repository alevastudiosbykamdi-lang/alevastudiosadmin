import { useState } from "react";

import {
  useCreateFinancialAccount,
  useFinancialAccounts,
  useUpdateFinancialAccount,
  type AccountType,
  type FinancialAccount,
} from "@/api/requests/book-keeping";
import { Button } from "@/components/ui/button";
import {
  ErrorText,
  FormDrawer,
  LedgerTable,
  PageTitle,
  type Field,
} from "@/components/shared/book-keeping/Ledger";
import { formatLabel, formatMoney } from "@/utils/book-keeping/formatters";

const FIELDS: Field[] = [
  { name: "name", label: "Account name", required: true },
  {
    name: "accountType",
    label: "Account type",
    type: "select",
    required: true,
    options: ["bank", "cash", "paystack", "other"].map((value) => ({
      value,
      label: formatLabel(value),
    })),
  },
  { name: "notes", label: "Notes" },
];

const FinancialAccounts = () => {
  const { data = [], isLoading, isError } = useFinancialAccounts();
  const create = useCreateFinancialAccount();
  const update = useUpdateFinancialAccount();
  const [editing, setEditing] = useState<FinancialAccount | "new" | null>(null);

  const current = editing && editing !== "new" ? editing : null;

  const open = (account: FinancialAccount | "new") => {
    create.reset();
    update.reset();
    setEditing(account);
  };

  const save = (values: Record<string, string>) => {
    const payload = {
      name: values.name,
      accountType: values.accountType as AccountType,
      notes: values.notes || null,
    };
    const options = { onSuccess: () => setEditing(null) };

    if (current) update.mutate({ id: current.id, payload }, options);
    else create.mutate(payload, options);
  };

  // Accounts in different currencies must not be added together.
  const singleCurrency = new Set(data.map((a) => a.currency)).size <= 1;
  const total = data.reduce((s, a) => s + Number(a.ledgerBalance ?? 0), 0);

  return (
    <div className="space-y-6">
      <PageTitle
        title="Financial Accounts"
        subtitle="Where your money is held, with each ledger balance."
        action={<Button onClick={() => open("new")}>Add Account</Button>}
      />
      <ErrorText error={update.error} />

      <LedgerTable
        rows={data}
        rowKey={(account) => account.id}
        loading={isLoading}
        failed={isError}
        empty="No accounts yet."
        columns={[
          { header: "Account", cell: (a) => <strong>{a.name}</strong> },
          { header: "Type", cell: (a) => formatLabel(a.accountType) },
          { header: "Status", cell: (a) => (a.isActive ? "Active" : "Inactive") },
          {
            header: "Ledger balance",
            right: true,
            cell: (a) =>
              a.ledgerBalance === null
                ? "—"
                : a.currency === "NGN"
                  ? formatMoney(a.ledgerBalance)
                  : `${a.currency} ${a.ledgerBalance}`,
          },
          {
            header: "Actions",
            right: true,
            cell: (a) => (
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="outline" onClick={() => open(a)}>
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={update.isPending}
                  onClick={() =>
                    update.mutate({
                      id: a.id,
                      payload: { isActive: !a.isActive },
                    })
                  }
                >
                  {a.isActive ? "Deactivate" : "Activate"}
                </Button>
              </div>
            ),
          },
        ]}
        footer={
          singleCurrency && data[0]?.currency === "NGN"
            ? ["Total", "", "", formatMoney(total), ""]
            : undefined
        }
      />

      <FormDrawer
        open={!!editing}
        title={current ? "Edit Account" : "Add Account"}
        fields={FIELDS}
        initial={{
          name: current?.name ?? "",
          accountType: current?.accountType ?? "bank",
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

export default FinancialAccounts;