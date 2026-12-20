
import { apiGet, apiPost, apiPatch, apiDelete } from "../clients";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

// ============================================================
// TYPES
// ============================================================

export type SharedServiceType = "makeup" | "videography" | "rentals";

export type SharedServicePricingUnit =
  | "person"
  | "hour"
  | "rental_hour";

export interface SharedServiceAddon {
  id: string;
  serviceId: string;
  serviceType: SharedServiceType;
  name: string;
  description: string | null;
  price: number;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface SharedService {
  id: string;
  type: SharedServiceType;
  name: string;
  slug: string;
  description: string | null;
  images: string[];
  durationMinutes: number | null;
  startingPrice: number | null;
  availableQuantity: number | null;
  pricingUnit: SharedServicePricingUnit;
  isActive: boolean;
  sortOrder: number;
  addons: SharedServiceAddon[];
  createdAt: string;
  updatedAt: string;
}

export interface SharedServiceBaseInput {
  name: string;
  description?: string | null;
  startingPrice?: number | null;
  durationMinutes?: number | null;
  images?: string[];
  isActive?: boolean;
  sortOrder?: number;
}

export type CreateMakeupServiceInput = SharedServiceBaseInput;
export type CreateVideographyServiceInput = SharedServiceBaseInput;

export type CreateRentalServiceInput =
  SharedServiceBaseInput & {
    availableQuantity: number;
  };

export type CreateSharedServiceInput =
  | CreateMakeupServiceInput
  | CreateVideographyServiceInput
  | CreateRentalServiceInput;

export type UpdateMakeupServiceInput =
  Partial<SharedServiceBaseInput>;

export type UpdateVideographyServiceInput =
  Partial<SharedServiceBaseInput>;

export type UpdateRentalServiceInput =
  Partial<SharedServiceBaseInput> & {
    availableQuantity?: number;
  };

export type UpdateSharedServiceInput =
  | UpdateMakeupServiceInput
  | UpdateVideographyServiceInput
  | UpdateRentalServiceInput;

export interface CreateSharedServiceAddonInput {
  name: string;
  description?: string | null;
  price: number;
  isActive?: boolean;
  sortOrder?: number;
}

export type UpdateSharedServiceAddonInput =
  Partial<CreateSharedServiceAddonInput>;

export interface SharedServiceAvailabilityFilter {
  from: string;
  to: string;
  status?: "open" | "closed" | "all";
}

export interface SharedServiceAvailabilityDateInput {
  date: string;
  isOpen?: boolean;
  notes?: string | null;
}

export interface BulkSharedServiceAvailabilityDatesInput {
  dates: SharedServiceAvailabilityDateInput[];
}

export interface UpdateSharedServiceAvailabilityDateInput {
  isOpen?: boolean;
  notes?: string | null;
}

export interface SharedServiceAvailabilitySlotInput {
  startTime: string;
  endTime: string;
  capacity?: number;
  isOpen?: boolean;
}

export type UpdateSharedServiceAvailabilitySlotInput =
  Partial<SharedServiceAvailabilitySlotInput>;

export interface SharedServiceAvailabilitySlot {
  id: string;
  startTime: string;
  endTime: string;
  capacity: number;
  bookedCount: number;
  remainingCapacity: number;
  remainingQuantity: number | null;
  isOpen: boolean;
  isAvailable: boolean;
}

export interface SharedServiceAvailabilityDate {
  id: string;
  serviceId: string;
  serviceType: SharedServiceType;
  date: string;
  isOpen: boolean;
  notes: string | null;
  slots: SharedServiceAvailabilitySlot[];
}

// ============================================================
// QUERY KEYS
// ============================================================

export const SHARED_SERVICES_KEY = [
  "admin-shared-services",
] as const;

export const sharedServiceKeys = {
  all: SHARED_SERVICES_KEY,

  lists: () => [...SHARED_SERVICES_KEY, "list"] as const,

  list: (type: SharedServiceType) =>
    [...SHARED_SERVICES_KEY, "list", type] as const,

  details: () => [...SHARED_SERVICES_KEY, "detail"] as const,

  detail: (type: SharedServiceType, id: string) =>
    [...SHARED_SERVICES_KEY, "detail", type, id] as const,

  addons: (type: SharedServiceType, serviceId: string) =>
    [...SHARED_SERVICES_KEY, "addons", type, serviceId] as const,

  availability: (
    type: SharedServiceType,
    serviceId: string,
    filters: SharedServiceAvailabilityFilter,
  ) =>
    [
      ...SHARED_SERVICES_KEY,
      "availability",
      type,
      serviceId,
      filters,
    ] as const,

  availabilityPrefix: (
    type: SharedServiceType,
    serviceId: string,
  ) =>
    [
      ...SHARED_SERVICES_KEY,
      "availability",
      type,
      serviceId,
    ] as const,
};

// ============================================================
// SERVICE CATALOGUE API
// ============================================================

export const getSharedServices = async (
  type: SharedServiceType,
) => {
  return apiGet<SharedService[]>(
    `/api/admin/services/${type}`,
  );
};

export const getSharedService = async (
  type: SharedServiceType,
  id: string,
) => {
  return apiGet<SharedService>(
    `/api/admin/services/${type}/${id}`,
  );
};

export const createSharedService = async (
  type: SharedServiceType,
  payload: CreateSharedServiceInput,
) => {
  return apiPost<SharedService>(
    `/api/admin/services/${type}`,
    payload,
  );
};

export const updateSharedService = async (
  type: SharedServiceType,
  id: string,
  payload: UpdateSharedServiceInput,
) => {
  return apiPatch<SharedService>(
    `/api/admin/services/${type}/${id}`,
    payload,
  );
};

export const deleteSharedService = async (
  type: SharedServiceType,
  id: string,
) => {
  return apiDelete(`/api/admin/services/${type}/${id}`);
};

// ============================================================
// SERVICE CATALOGUE HOOKS
// ============================================================

export const useGetSharedServices = (
  type: SharedServiceType,
) => {
  return useQuery({
    queryKey: sharedServiceKeys.list(type),
    queryFn: () => getSharedServices(type),
  });
};

export const useGetSharedService = (
  type: SharedServiceType,
  id: string,
) => {
  return useQuery({
    queryKey: sharedServiceKeys.detail(type, id),
    queryFn: () => getSharedService(type, id),
    enabled: !!id,
  });
};

export const useCreateSharedService = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      payload,
    }: {
      type: SharedServiceType;
      payload: CreateSharedServiceInput;
    }) => createSharedService(type, payload),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.list(variables.type),
      });
    },
  });
};

export const useUpdateSharedService = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      id,
      payload,
    }: {
      type: SharedServiceType;
      id: string;
      payload: UpdateSharedServiceInput;
    }) => updateSharedService(type, id, payload),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.list(variables.type),
      });

      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.detail(
          variables.type,
          variables.id,
        ),
      });
    },
  });
};

export const useDeleteSharedService = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      id,
    }: {
      type: SharedServiceType;
      id: string;
    }) => deleteSharedService(type, id),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.list(variables.type),
      });

      queryClient.removeQueries({
        queryKey: sharedServiceKeys.detail(
          variables.type,
          variables.id,
        ),
      });
    },
  });
};

// ============================================================
// ADD-ONS API
// ============================================================

export const getSharedServiceAddons = async (
  type: SharedServiceType,
  serviceId: string,
) => {
  return apiGet<SharedServiceAddon[]>(
    `/api/admin/services/${type}/${serviceId}/addons`,
  );
};

export const createSharedServiceAddon = async (
  type: SharedServiceType,
  serviceId: string,
  payload: CreateSharedServiceAddonInput,
) => {
  return apiPost<SharedServiceAddon>(
    `/api/admin/services/${type}/${serviceId}/addons`,
    payload,
  );
};

export const updateSharedServiceAddon = async (
  type: SharedServiceType,
  serviceId: string,
  addonId: string,
  payload: UpdateSharedServiceAddonInput,
) => {
  return apiPatch<SharedServiceAddon>(
    `/api/admin/services/${type}/${serviceId}/addons/${addonId}`,
    payload,
  );
};

export const deleteSharedServiceAddon = async (
  type: SharedServiceType,
  serviceId: string,
  addonId: string,
) => {
  return apiDelete(
    `/api/admin/services/${type}/${serviceId}/addons/${addonId}`,
  );
};

// ============================================================
// ADD-ONS HOOKS
// ============================================================

export const useGetSharedServiceAddons = (
  type: SharedServiceType,
  serviceId: string,
) => {
  return useQuery({
    queryKey: sharedServiceKeys.addons(type, serviceId),
    queryFn: () => getSharedServiceAddons(type, serviceId),
    enabled: !!serviceId,
  });
};

export const useCreateSharedServiceAddon = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      serviceId,
      payload,
    }: {
      type: SharedServiceType;
      serviceId: string;
      payload: CreateSharedServiceAddonInput;
    }) =>
      createSharedServiceAddon(type, serviceId, payload),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.addons(
          variables.type,
          variables.serviceId,
        ),
      });

      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.detail(
          variables.type,
          variables.serviceId,
        ),
      });
    },
  });
};

export const useUpdateSharedServiceAddon = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      serviceId,
      addonId,
      payload,
    }: {
      type: SharedServiceType;
      serviceId: string;
      addonId: string;
      payload: UpdateSharedServiceAddonInput;
    }) =>
      updateSharedServiceAddon(
        type,
        serviceId,
        addonId,
        payload,
      ),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.addons(
          variables.type,
          variables.serviceId,
        ),
      });

      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.detail(
          variables.type,
          variables.serviceId,
        ),
      });
    },
  });
};

export const useDeleteSharedServiceAddon = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      serviceId,
      addonId,
    }: {
      type: SharedServiceType;
      serviceId: string;
      addonId: string;
    }) =>
      deleteSharedServiceAddon(
        type,
        serviceId,
        addonId,
      ),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.addons(
          variables.type,
          variables.serviceId,
        ),
      });

      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.detail(
          variables.type,
          variables.serviceId,
        ),
      });
    },
  });
};

// ============================================================
// AVAILABILITY API
// ============================================================

export const getSharedServiceAvailability = async (
  type: SharedServiceType,
  serviceId: string,
  filters: SharedServiceAvailabilityFilter,
) => {
  const params = new URLSearchParams({
    from: filters.from,
    to: filters.to,
  });

  if (filters.status) {
    params.set("status", filters.status);
  }

  return apiGet<SharedServiceAvailabilityDate[]>(
    `/api/admin/services/${type}/${serviceId}/availability?${params.toString()}`,
  );
};

export const createSharedServiceAvailabilityDate = async (
  type: SharedServiceType,
  serviceId: string,
  payload: SharedServiceAvailabilityDateInput,
) => {
  return apiPost<SharedServiceAvailabilityDate>(
    `/api/admin/services/${type}/${serviceId}/availability/dates`,
    payload,
  );
};

export const bulkCreateSharedServiceAvailabilityDates = async (
  type: SharedServiceType,
  serviceId: string,
  payload: BulkSharedServiceAvailabilityDatesInput,
) => {
  return apiPost<SharedServiceAvailabilityDate[]>(
    `/api/admin/services/${type}/${serviceId}/availability/dates/bulk`,
    payload,
  );
};

export const updateSharedServiceAvailabilityDate = async (
  type: SharedServiceType,
  serviceId: string,
  dateId: string,
  payload: UpdateSharedServiceAvailabilityDateInput,
) => {
  return apiPatch<SharedServiceAvailabilityDate>(
    `/api/admin/services/${type}/${serviceId}/availability/dates/${dateId}`,
    payload,
  );
};

export const deleteSharedServiceAvailabilityDate = async (
  type: SharedServiceType,
  serviceId: string,
  dateId: string,
) => {
  return apiDelete(
    `/api/admin/services/${type}/${serviceId}/availability/dates/${dateId}`,
  );
};

export const createSharedServiceAvailabilitySlot = async (
  type: SharedServiceType,
  serviceId: string,
  dateId: string,
  payload: SharedServiceAvailabilitySlotInput,
) => {
  return apiPost<{}>(
    `/api/admin/services/${type}/${serviceId}/availability/dates/${dateId}/slots`,
    payload,
  );
};

export const updateSharedServiceAvailabilitySlot = async (
  type: SharedServiceType,
  serviceId: string,
  slotId: string,
  payload: UpdateSharedServiceAvailabilitySlotInput,
) => {
  return apiPatch<{}>(
    `/api/admin/services/${type}/${serviceId}/availability/slots/${slotId}`,
    payload,
  );
};

export const deleteSharedServiceAvailabilitySlot = async (
  type: SharedServiceType,
  serviceId: string,
  slotId: string,
) => {
  return apiDelete(
    `/api/admin/services/${type}/${serviceId}/availability/slots/${slotId}`,
  );
};

// ============================================================
// AVAILABILITY HOOKS
// ============================================================

export const useGetSharedServiceAvailability = (
  type: SharedServiceType,
  serviceId: string,
  filters: SharedServiceAvailabilityFilter,
) => {
  return useQuery({
    queryKey: sharedServiceKeys.availability(
      type,
      serviceId,
      filters,
    ),
    queryFn: () =>
      getSharedServiceAvailability(
        type,
        serviceId,
        filters,
      ),
    enabled:
      !!serviceId &&
      !!filters.from &&
      !!filters.to,
  });
};

export const useCreateSharedServiceAvailabilityDate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      serviceId,
      payload,
    }: {
      type: SharedServiceType;
      serviceId: string;
      payload: SharedServiceAvailabilityDateInput;
    }) =>
      createSharedServiceAvailabilityDate(
        type,
        serviceId,
        payload,
      ),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.availabilityPrefix(
          variables.type,
          variables.serviceId,
        ),
      });
    },
  });
};

export const useBulkCreateSharedServiceAvailabilityDates = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      serviceId,
      payload,
    }: {
      type: SharedServiceType;
      serviceId: string;
      payload: BulkSharedServiceAvailabilityDatesInput;
    }) =>
      bulkCreateSharedServiceAvailabilityDates(
        type,
        serviceId,
        payload,
      ),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.availabilityPrefix(
          variables.type,
          variables.serviceId,
        ),
      });
    },
  });
};

export const useUpdateSharedServiceAvailabilityDate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      serviceId,
      dateId,
      payload,
    }: {
      type: SharedServiceType;
      serviceId: string;
      dateId: string;
      payload: UpdateSharedServiceAvailabilityDateInput;
    }) =>
      updateSharedServiceAvailabilityDate(
        type,
        serviceId,
        dateId,
        payload,
      ),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.availabilityPrefix(
          variables.type,
          variables.serviceId,
        ),
      });
    },
  });
};

export const useDeleteSharedServiceAvailabilityDate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      serviceId,
      dateId,
    }: {
      type: SharedServiceType;
      serviceId: string;
      dateId: string;
    }) =>
      deleteSharedServiceAvailabilityDate(
        type,
        serviceId,
        dateId,
      ),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.availabilityPrefix(
          variables.type,
          variables.serviceId,
        ),
      });
    },
  });
};

export const useCreateSharedServiceAvailabilitySlot = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      serviceId,
      dateId,
      payload,
    }: {
      type: SharedServiceType;
      serviceId: string;
      dateId: string;
      payload: SharedServiceAvailabilitySlotInput;
    }) =>
      createSharedServiceAvailabilitySlot(
        type,
        serviceId,
        dateId,
        payload,
      ),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.availabilityPrefix(
          variables.type,
          variables.serviceId,
        ),
      });
    },
  });
};

export const useUpdateSharedServiceAvailabilitySlot = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      serviceId,
      slotId,
      payload,
    }: {
      type: SharedServiceType;
      serviceId: string;
      slotId: string;
      payload: UpdateSharedServiceAvailabilitySlotInput;
    }) =>
      updateSharedServiceAvailabilitySlot(
        type,
        serviceId,
        slotId,
        payload,
      ),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.availabilityPrefix(
          variables.type,
          variables.serviceId,
        ),
      });
    },
  });
};

export const useDeleteSharedServiceAvailabilitySlot = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      serviceId,
      slotId,
    }: {
      type: SharedServiceType;
      serviceId: string;
      slotId: string;
    }) =>
      deleteSharedServiceAvailabilitySlot(
        type,
        serviceId,
        slotId,
      ),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.availabilityPrefix(
          variables.type,
          variables.serviceId,
        ),
      });
    },
  });
};
