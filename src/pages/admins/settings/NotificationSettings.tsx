import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  useAdminSettings,
  useUpdateAdminSetting,
} from "@/api/requests/admin-settings";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const notificationOptions = [
  {
    key: "notify_customer_on_quote",
    label: "Customer quote notifications",
    description: "Notify customers when a quote is created or updated.",
  },
  {
    key: "notify_admin_on_quote",
    label: "Admin quote notifications",
    description: "Notify the admin when a quote is submitted.",
  },
  {
    key: "notify_customer_on_cart",
    label: "Customer cart notifications",
    description: "Send customers notifications about cart activity.",
  },
  {
    key: "notify_admin_on_cart",
    label: "Admin cart notifications",
    description: "Notify the admin about cart activity.",
  },
  {
    key: "notify_customer_on_contact",
    label: "Customer contact notifications",
    description: "Send customers a confirmation after contacting the business.",
  },
  {
    key: "notify_admin_on_contact",
    label: "Admin contact notifications",
    description: "Notify the admin when a customer submits a contact request.",
  },
  {
    key: "notify_customer_on_academy",
    label: "Customer academy notifications",
    description: "Send customers academy-related notifications.",
  },
  {
    key: "notify_admin_on_academy",
    label: "Admin academy notifications",
    description: "Notify the admin about academy activity.",
  },
  {
    key: "notify_customer_on_order_status",
    label: "Order status notifications",
    description: "Notify customers when their order status changes.",
  },
] as const;

type NotificationKey = (typeof notificationOptions)[number]["key"];

type NotificationValues = Record<NotificationKey, boolean>;

const defaultValues: NotificationValues = {
  notify_customer_on_quote: true,
  notify_admin_on_quote: true,
  notify_customer_on_cart: true,
  notify_admin_on_cart: true,
  notify_customer_on_contact: true,
  notify_admin_on_contact: true,
  notify_customer_on_academy: true,
  notify_admin_on_academy: true,
  notify_customer_on_order_status: true,
};

const NotificationSettings = () => {
  const { data, isLoading, isError } = useAdminSettings();
  const updateSetting = useUpdateAdminSetting();

  const [values, setValues] = useState<NotificationValues>(defaultValues);
  const [notificationEmail, setNotificationEmail] = useState("");

  useEffect(() => {
    if (!data) return;

    const next = { ...defaultValues };

    data.forEach((setting) => {
      if (setting.key in next) {
        const key = setting.key as NotificationKey;
        next[key] =
          setting.value === true || setting.value === "true";
      }

      if (setting.key === "notification_email") {
        setNotificationEmail(
          setting.value == null ? "" : String(setting.value),
        );
      }
    });

    setValues(next);
  }, [data]);

  const handleSave = async () => {
    if (
      notificationEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(notificationEmail.trim())
    ) {
      toast.error("Enter a valid notification email address.");
      return;
    }

    try {
      await Promise.all([
        ...notificationOptions.map(({ key }) =>
          updateSetting.mutateAsync({
            key,
            payload: { value: values[key] },
          }),
        ),
        updateSetting.mutateAsync({
          key: "notification_email",
          payload: { value: notificationEmail.trim() || null },
        }),
      ]);

      toast.success("Notification settings updated");
    } catch {
      toast.error("Unable to update notification settings");
    }
  };

  if (isLoading) return <p className="text-xs text-[#918477]">Loading notification settings...</p>;
  if (isError || !data) return <p className="text-xs text-red-600">Unable to load notification settings.</p>;

  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-[#29251f]">
            Notification recipient
          </h3>
          <p className="mt-1 text-xs text-[#918477]">
            Set the email address that receives admin notifications.
          </p>
        </div>

        <div className="max-w-md space-y-2">
          <label className="text-xs font-medium text-[#29251f]">
            Notification email
          </label>
          <Input
            type="email"
            value={notificationEmail}
            placeholder="admin@example.com"
            onChange={(event) => setNotificationEmail(event.target.value)}
            className="rounded-none border-[#d9cebf] text-xs"
          />
        </div>
      </section>

      <section className="space-y-3 border-t border-[#ded4c6] pt-6">
        <div>
          <h3 className="text-sm font-semibold text-[#29251f]">
            Email notifications
          </h3>
          <p className="mt-1 text-xs text-[#918477]">
            Choose which customer and admin notifications are enabled.
          </p>
        </div>

        {notificationOptions.map(({ key, label, description }) => (
          <div
            key={key}
            className="flex items-start justify-between gap-5 border-b border-[#eee7df] py-4 last:border-0"
          >
            <div>
              <p className="text-xs font-medium text-[#29251f]">{label}</p>
              <p className="mt-1 text-[11px] leading-5 text-[#918477]">
                {description}
              </p>
            </div>

            <input
              type="checkbox"
              checked={values[key]}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  [key]: event.target.checked,
                }))
              }
              className="mt-1 h-4 w-4 shrink-0 accent-[#29251f]"
            />
          </div>
        ))}
      </section>

      <div className="flex justify-end border-t border-[#ded4c6] pt-5">
        <Button
          onClick={handleSave}
          disabled={updateSetting.isPending}
          className="rounded-none bg-[#29251f] text-xs hover:bg-[#453a32]"
        >
          {updateSetting.isPending ? "Saving..." : "Save notification settings"}
        </Button>
      </div>
    </div>
  );
};

export default NotificationSettings;