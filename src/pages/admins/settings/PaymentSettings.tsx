import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useAdminSettings,useUpdateAdminSetting } from "@/api/requests/admin-settings";


import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

const paymentFields = [
  { key: "payment_bank_name", label: "Bank name", placeholder: "Enter bank name" },
  { key: "payment_account_name", label: "Account name", placeholder: "Enter account name" },
  { key: "payment_account_number", label: "Account number", placeholder: "Enter account number" },
] as const;

type PaymentValues = Record<(typeof paymentFields)[number]["key"], string> & {
  payment_instructions: string;
};

const emptyValues: PaymentValues = {
  payment_bank_name: "",
  payment_account_name: "",
  payment_account_number: "",
  payment_instructions: "",
};

const PaymentSettings = () => {
  const { data, isLoading, isError } = useAdminSettings();
  const updateSetting = useUpdateAdminSetting();
  const [values, setValues] = useState<PaymentValues>(emptyValues);

  useEffect(() => {
    if (!data) return;

    const next = { ...emptyValues };

    data.forEach((setting) => {
      if (setting.key in next) {
        next[setting.key as keyof PaymentValues] =
          setting.value == null ? "" : String(setting.value);
      }
    });

    setValues(next);
  }, [data]);

  const handleSave = async () => {
    try {
      await Promise.all(
        Object.entries(values).map(([key, value]) =>
          updateSetting.mutateAsync({
            key,
            payload: { value },
          }),
        ),
      );

      toast.success("Payment settings updated");
    } catch {
      toast.error("Unable to update payment settings");
    }
  };

  if (isLoading) return <p className="text-xs text-[#918477]">Loading payment settings...</p>;
  if (isError || !data) return <p className="text-xs text-red-600">Unable to load payment settings.</p>;

  return (
    <div className="space-y-6">
      <div className="grid gap-5 md:grid-cols-2">
        {paymentFields.map(({ key, label, placeholder }) => (
          <div key={key} className="space-y-2">
            <label className="text-xs font-medium text-[#29251f]">{label}</label>
            <Input
              value={values[key]}
              placeholder={placeholder}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  [key]: event.target.value,
                }))
              }
              className="rounded-none border-[#d9cebf] text-xs"
            />
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <label className="text-xs font-medium text-[#29251f]">
          Payment instructions
        </label>
        <Textarea
          value={values.payment_instructions}
          placeholder="Enter instructions customers should follow when making a bank transfer."
          rows={5}
          onChange={(event) =>
            setValues((current) => ({
              ...current,
              payment_instructions: event.target.value,
            }))
          }
          className="rounded-none border-[#d9cebf] text-xs"
        />
      </div>

      <div className="flex justify-end border-t border-[#ded4c6] pt-5">
        <Button
          onClick={handleSave}
          disabled={updateSetting.isPending}
          className="rounded-none bg-[#29251f] text-xs hover:bg-[#453a32]"
        >
          {updateSetting.isPending ? "Saving..." : "Save payment settings"}
        </Button>
      </div>
    </div>
  );
};

export default PaymentSettings;