import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  useAdminReferralSettings,
  useUpdateAdminReferralSettings,
  type AdminReferralSettings,
  type AdminRewardType,
} from "@/api/requests/admin-settings";


import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const ReferralSettings = () => {
  const { data, isLoading, isError } = useAdminReferralSettings();
  const updateSettings = useUpdateAdminReferralSettings();

  const [values, setValues] = useState<AdminReferralSettings>({
    attributionEnabled: true,
    attributionDurationDays: 730,
    rewardType: "percentage",
    rewardValue: 10,
    rewardExpiryDays: 730,
  });

  const [neverExpires, setNeverExpires] = useState({
    attribution: false,
    reward: false,
  });

  useEffect(() => {
    if (!data) return;

    setValues({
      attributionEnabled: data.attributionEnabled,
      attributionDurationDays: data.attributionDurationDays,
      rewardType: data.rewardType,
      rewardValue: data.rewardValue,
      rewardExpiryDays: data.rewardExpiryDays,
    });

    setNeverExpires({
      attribution: data.attributionDurationDays === null,
      reward: data.rewardExpiryDays === null,
    });
  }, [data]);

  const handleSave = async () => {
    if (
      !Number.isFinite(values.rewardValue) ||
      values.rewardValue <= 0 ||
      (values.rewardType === "percentage" && values.rewardValue > 100)
    ) {
      toast.error(
        values.rewardType === "percentage"
          ? "Percentage reward must be greater than 0 and no more than 100."
          : "Fixed reward must be greater than 0.",
      );
      return;
    }

    if (
      !neverExpires.attribution &&
      (!values.attributionDurationDays ||
        values.attributionDurationDays <= 0)
    ) {
      toast.error("Enter a valid attribution duration.");
      return;
    }

    if (
      !neverExpires.reward &&
      (!values.rewardExpiryDays || values.rewardExpiryDays <= 0)
    ) {
      toast.error("Enter a valid reward expiry duration.");
      return;
    }

    try {
      await updateSettings.mutateAsync({
        ...values,
        attributionDurationDays: neverExpires.attribution
          ? null
          : values.attributionDurationDays,
        rewardExpiryDays: neverExpires.reward
          ? null
          : values.rewardExpiryDays,
      });

      toast.success("Referral settings updated");
    } catch {
      toast.error("Unable to update referral settings");
    }
  };

  if (isLoading) return <p className="text-xs text-[#918477]">Loading referral settings...</p>;
  if (isError || !data) return <p className="text-xs text-red-600">Unable to load referral settings.</p>;

  return (
    <div className="space-y-7">
      <section className="flex items-center justify-between gap-5 border-b border-[#ded4c6] pb-5">
        <div>
          <h3 className="text-sm font-semibold text-[#29251f]">
            Referral programme
          </h3>
          <p className="mt-1 text-xs text-[#918477]">
            Enable or disable referral attribution for eligible new customers.
          </p>
        </div>

        <label className="flex shrink-0 items-center gap-2 text-xs text-[#29251f]">
          <input
            type="checkbox"
            checked={values.attributionEnabled}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                attributionEnabled: event.target.checked,
              }))
            }
            className="h-4 w-4 accent-[#29251f]"
          />
          Enabled
        </label>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-[#29251f]">
          Attribution duration
        </h3>

        <div className="max-w-sm space-y-2">
          <label className="text-xs font-medium text-[#29251f]">
            Duration (days)
          </label>
          <Input
            type="number"
            min="1"
            disabled={neverExpires.attribution}
            value={values.attributionDurationDays ?? ""}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                attributionDurationDays:
                  event.target.value === "" ? null : Number(event.target.value),
              }))
            }
            className="rounded-none border-[#d9cebf] text-xs"
          />

          <label className="flex items-center gap-2 text-xs text-[#655b51]">
            <input
              type="checkbox"
              checked={neverExpires.attribution}
              onChange={(event) =>
                setNeverExpires((current) => ({
                  ...current,
                  attribution: event.target.checked,
                }))
              }
              className="h-4 w-4 accent-[#29251f]"
            />
            No expiry
          </label>
        </div>
      </section>

      <section className="space-y-4 border-t border-[#ded4c6] pt-6">
        <h3 className="text-sm font-semibold text-[#29251f]">
          Referral reward
        </h3>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-xs font-medium text-[#29251f]">
              Reward type
            </label>
            <select
              value={values.rewardType}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  rewardType: event.target.value as AdminRewardType,
                }))
              }
              className="h-10 w-full rounded-none border border-[#d9cebf] bg-white px-3 text-xs text-[#29251f]"
            >
              <option value="percentage">Percentage</option>
              <option value="fixed">Fixed amount (₦)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-[#29251f]">
              Reward value {values.rewardType === "percentage" ? "(%)" : "(₦)"}
            </label>
            <Input
              type="number"
              min="0.01"
              max={values.rewardType === "percentage" ? 100 : undefined}
              step="0.01"
              value={values.rewardValue}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  rewardValue: Number(event.target.value),
                }))
              }
              className="rounded-none border-[#d9cebf] text-xs"
            />
          </div>
        </div>
      </section>

      <section className="space-y-4 border-t border-[#ded4c6] pt-6">
        <h3 className="text-sm font-semibold text-[#29251f]">
          Reward expiry
        </h3>

        <div className="max-w-sm space-y-2">
          <label className="text-xs font-medium text-[#29251f]">
            Expiry duration (days)
          </label>
          <Input
            type="number"
            min="1"
            disabled={neverExpires.reward}
            value={values.rewardExpiryDays ?? ""}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                rewardExpiryDays:
                  event.target.value === "" ? null : Number(event.target.value),
              }))
            }
            className="rounded-none border-[#d9cebf] text-xs"
          />

          <label className="flex items-center gap-2 text-xs text-[#655b51]">
            <input
              type="checkbox"
              checked={neverExpires.reward}
              onChange={(event) =>
                setNeverExpires((current) => ({
                  ...current,
                  reward: event.target.checked,
                }))
              }
              className="h-4 w-4 accent-[#29251f]"
            />
            No expiry
          </label>
        </div>
      </section>

      <div className="flex justify-end border-t border-[#ded4c6] pt-5">
        <Button
          onClick={handleSave}
          disabled={updateSettings.isPending}
          className="rounded-none bg-[#29251f] text-xs hover:bg-[#453a32]"
        >
          {updateSettings.isPending ? "Saving..." : "Save referral settings"}
        </Button>
      </div>
    </div>
  );
};

export default ReferralSettings;