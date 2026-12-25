import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  usePhotographyDepositPercentage,
  useUpdatePhotographyDepositPercentage,
  useAdditionalPhotoRate,
  useUpdateAdditionalPhotoRate,
} from "@/api/requests/admin-settings";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const PhotographySettings = () => {
  const depositQuery = usePhotographyDepositPercentage();
  const photoRateQuery = useAdditionalPhotoRate();

  const updateDeposit = useUpdatePhotographyDepositPercentage();
  const updatePhotoRate = useUpdateAdditionalPhotoRate();

  const [deposit, setDeposit] = useState("");
  const [photoRate, setPhotoRate] = useState("");

  useEffect(() => {
    if (depositQuery.data) {
      setDeposit(String(depositQuery.data.value));
    }
  }, [depositQuery.data]);

  useEffect(() => {
    if (photoRateQuery.data) {
      setPhotoRate(String(photoRateQuery.data.value));
    }
  }, [photoRateQuery.data]);

  const handleSave = async () => {
    const depositValue = Number(deposit);
    const photoRateValue = Number(photoRate);

    if (!Number.isFinite(depositValue) || depositValue <= 0 || depositValue > 100) {
      toast.error("Deposit percentage must be greater than 0 and no more than 100.");
      return;
    }

    if (!Number.isFinite(photoRateValue) || photoRateValue < 0) {
      toast.error("Additional-photo rate cannot be negative.");
      return;
    }

    try {
      await Promise.all([
        updateDeposit.mutateAsync({ value: deposit }),
        updatePhotoRate.mutateAsync({ value: photoRate }),
      ]);

      toast.success("Photography settings updated");
    } catch {
      toast.error("Unable to update photography settings");
    }
  };

  const isLoading = depositQuery.isLoading || photoRateQuery.isLoading;
  const hasError = depositQuery.isError || photoRateQuery.isError;
  const isSaving = updateDeposit.isPending || updatePhotoRate.isPending;

  if (isLoading) return <p className="text-xs text-[#918477]">Loading photography settings...</p>;
  if (hasError) return <p className="text-xs text-red-600">Unable to load photography settings.</p>;

  return (
    <div className="space-y-6">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-xs font-medium text-[#29251f]">
            Photography deposit (%)
          </label>
          <Input
            type="number"
            min="0.01"
            max="100"
            step="0.01"
            value={deposit}
            onChange={(event) => setDeposit(event.target.value)}
            className="rounded-none border-[#d9cebf] text-xs"
          />
          <p className="text-[11px] leading-5 text-[#918477]">
            Percentage required as a deposit for photography and shared-service bookings.
          </p>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium text-[#29251f]">
            Additional-photo rate (₦)
          </label>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={photoRate}
            onChange={(event) => setPhotoRate(event.target.value)}
            className="rounded-none border-[#d9cebf] text-xs"
          />
          <p className="text-[11px] leading-5 text-[#918477]">
            Amount charged for each additional selected photograph.
          </p>
        </div>
      </div>

      <div className="flex justify-end border-t border-[#ded4c6] pt-5">
        <Button
          onClick={handleSave}
          disabled={isSaving}
          className="rounded-none bg-[#29251f] text-xs hover:bg-[#453a32]"
        >
          {isSaving ? "Saving..." : "Save photography settings"}
        </Button>
      </div>
    </div>
  );
};

export default PhotographySettings;