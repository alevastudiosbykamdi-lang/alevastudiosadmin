
import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Search,
  Plus,
  MoreHorizontal,
  Pencil,
  Trash2,
  Image as ImageIcon,
  Clock,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  useGetSharedServices,
  useDeleteSharedService,
  type SharedService,
} from "@/api/requests/shared-service";
import { DataTable } from "@/components/shared/table/DataTable";

// ============================================================
// TYPES
// ============================================================

type SharedServiceType = "makeup" | "videography" | "rentals";

const VALID_SERVICE_TYPES: SharedServiceType[] = [
  "makeup",
  "videography",
  "rentals",
];

// ============================================================
// HELPERS
// ============================================================

const isValidServiceType = (
  type: string | undefined
): type is SharedServiceType => {
  return VALID_SERVICE_TYPES.includes(type as SharedServiceType);
};

const getServiceLabel = (type: SharedServiceType) => {
  switch (type) {
    case "makeup":
      return "Makeup";
    case "videography":
      return "Videography";
    case "rentals":
      return "Rental";
    default:
      return "Service";
  }
};

const formatPrice = (price: number | null) => {
  if (price === null || price === undefined) return "Not set";

  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(price);
};

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

// ============================================================
// PAGE
// ============================================================

const SharedServicesPage = () => {
  const navigate = useNavigate();
  const { type } = useParams<{ type: string }>();

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const pageSize = 10;

  const isValidType = isValidServiceType(type);
  const serviceType: SharedServiceType = isValidType ? type : "makeup";

  const serviceLabel = getServiceLabel(serviceType);
  const serviceTitle = `${serviceLabel} Services`;

  // ============================================================
  // FETCH SERVICES
  // ============================================================

  const {
    data: services = [],
    isLoading,
    isError,
  } = useGetSharedServices(serviceType);

  const deleteMutation = useDeleteSharedService();

  // ============================================================
  // NAVIGATION
  // ============================================================

  const handleCreate = () => {
    navigate(`/service/${serviceType}/create`);
  };

  const handleEdit = (serviceId: string) => {
    navigate(`/service/${serviceType}/create/${serviceId}`);
  };

  // ============================================================
  // FILTER
  // ============================================================

  const filteredServices = useMemo(() => {
    return services.filter((service) =>
      service.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [services, search]);

  // ============================================================
  // PAGINATION
  // ============================================================

  const pageCount = Math.max(
    1,
    Math.ceil(filteredServices.length / pageSize)
  );

  const paginatedServices = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredServices.slice(start, start + pageSize);
  }, [filteredServices, page]);

  // ============================================================
  // DELETE
  // ============================================================

  const handleDelete = (service: SharedService) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${service.name}"?`
    );

    if (!confirmed) return;

    deleteMutation.mutate(
      {
        type: serviceType,
        id: service.id,
      },
      {
        onSuccess: () => {
          toast.success(`${serviceLabel} service deleted successfully`);

          if (paginatedServices.length === 1 && page > 1) {
            setPage((current) => current - 1);
          }
        },
        onError: () => {
          toast.error(`Failed to delete ${serviceLabel.toLowerCase()} service`);
        },
      }
    );
  };

  // ============================================================
  // TABLE COLUMNS
  // ============================================================

  const columns: ColumnDef<SharedService>[] = [
    {
      accessorKey: "name",
      header: "Service",
      cell: ({ row }) => {
        const service = row.original;

        return (
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#f7f0e8]">
              {service.images?.[0] ? (
                <img
                  src={service.images[0]}
                  alt={service.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <ImageIcon className="h-5 w-5 text-[#9b654b]" />
              )}
            </div>

            <div>
              <p className="font-medium text-[#29251f]">
                {service.name}
              </p>

              <p className="text-xs text-muted-foreground">
                {service.addons?.length || 0} add-ons
              </p>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "startingPrice",
      header: "Starting Price",
      cell: ({ row }) => (
        <span className="font-medium text-[#29251f]">
          {formatPrice(row.original.startingPrice)}
        </span>
      ),
    },
    {
      accessorKey: "durationMinutes",
      header: "Duration",
      cell: ({ row }) => (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          {row.original.durationMinutes
            ? `${row.original.durationMinutes} mins`
            : "Not set"}
        </div>
      ),
    },
    {
      id: "images",
      header: "Images",
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.images?.length || 0} images
        </span>
      ),
    },
    {
      accessorKey: "isActive",
      header: "Status",
      cell: ({ row }) => (
        <Badge
          variant="outline"
          className={
            row.original.isActive
              ? "border-green-200 bg-green-50 text-green-700"
              : "border-gray-200 bg-gray-50 text-gray-600"
          }
        >
          {row.original.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Date Added",
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {formatDate(row.original.createdAt)}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => {
        const service = row.original;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={(event) => event.stopPropagation()}
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => handleEdit(service.id)}
              >
                <Pencil className="mr-2 h-4 w-4" />
                Edit service
              </DropdownMenuItem>

              <DropdownMenuItem
                className="text-red-600 focus:text-red-600"
                disabled={deleteMutation.isPending}
                onClick={() => handleDelete(service)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete service
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  // ============================================================
  // SUMMARY
  // ============================================================

  const totalServices = services.length;

  const activeServices = services.filter(
    (service) => service.isActive
  ).length;

  const inactiveServices = totalServices - activeServices;

  // ============================================================
  // INVALID SERVICE TYPE
  // ============================================================

  if (!isValidType) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="rounded-full bg-[#f7f0e8] p-4">
          <Sparkles className="h-7 w-7 text-[#9b654b]" />
        </div>

        <h2 className="mt-4 font-serif text-2xl font-semibold text-[#29251f]">
          Invalid service category
        </h2>

        <p className="mt-2 text-sm text-muted-foreground">
          The service category in this URL does not exist.
        </p>

        <Button
          onClick={() => navigate("/service/makeup")}
          className="mt-5 bg-[#29251f] text-white hover:bg-[#9b654b]"
        >
          Go to services
        </Button>
      </div>
    );
  }

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Dashboard</span>
            <span>/</span>
            <span className="text-[#9b654b]">
              {serviceLabel}
            </span>
          </div>

          <h1 className="mt-2 font-serif text-3xl font-semibold text-[#29251f]">
            {serviceTitle}
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Manage your {serviceLabel.toLowerCase()} services, pricing and availability.
          </p>
        </div>

        <Button
          onClick={handleCreate}
          className="bg-[#29251f] text-white hover:bg-[#9b654b]"
        >
          <Plus className="mr-2 h-4 w-4" />
          Add {serviceLabel} Service
        </Button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="border-[#eee8e2] bg-white/30 shadow-none">
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-sm text-muted-foreground">
                Total Services
              </p>

              <h3 className="mt-2 text-2xl font-semibold text-[#29251f]">
                {totalServices}
              </h3>
            </div>

            <div className="rounded-full bg-[#f7f0e8] p-3">
              <Sparkles className="h-5 w-5 text-[#9b654b]" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-[#eee8e2] bg-white/30 shadow-none">
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-sm text-muted-foreground">
                Active Services
              </p>

              <h3 className="mt-2 text-2xl font-semibold text-[#29251f]">
                {activeServices}
              </h3>
            </div>

            <div className="rounded-full bg-green-50 p-3">
              <Sparkles className="h-5 w-5 text-green-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-[#eee8e2] bg-white/30 shadow-none">
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-sm text-muted-foreground">
                Inactive Services
              </p>

              <h3 className="mt-2 text-2xl font-semibold text-[#29251f]">
                {inactiveServices}
              </h3>
            </div>

            <div className="rounded-full bg-gray-100 p-3">
              <Sparkles className="h-5 w-5 text-gray-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* TABLE SECTION */}
      <Card className="border-[#eee8e2] bg-white/30 shadow-none">
        <CardContent className="space-y-5 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#29251f]">
                All {serviceTitle}
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                {filteredServices.length} service
                {filteredServices.length === 1 ? "" : "s"} found
              </p>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                placeholder={`Search ${serviceLabel.toLowerCase()} services...`}
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                className="border-[#eee8e2] bg-white pl-9"
              />
            </div>
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              Loading {serviceLabel.toLowerCase()} services...
            </div>
          ) : isError ? (
            <div className="py-12 text-center text-sm text-red-500">
              Unable to load {serviceLabel.toLowerCase()} services. Please try again.
            </div>
          ) : filteredServices.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <div className="rounded-full bg-[#f7f0e8] p-4">
                <Sparkles className="h-7 w-7 text-[#9b654b]" />
              </div>

              <h3 className="mt-4 font-medium text-[#29251f]">
                {search
                  ? `No ${serviceLabel.toLowerCase()} services found`
                  : `No ${serviceLabel.toLowerCase()} services yet`}
              </h3>

              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                {search
                  ? "Try searching with a different service name."
                  : `Add your first ${serviceLabel.toLowerCase()} service to get started.`}
              </p>

              {!search && (
                <Button
                  onClick={handleCreate}
                  className="mt-4 bg-[#29251f] text-white hover:bg-[#9b654b]"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add {serviceLabel} Service
                </Button>
              )}
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={paginatedServices}
              page={page}
              pageCount={pageCount}
              onPageChange={setPage}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SharedServicesPage;
