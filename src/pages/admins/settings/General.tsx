import { useEffect, useState } from "react";
import { toast } from "sonner";

// import {
//   useAdminSettings,
//   useUpdateAdminSetting,
// } from "@/src/api/features/admin-settings";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAdminSettings,useUpdateAdminSetting } from "@/api/requests/admin-settings";

const fields = [
  { key: "contact_email", label: "Contact email", placeholder: "hello@example.com" },
  { key: "whatsapp_number", label: "WhatsApp number", placeholder: "+234..." },
  { key: "address", label: "Business address", placeholder: "Enter business address" },
  { key: "hero_title", label: "Homepage hero title", placeholder: "Enter hero title" },
  { key: "hero_subtitle", label: "Homepage hero subtitle", placeholder: "Enter hero subtitle" },
  { key: "footer_tagline", label: "Footer tagline", placeholder: "Enter footer tagline" },
] as const;

type GeneralValues = Record<(typeof fields)[number]["key"], string>;

const emptyValues: GeneralValues = {
  contact_email: "",
  whatsapp_number: "",
  address: "",
  hero_title: "",
  hero_subtitle: "",
  footer_tagline: "",
};

const GeneralSettings = () => {
  const { data, isLoading, isError } = useAdminSettings();
  const updateSetting = useUpdateAdminSetting();
  const [values, setValues] = useState<GeneralValues>(emptyValues);
  const [socialLinks, setSocialLinks] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!data) return;

    const nextValues = { ...emptyValues };

    data.forEach((setting) => {
      if (setting.key in nextValues) {
        nextValues[setting.key as keyof GeneralValues] =
          setting.value == null ? "" : String(setting.value);
      }

      if (setting.key === "social_links" && setting.valueJson) {
        setSocialLinks(
          Object.fromEntries(
            Object.entries(setting.valueJson).map(([key, value]) => [
              key,
              String(value ?? ""),
            ]),
          ),
        );
      }
    });

    setValues(nextValues);
  }, [data]);

  const handleSave = async () => {
    try {
      await Promise.all(
        fields.map(({ key }) =>
          updateSetting.mutateAsync({
            key,
            payload: { value: values[key] },
          }),
        ),
      );

      await updateSetting.mutateAsync({
        key: "social_links",
        payload: { valueJson: socialLinks },
      });

      toast.success("General settings updated");
    } catch {
      toast.error("Unable to update general settings");
    }
  };

  if (isLoading) return <p className="text-xs text-[#918477]">Loading general settings...</p>;
  if (isError || !data) return <p className="text-xs text-red-600">Unable to load general settings.</p>;

  return (
    <div className="space-y-7">
      <section className="grid gap-5 md:grid-cols-2">
        {fields.map(({ key, label, placeholder }) => (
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
      </section>

      <section className="space-y-4 border-t border-[#ded4c6] pt-6">
        <div>
          <h3 className="text-sm font-semibold text-[#29251f]">Social links</h3>
          <p className="mt-1 text-xs text-[#918477]">
            Add or update your business social media URLs.
          </p>
        </div>

        {["instagram", "facebook", "tiktok", "youtube", "x"].map((platform) => (
          <div key={platform} className="space-y-2">
            <label className="text-xs font-medium capitalize text-[#29251f]">
              {platform}
            </label>
            <Input
              value={socialLinks[platform] ?? ""}
              placeholder={`https://${platform}.com/...`}
              onChange={(event) =>
                setSocialLinks((current) => ({
                  ...current,
                  [platform]: event.target.value,
                }))
              }
              className="rounded-none border-[#d9cebf] text-xs"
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
          {updateSetting.isPending ? "Saving..." : "Save general settings"}
        </Button>
      </div>
    </div>
  );
};

export default GeneralSettings;