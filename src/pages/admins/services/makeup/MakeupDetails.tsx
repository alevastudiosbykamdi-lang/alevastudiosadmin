
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  Plus,
  Trash2,
  ImagePlus,
  Sparkles,
  Loader2,
  Pencil,
  X,
  Upload,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

import {
  type CreateMakeupServiceInput,
  type CreateSharedServiceAddonInput,
  type SharedServiceAddon,
  useGetSharedService,
  useCreateSharedService,
  useUpdateSharedService,
  useGetSharedServiceAddons,
  useCreateSharedServiceAddon,
  useUpdateSharedServiceAddon,
  useDeleteSharedServiceAddon,
} from "@/api/requests/shared-service";

import SharedAvailabilityManager from "@/components/shared/AvailabilityManager";
import { imageUpload } from "@/lib/ImageUpload";
// ============================================================
// TYPES
// ============================================================

type SharedServiceType = "makeup" | "videography" | "rentals";

const validServiceTypes: SharedServiceType[] = [
  "makeup",
  "videography",
  "rentals",
];

const isValidServiceType = (
  value?: string,
): value is SharedServiceType => {
  return validServiceTypes.includes(value as SharedServiceType);
};

const getServiceLabel = (type: SharedServiceType) => {
  switch (type) {
    case "makeup":
      return "Makeup";
    case "videography":
      return "Videography";
    case "rentals":
      return "Rentals";
    default:
      return "Service";
  }
};

// ============================================================
// INITIAL VALUES
// ============================================================

const initialForm: CreateMakeupServiceInput = {
  name: "",
  description: "",
  startingPrice: null,
  durationMinutes: null,
  images: [],
  isActive: true,
  sortOrder: 0,
};

const initialAddonForm: CreateSharedServiceAddonInput = {
  name: "",
  description: "",
  price: 0,
  isActive: true,
  sortOrder: 0,
};

// ============================================================
// PAGE
// ============================================================

const MakeupDetailsPage = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { type, id } = useParams<{
    type: string;
    id: string;
  }>();

  const isValidType = isValidServiceType(type);
  const serviceType: SharedServiceType = isValidType
    ? type
    : "makeup";

  const serviceLabel = getServiceLabel(serviceType);
  const isEditing = Boolean(id);

  const [form, setForm] =
    useState<CreateMakeupServiceInput>(initialForm);

  const [isUploadingImages, setIsUploadingImages] = useState(false);

  const [addonForm, setAddonForm] =
    useState<CreateSharedServiceAddonInput>(initialAddonForm);

  const [draftAddons, setDraftAddons] =
    useState<CreateSharedServiceAddonInput[]>([]);

  const [editingAddonId, setEditingAddonId] =
    useState<string | null>(null);

  // ============================================================
  // QUERIES
  // ============================================================

  const {
    data: service,
    isLoading: isLoadingService,
    isError,
  } = useGetSharedService(serviceType, id || "");

  const {
    data: addons = [],
    isLoading: isLoadingAddons,
  } = useGetSharedServiceAddons(serviceType, id || "");

  // ============================================================
  // MUTATIONS
  // ============================================================

  const createMutation = useCreateSharedService();
  const updateMutation = useUpdateSharedService();

  const createAddonMutation = useCreateSharedServiceAddon();
  const updateAddonMutation = useUpdateSharedServiceAddon();
  const deleteAddonMutation = useDeleteSharedServiceAddon();

  const isSaving =
    createMutation.isPending || updateMutation.isPending;

  const isSavingAddon =
    createAddonMutation.isPending ||
    updateAddonMutation.isPending;

  // ============================================================
  // LOAD SERVICE
  // ============================================================

  useEffect(() => {
    if (!service || !isEditing) return;

    setForm({
      name: service.name || "",
      description: service.description || "",
      startingPrice: service.startingPrice,
      durationMinutes: service.durationMinutes,
      images: service.images || [],
      isActive: service.isActive,
      sortOrder: service.sortOrder,
    });
  }, [service, isEditing]);

  // ============================================================
  // SERVICE FORM HELPERS
  // ============================================================

  const updateField = <K extends keyof CreateMakeupServiceInput>(
    field: K,
    value: CreateMakeupServiceInput[K],
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // ============================================================
  // CLOUDINARY IMAGE UPLOAD
  // ============================================================

  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(event.target.files || []);

    if (!files.length) return;

    const imageFiles = files.filter((file) =>
      file.type.startsWith("image/"),
    );

    if (imageFiles.length !== files.length) {
      toast.error("Please select image files only");
    }

    if (!imageFiles.length) {
      event.target.value = "";
      return;
    }

    setIsUploadingImages(true);

    let uploadedCount = 0;
    let failedCount = 0;

    try {
      const uploadedImages: string[] = [];

      for (const file of imageFiles) {
        try {
          const result = await imageUpload(file);

          if (!result.secureUrl) {
            throw new Error("Cloudinary did not return an image URL");
          }

          uploadedImages.push(result.secureUrl);
          uploadedCount++;
        } catch {
          failedCount++;
        }
      }

      if (uploadedImages.length) {
        setForm((previous) => ({
          ...previous,
          images: [
            ...(previous.images || []),
            ...uploadedImages,
          ],
        }));
      }

      if (uploadedCount > 0 && failedCount === 0) {
        toast.success(
          `${uploadedCount} image${uploadedCount > 1 ? "s" : ""} uploaded successfully`,
        );
      } else if (uploadedCount > 0 && failedCount > 0) {
        toast.warning(
          `${uploadedCount} uploaded successfully. ${failedCount} failed.`,
        );
      } else {
        toast.error("Image upload failed. Please try again.");
      }
    } finally {
      setIsUploadingImages(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const removeImage = (index: number) => {
    updateField(
      "images",
      (form.images || []).filter((_, i) => i !== index),
    );
  };

  // ============================================================
  // ADD-ON FORM HELPERS
  // ============================================================

  const updateAddonField = <
    K extends keyof CreateSharedServiceAddonInput,
  >(
    field: K,
    value: CreateSharedServiceAddonInput[K],
  ) => {
    setAddonForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const resetAddonForm = () => {
    setAddonForm(initialAddonForm);
    setEditingAddonId(null);
  };

  const validateAddon = () => {
    if (!addonForm.name.trim()) {
      toast.error("Enter an add-on name");
      return false;
    }

    if (
      !Number.isFinite(Number(addonForm.price)) ||
      Number(addonForm.price) < 0
    ) {
      toast.error("Enter a valid add-on price");
      return false;
    }

    if (
      !Number.isInteger(Number(addonForm.sortOrder)) ||
      Number(addonForm.sortOrder) < 0
    ) {
      toast.error("Display order must be a non-negative whole number");
      return false;
    }

    return true;
  };

  const getAddonPayload = (): CreateSharedServiceAddonInput => ({
    name: addonForm.name.trim(),
    description: addonForm.description?.trim() || null,
    price: Number(addonForm.price),
    isActive: addonForm.isActive,
    sortOrder: Number(addonForm.sortOrder || 0),
  });

  // ============================================================
  // DRAFT ADD-ONS
  // ============================================================

  const addDraftAddon = () => {
    if (!validateAddon()) return;

    setDraftAddons((previous) => [
      ...previous,
      getAddonPayload(),
    ]);

    resetAddonForm();
    toast.success("Add-on added");
  };

  const removeDraftAddon = (index: number) => {
    setDraftAddons((previous) =>
      previous.filter((_, i) => i !== index),
    );
  };

  // ============================================================
  // EXISTING ADD-ONS
  // ============================================================

  const startEditingAddon = (addon: SharedServiceAddon) => {
    setEditingAddonId(addon.id);

    setAddonForm({
      name: addon.name,
      description: addon.description || "",
      price: addon.price,
      isActive: addon.isActive,
      sortOrder: addon.sortOrder,
    });
  };

  const saveAddon = async () => {
    if (!id || !editingAddonId || !validateAddon()) return;

    try {
      await updateAddonMutation.mutateAsync({
        type: serviceType,
        serviceId: id,
        addonId: editingAddonId,
        payload: getAddonPayload(),
      });

      toast.success("Add-on updated successfully");
      resetAddonForm();
    } catch (error: any) {
      toast.error(error?.message || "Failed to update add-on");
    }
  };

  const createAddon = async () => {
    if (!id || !validateAddon()) return;

    try {
      await createAddonMutation.mutateAsync({
        type: serviceType,
        serviceId: id,
        payload: getAddonPayload(),
      });

      toast.success("Add-on created successfully");
      resetAddonForm();
    } catch (error: any) {
      toast.error(error?.message || "Failed to create add-on");
    }
  };

  const deleteAddon = (addon: SharedServiceAddon) => {
    if (!id) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${addon.name}"?`,
    );

    if (!confirmed) return;

    deleteAddonMutation.mutate(
      {
        type: serviceType,
        serviceId: id,
        addonId: addon.id,
      },
      {
        onSuccess: () => {
          toast.success("Add-on deleted successfully");

          if (editingAddonId === addon.id) {
            resetAddonForm();
          }
        },
        onError: (error: any) => {
          toast.error(error?.message || "Failed to delete add-on");
        },
      },
    );
  };

  // ============================================================
  // SUBMIT SERVICE
  // ============================================================

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!isValidType) {
      toast.error("Invalid service category");
      return;
    }

    if (!form.name.trim()) {
      toast.error("Please enter a service name");
      return;
    }

    if (isUploadingImages) {
      toast.error("Please wait for image uploads to finish");
      return;
    }

    const payload: CreateMakeupServiceInput = {
      name: form.name.trim(),
      description: form.description?.trim() || null,
      
      startingPrice:
        form.startingPrice === null ||
        form.startingPrice === undefined
          ? null
          : Number(form.startingPrice),
      durationMinutes:
        form.durationMinutes === null ||
        form.durationMinutes === undefined
          ? null
          : Number(form.durationMinutes),
      images: form.images || [],
      isActive: form.isActive,
      sortOrder: Number(form.sortOrder || 0),
        ...(serviceType === "rentals" && {
    availableQuantity: 3,
  }),
    };

    if (
      payload.startingPrice !== null &&
      (!Number.isFinite(payload.startingPrice) ||
        payload?.startingPrice || 0 < 0)
    ) {
      toast.error("Enter a valid starting price");
      return;
    }

    if (
      payload.durationMinutes !== null &&
      (!Number.isInteger(payload.durationMinutes) ||
        payload.durationMinutes || 0 <= 0)
    ) {
      toast.error("Duration must be a positive whole number");
      return;
    }

    if (
      !Number.isInteger(payload.sortOrder) ||
      payload.sortOrder || 0 < 0
    ) {
      toast.error("Sort order must be a non-negative whole number");
      return;
    }

    if (isEditing && id) {
      updateMutation.mutate(
        {
          type: serviceType,
          id,
          payload,
        },
        {
          onSuccess: () => {
            toast.success(
              `${serviceLabel} service updated successfully`,
            );
            navigate(`/service/${serviceType}`);
          },
          onError: (error: any) => {
            toast.error(
              error?.message || `Failed to update ${serviceLabel.toLowerCase()} service`,
            );
          },
        },
      );

      return;
    }

    try {
      const createdService = await createMutation.mutateAsync({
        type: serviceType,
        payload,
      });

      if (draftAddons.length > 0) {
        try {
          await Promise.all(
            draftAddons.map((addon) =>
              createAddonMutation.mutateAsync({
                type: serviceType,
                serviceId: createdService.id,
                payload: addon,
              }),
            ),
          );
        } catch {
          toast.error(
            "Service created, but some add-ons could not be saved. You can add them by editing the service.",
          );

          navigate(
            `/service/${serviceType}/create/${createdService.id}`,
          );
          return;
        }
      }

      toast.success(
        `${serviceLabel} service created successfully`,
      );

      navigate(`/service/${serviceType}`);
    } catch (error: any) {
      toast.error(
        error?.message || `Failed to create ${serviceLabel.toLowerCase()} service`,
      );
    }
  };

  // ============================================================
  // INVALID TYPE
  // ============================================================

  if (!isValidType) {
    return (
      <div className="py-20 text-center space-y-4">
        <p className="text-[#29251f] font-medium">
          Invalid service category.
        </p>

        <Button
          variant="outline"
          onClick={() => navigate("/service/makeup")}
        >
          Back to services
        </Button>
      </div>
    );
  }

  // ============================================================
  // LOADING / ERROR
  // ============================================================

  if (isEditing && isLoadingService) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-[#9b654b]" />
        <span className="ml-3 text-sm text-muted-foreground">
          Loading {serviceLabel.toLowerCase()} service...
        </span>
      </div>
    );
  }

  if (isEditing && (isError || !service)) {
    return (
      <div className="py-20 text-center space-y-4">
        <p className="text-[#29251f] font-medium">
          Unable to load this {serviceLabel.toLowerCase()} service.
        </p>

        <Button
          variant="outline"
          onClick={() => navigate(`/service/${serviceType}`)}
        >
          Back to {serviceLabel.toLowerCase()} services
        </Button>
      </div>
    );
  }

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <div className="max-w-5xl space-y-7">
      {/* HEADER */}
      <div>
        <Button
          variant="ghost"
          className="px-0 text-muted-foreground hover:text-[#29251f] mb-4"
          onClick={() => navigate(`/service/${serviceType}`)}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to {serviceLabel.toLowerCase()}
        </Button>

        <div className="flex items-start gap-3">
          <div className="h-11 w-11 rounded-xl bg-[#f7f0e8] flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-[#9b654b]" />
          </div>

          <div>
            <h1 className="text-2xl font-semibold text-[#29251f]">
              {isEditing
                ? `Edit ${serviceLabel.toLowerCase()} service`
                : `Create ${serviceLabel.toLowerCase()} service`}
            </h1>

            <p className="text-sm text-muted-foreground mt-1">
              {isEditing
                ? `Update the details of this ${serviceLabel.toLowerCase()} service.`
                : `Add a new ${serviceLabel.toLowerCase()} service to your catalogue.`}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* BASIC INFORMATION */}
        <Card className="border-[#eee8e2] bg-white/30 shadow-none">
          <CardHeader>
            <CardTitle className="text-base text-[#29251f]">
              Basic information
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Tell customers what this {serviceLabel.toLowerCase()} service offers.
            </p>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="name">Service name *</Label>
              <Input
                id="name"
                placeholder={`e.g. ${serviceLabel} Package`}
                value={form.name}
                onChange={(event) =>
                  updateField("name", event.target.value)
                }
                maxLength={255}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Describe what is included in this service..."
                value={form.description || ""}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
                rows={5}
                className="resize-none"
              />
            </div>
          </CardContent>
        </Card>

        {/* PRICING AND DURATION */}
        <Card className="border-[#eee8e2] bg-white/30 shadow-none">
          <CardHeader>
            <CardTitle className="text-base text-[#29251f]">
              Pricing and duration
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Set the starting price and estimated service duration.
            </p>
          </CardHeader>

          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <Label htmlFor="startingPrice">Starting price (₦)</Label>
              <Input
                id="startingPrice"
                type="number"
                min="0"
                step="0.01"
                placeholder="e.g. 25000"
                value={form.startingPrice ?? ""}
                onChange={(event) =>
                  updateField(
                    "startingPrice",
                    event.target.value === ""
                      ? null
                      : Number(event.target.value),
                  )
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="durationMinutes">Duration (minutes)</Label>
              <Input
                id="durationMinutes"
                type="number"
                min="1"
                step="1"
                placeholder="e.g. 90"
                value={form.durationMinutes ?? ""}
                onChange={(event) =>
                  updateField(
                    "durationMinutes",
                    event.target.value === ""
                      ? null
                      : Number(event.target.value),
                  )
                }
              />
              <p className="text-xs text-muted-foreground">
                Estimated time required to complete the service.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* CLOUDINARY IMAGES */}
        <Card className="border-[#eee8e2] bg-white/30 shadow-none">
          <CardHeader>
            <CardTitle className="text-base text-[#29251f]">
              Service images
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Upload images to showcase this {serviceLabel.toLowerCase()} service.
            </p>
          </CardHeader>

          <CardContent className="space-y-5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleImageUpload}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingImages}
              className="w-full rounded-xl border border-dashed border-[#d8c9bd] bg-[#f7f0e8]/40 hover:bg-[#f7f0e8]/70 transition-colors p-8 flex flex-col items-center justify-center text-center disabled:opacity-60"
            >
              {isUploadingImages ? (
                <Loader2 className="h-8 w-8 text-[#9b654b] animate-spin mb-3" />
              ) : (
                <Upload className="h-8 w-8 text-[#9b654b] mb-3" />
              )}

              <span className="text-sm font-medium text-[#29251f]">
                {isUploadingImages
                  ? "Uploading images to Cloudinary..."
                  : "Click to upload images"}
              </span>

              <span className="text-xs text-muted-foreground mt-2">
                Select one or multiple images. Images are uploaded directly to Cloudinary.
              </span>
            </button>

            {form.images && form.images.length > 0 ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-[#29251f]">
                    Uploaded images
                  </p>
                  <Badge variant="secondary">
                    {form.images.length} images
                  </Badge>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {form.images.map((image, index) => (
                    <div
                      key={`${image}-${index}`}
                      className="relative group aspect-square rounded-lg overflow-hidden border border-[#eee8e2] bg-white"
                    >
                      <img
                        src={image}
                        alt={`${serviceLabel} service ${index + 1}`}
                        className="h-full w-full object-cover"
                      />

                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute top-2 right-2 h-8 w-8 rounded-full bg-white text-red-600 shadow flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                        aria-label="Remove image"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-5 text-center">
                <ImagePlus className="h-7 w-7 text-[#9b654b] mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">
                  No images uploaded yet.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ADD-ONS */}
        <Card className="border-[#eee8e2] bg-white/30 shadow-none">
          <CardHeader>
            <CardTitle className="text-base text-[#29251f]">
              Additional services / Add-ons
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Add optional extras customers can select when booking this service.
            </p>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="rounded-xl border border-[#eee8e2] bg-white/30 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-[#29251f]">
                  {editingAddonId ? "Edit add-on" : "Add a new add-on"}
                </h3>

                {editingAddonId && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={resetAddonForm}
                  >
                    <X className="h-4 w-4 mr-1" />
                    Cancel
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="addonName">Add-on name *</Label>
                  <Input
                    id="addonName"
                    placeholder="e.g. Extra service"
                    value={addonForm.name}
                    onChange={(event) =>
                      updateAddonField("name", event.target.value)
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="addonPrice">Price (₦) *</Label>
                  <Input
                    id="addonPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    value={addonForm.price}
                    onChange={(event) =>
                      updateAddonField(
                        "price",
                        event.target.value === ""
                          ? 0
                          : Number(event.target.value),
                      )
                    }
                  />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="addonDescription">Description</Label>
                  <Textarea
                    id="addonDescription"
                    placeholder="Describe this optional extra..."
                    value={addonForm.description || ""}
                    onChange={(event) =>
                      updateAddonField("description", event.target.value)
                    }
                    rows={2}
                    className="resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="addonSortOrder">Display order</Label>
                  <Input
                    id="addonSortOrder"
                    type="number"
                    min="0"
                    step="1"
                    value={addonForm.sortOrder ?? 0}
                    onChange={(event) =>
                      updateAddonField(
                        "sortOrder",
                        Number(event.target.value),
                      )
                    }
                  />
                </div>

                <div className="flex items-center justify-between rounded-lg border border-[#eee8e2] bg-white/30 px-3 py-2">
                  <div>
                    <p className="text-sm font-medium text-[#29251f]">
                      Active
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Available to customers
                    </p>
                  </div>

                  <Switch
                    checked={Boolean(addonForm.isActive)}
                    onCheckedChange={(checked) =>
                      updateAddonField("isActive", checked)
                    }
                  />
                </div>
              </div>

              <Button
                type="button"
                onClick={
                  isEditing
                    ? editingAddonId
                      ? saveAddon
                      : createAddon
                    : addDraftAddon
                }
                disabled={isSavingAddon}
                className="bg-[#29251f] hover:bg-[#403a32] text-white"
              >
                {isSavingAddon ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4 mr-2" />
                )}
                {editingAddonId ? "Save add-on" : "Add add-on"}
              </Button>
            </div>

            {/* EXISTING ADD-ONS */}
            {isEditing && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium text-[#29251f]">
                    Existing add-ons
                  </h3>
                  <Badge variant="secondary">
                    {addons.length} add-ons
                  </Badge>
                </div>

                {isLoadingAddons ? (
                  <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Loading add-ons...
                  </div>
                ) : addons.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[#d8c9bd] bg-white/30 py-8 text-center">
                    <p className="text-sm text-muted-foreground">
                      No add-ons have been added to this service yet.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {addons.map((addon) => (
                      <div
                        key={addon.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-[#eee8e2] bg-white/30 p-4"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium text-[#29251f]">
                              {addon.name}
                            </p>

                            <Badge
                              variant="outline"
                              className={
                                addon.isActive
                                  ? "border-green-200 bg-green-50 text-green-700"
                                  : "border-gray-200 bg-gray-50 text-gray-600"
                              }
                            >
                              {addon.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </div>

                          {addon.description && (
                            <p className="mt-1 text-sm text-muted-foreground">
                              {addon.description}
                            </p>
                          )}

                          <p className="mt-1 text-sm font-medium text-[#9b654b]">
                            ₦{Number(addon.price).toLocaleString("en-NG")}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => startEditingAddon(addon)}
                          >
                            <Pencil className="h-3.5 w-3.5 mr-1.5" />
                            Edit
                          </Button>

                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            disabled={deleteAddonMutation.isPending}
                            onClick={() => deleteAddon(addon)}
                            className="text-red-600 hover:text-red-700"
                            aria-label={`Delete ${addon.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* DRAFT ADD-ONS */}
            {!isEditing && draftAddons.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-[#29251f]">
                  Add-ons to be created ({draftAddons.length})
                </h3>

                {draftAddons.map((addon, index) => (
                  <div
                    key={`${addon.name}-${index}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[#eee8e2] bg-white/30 p-4"
                  >
                    <div>
                      <p className="font-medium text-[#29251f]">
                        {addon.name}
                      </p>

                      {addon.description && (
                        <p className="mt-1 text-sm text-muted-foreground">
                          {addon.description}
                        </p>
                      )}

                      <p className="mt-1 text-sm font-medium text-[#9b654b]">
                        ₦{Number(addon.price).toLocaleString("en-NG")}
                      </p>
                    </div>

                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      onClick={() => removeDraftAddon(index)}
                      className="shrink-0 text-red-600"
                      aria-label={`Remove ${addon.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* PUBLISHING */}
        <Card className="border-[#eee8e2] bg-white/30 shadow-none">
          <CardHeader>
            <CardTitle className="text-base text-[#29251f]">
              Publishing
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#29251f]">
                  Active service
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Active services can be displayed to customers.
                </p>
              </div>

              <Switch
                checked={Boolean(form.isActive)}
                onCheckedChange={(checked) =>
                  updateField("isActive", checked)
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sortOrder">Display order</Label>
              <Input
                id="sortOrder"
                type="number"
                min="0"
                step="1"
                value={form.sortOrder ?? 0}
                onChange={(event) =>
                  updateField("sortOrder", Number(event.target.value))
                }
              />
              <p className="text-xs text-muted-foreground">
                Lower numbers appear first.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* AVAILABILITY */}
        {isEditing && id && (
          <Card className="border-[#eee8e2] bg-white/30 shadow-none">
            <CardHeader>
              <CardTitle className="text-base text-[#29251f]">
                Service availability
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Manage available dates, booking times, and slot capacity
                for this {serviceLabel.toLowerCase()} service.
              </p>
            </CardHeader>

            <CardContent>
              <SharedAvailabilityManager
                type={serviceType}
                serviceId={id}
              />
            </CardContent>
          </Card>
        )}

        {/* ACTIONS */}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pb-8">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate(`/service/${serviceType}`)}
            disabled={isSaving || isUploadingImages}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            disabled={isSaving || isUploadingImages}
            className="bg-[#29251f] hover:bg-[#403a32] text-white min-w-40"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : isUploadingImages ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Uploading images...
              </>
            ) : isEditing ? (
              "Save changes"
            ) : (
              "Create service"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default MakeupDetailsPage;
