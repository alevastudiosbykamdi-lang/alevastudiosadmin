import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiGet, apiPatch } from "../clients";

// ------------------------------------------
// Types
// ------------------------------------------

export interface AdminSetting {
  key: string;
  value: string | boolean | null;
  valueJson: Record<string, unknown> | null;
  groupName: string | null;
  label: string | null;
  description: string | null;
  isPublic: boolean;
  updatedAt: string;
}

export interface UpdateAdminSettingPayload {
  value?: string | boolean | null;
  valueJson?: Record<string, unknown>;
}

// ------------------------------------------
// Photography Settings
// ------------------------------------------

export interface NumericSettingResponse {
  key: string;
  value: number;
}

export type UpdatePhotographyDepositPayload = {
  value: string;
};

export type UpdateAdditionalPhotoRatePayload = {
  value: string;
};

// ------------------------------------------
// Referral Settings
// ------------------------------------------

export type AdminRewardType = "percentage" | "fixed";

export interface AdminReferralSettings {
  attributionEnabled: boolean;
  attributionDurationDays: number | null;
  rewardType: AdminRewardType;
  rewardValue: number;
  rewardExpiryDays: number | null;
  updatedBy?: string | null;
  updatedAt?: string;
}

export interface UpdateAdminReferralSettingsPayload {
  attributionEnabled: boolean;
  attributionDurationDays: number | null;
  rewardType: AdminRewardType;
  rewardValue: number;
  rewardExpiryDays: number | null;
}

// ------------------------------------------
// Studio Operating Hours
// ------------------------------------------

export type StudioDay =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export interface StudioDaySchedule {
  isOpen: boolean;
  openingTime: string;
  closingTime: string;
}

export type StudioOperatingHours = Record<StudioDay, StudioDaySchedule>;

export interface UpdateStudioOperatingHoursPayload {
  valueJson: StudioOperatingHours;
}

// ------------------------------------------
// Studio Hourly Capacity
// ------------------------------------------

export type StudioHourlyCapacity = number;

export interface UpdateStudioHourlyCapacityPayload {
  value: number;
}

// ------------------------------------------
// Query Keys
// ------------------------------------------

export const adminSettingsKeys = {
  all: ["admin-settings"] as const,
  list: () => [...adminSettingsKeys.all, "list"] as const,
  photographyDeposit: () =>
    [...adminSettingsKeys.all, "photography-deposit"] as const,
  additionalPhotoRate: () =>
    [...adminSettingsKeys.all, "additional-photo-rate"] as const,
  referrals: () => [...adminSettingsKeys.all, "referrals"] as const,
  studioOperatingHours: () =>
    [...adminSettingsKeys.all, "studio-operating-hours"] as const,
  studioHourlyCapacity: () =>
    [...adminSettingsKeys.all, "studio-hourly-capacity"] as const,
};

// ------------------------------------------
// API Requests — General Settings
// ------------------------------------------

export const getAdminSettings = () =>
  apiGet<AdminSetting[]>("/api/admin/settings");

export const updateAdminSetting = (
  key: string,
  payload: UpdateAdminSettingPayload,
) =>
  apiPatch<AdminSetting>(`/api/admin/settings/${key}`, payload);

// ------------------------------------------
// API Requests — Photography Settings
// ------------------------------------------

export const getPhotographyDepositPercentage = () =>
  apiGet<NumericSettingResponse>(
    "/api/admin/settings/photography-deposit-percentage",
  );

export const updatePhotographyDepositPercentage = (
  payload: UpdatePhotographyDepositPayload,
) =>
  updateAdminSetting("photography_deposit_percentage", payload);

export const getAdditionalPhotoRate = () =>
  apiGet<NumericSettingResponse>(
    "/api/admin/settings/additional-photo-rate",
  );

export const updateAdditionalPhotoRate = (
  payload: UpdateAdditionalPhotoRatePayload,
) =>
  updateAdminSetting("additionalPhotoRate", payload);

// ------------------------------------------
// API Requests — Referral Settings
// ------------------------------------------

export const getAdminReferralSettings = () =>
  apiGet<AdminReferralSettings>("/api/admin/referrals/settings");

export const updateAdminReferralSettings = (
  payload: UpdateAdminReferralSettingsPayload,
) =>
  apiPatch<AdminReferralSettings>(
    "/api/admin/referrals/settings",
    payload,
  );

// ------------------------------------------
// API Requests — Studio Operating Hours
// ------------------------------------------

export const getStudioOperatingHours = () =>
  apiGet<StudioOperatingHours>(
    "/api/admin/settings/studio-operating-hours",
  );

export const updateStudioOperatingHours = (
  payload: UpdateStudioOperatingHoursPayload,
) =>
  apiPatch<AdminSetting>(
    "/api/admin/settings/studio-operating-hours",
    payload,
  );

// ------------------------------------------
// API Requests — Studio Hourly Capacity
// ------------------------------------------

export const getStudioHourlyCapacity = () =>
  apiGet<StudioHourlyCapacity>(
    "/api/admin/settings/studio-hourly-capacity",
  );

export const updateStudioHourlyCapacity = (
  payload: UpdateStudioHourlyCapacityPayload,
) =>
  apiPatch<AdminSetting>(
    "/api/admin/settings/studio-hourly-capacity",
    payload,
  );

// ------------------------------------------
// React Query Hooks — General Settings
// ------------------------------------------

export const useAdminSettings = () =>
  useQuery({
    queryKey: adminSettingsKeys.list(),
    queryFn: getAdminSettings,
  });

export const useUpdateAdminSetting = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      key,
      payload,
    }: {
      key: string;
      payload: UpdateAdminSettingPayload;
    }) => updateAdminSetting(key, payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: adminSettingsKeys.all,
      });
    },
  });
};

// ------------------------------------------
// React Query Hooks — Photography Settings
// ------------------------------------------

export const usePhotographyDepositPercentage = () =>
  useQuery({
    queryKey: adminSettingsKeys.photographyDeposit(),
    queryFn: getPhotographyDepositPercentage,
  });

export const useUpdatePhotographyDepositPercentage = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updatePhotographyDepositPercentage,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: adminSettingsKeys.all,
      });
    },
  });
};

export const useAdditionalPhotoRate = () =>
  useQuery({
    queryKey: adminSettingsKeys.additionalPhotoRate(),
    queryFn: getAdditionalPhotoRate,
  });

export const useUpdateAdditionalPhotoRate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateAdditionalPhotoRate,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: adminSettingsKeys.all,
      });
    },
  });
};

// ------------------------------------------
// React Query Hooks — Referral Settings
// ------------------------------------------

export const useAdminReferralSettings = () =>
  useQuery({
    queryKey: adminSettingsKeys.referrals(),
    queryFn: getAdminReferralSettings,
  });

export const useUpdateAdminReferralSettings = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateAdminReferralSettings,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: adminSettingsKeys.referrals(),
      });
    },
  });
};

// ------------------------------------------
// React Query Hooks — Studio Operating Hours
// ------------------------------------------

export const useStudioOperatingHours = () =>
  useQuery({
    queryKey: adminSettingsKeys.studioOperatingHours(),
    queryFn: getStudioOperatingHours,
  });

export const useUpdateStudioOperatingHours = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateStudioOperatingHours,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: adminSettingsKeys.studioOperatingHours(),
      });

      queryClient.invalidateQueries({
        queryKey: adminSettingsKeys.all,
      });
    },
  });
};

// ------------------------------------------
// React Query Hooks — Studio Hourly Capacity
// ------------------------------------------

export const useStudioHourlyCapacity = () =>
  useQuery({
    queryKey: adminSettingsKeys.studioHourlyCapacity(),
    queryFn: getStudioHourlyCapacity,
  });

export const useUpdateStudioHourlyCapacity = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateStudioHourlyCapacity,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: adminSettingsKeys.studioHourlyCapacity(),
      });

      queryClient.invalidateQueries({
        queryKey: adminSettingsKeys.all,
      });
    },
  });
};