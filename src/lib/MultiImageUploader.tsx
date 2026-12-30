import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { imageUpload } from "./ImageUpload";

type UploadedImage = { url: string; publicId: string };

interface Props {
  onUploaded: (images: UploadedImage[]) => void;
  onUploadingChange: (uploading: boolean) => void;
  disabled?: boolean;
}

export default function MultiImageUploader({
  onUploaded,
  onUploadingChange,
  disabled,
}: Props) {
  const [uploading, setUploading] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const files = Array.from(input.files ?? []);
    input.value = ""; // lets the same file be picked again
    if (!files.length) return;

    setUploading(true);
    onUploadingChange(true);

const results = await Promise.allSettled(
  files.map(async (file) => {
    const { secureUrl, publicId } = await imageUpload(file);
    return { url: secureUrl, publicId: publicId ?? "" };
  })
);
    // The dialog was closed mid-upload, so don't add to the next form
    if (!mounted.current) return;

    const uploaded = results.flatMap((r) =>
      r.status === "fulfilled" ? [r.value] : []
    );
    const failed = results.length - uploaded.length;

    if (uploaded.length) onUploaded(uploaded);
    if (failed) toast.error(`${failed} image(s) failed to upload.`);

    setUploading(false);
    onUploadingChange(false);
  };

  return (
    <label className="flex cursor-pointer flex-col items-center gap-2 border border-dashed border-[#d5c8b7] bg-white/40 p-6 text-xs text-[#887a6d]">
      {uploading ? (
        <Loader2 size={18} className="animate-spin" />
      ) : (
        <ImagePlus size={18} />
      )}
      {uploading ? "Uploading..." : "Choose images"}
      <input
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        disabled={disabled || uploading}
        onChange={handleFiles}
      />
    </label>
  );
}