import React, { useEffect, useState } from "react";
import { UploadCloud } from "lucide-react";
import { api, getApiErrorMessage, resolveMediaUrl } from "../../lib/api";
import { CATEGORY_ICON_OPTIONS } from "../../lib/categoryIcons";
import { useToast } from "../../context/ToastContext";
import type { Category } from "../../types/models";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { SafeImage } from "../../components/ui/SafeImage";
import { Select } from "../../components/ui/Select";
import { Textarea } from "../../components/ui/Textarea";

interface CategoryFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  category: Category | null;
  onSaved: () => void;
}

export const CategoryFormModal: React.FC<CategoryFormModalProps> = ({
  isOpen,
  onClose,
  category,
  onSaved,
}) => {
  const { toast } = useToast();
  const isEdit = Boolean(category);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [iconName, setIconName] = useState("Wrench");
  const [isFeatured, setIsFeatured] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    setFile(null);
    if (category) {
      setName(category.categoryname);
      setDescription(category.description || "");
      setIconName(category.icon_name || "Wrench");
      setIsFeatured(Boolean(category.is_featured));
      setPreview(resolveMediaUrl(category.category_image));
    } else {
      setName("");
      setDescription("");
      setIconName("Wrench");
      setIsFeatured(false);
      setPreview(null);
    }
  }, [isOpen, category]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (name.trim().length < 2) {
      setError("Category name must be at least 2 characters.");
      return;
    }
    if (description.trim().length < 10) {
      setError("Provide a clear description of at least 10 characters.");
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("categoryname", name.trim());
      formData.append("description", description.trim());
      formData.append("icon_name", iconName);
      formData.append("is_featured", String(isFeatured));
      if (file) formData.append("category_image", file);

      if (isEdit && category) {
        await api.put(`/api/category/${category.categoryid}`, formData);
        toast.success(`Updated "${name.trim()}"`);
      } else {
        await api.post("/api/category", formData);
        toast.success(`Created "${name.trim()}"`);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to save category."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? "Edit service category" : "Add service category"}
      subtitle="Visible in the public marketplace directory and provider onboarding."
      size="md"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#DC2626]"
          >
            {error}
          </div>
        )}

        <Input
          label="Category name"
          placeholder="e.g. Solar Panel Maintenance"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <Textarea
          label="Description"
          placeholder="Explain what services belong in this category..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <Select
            label="Fallback icon"
            value={iconName}
            onChange={(e) => setIconName(e.target.value)}
            options={CATEGORY_ICON_OPTIONS.map((key) => ({
              value: key,
              label: key,
            }))}
          />

          <label className="min-h-11 px-3.5 rounded-xl border border-[#D8E2EC] bg-[#F7F9FC] flex items-center gap-2.5 text-sm font-semibold text-[#0F2942] cursor-pointer">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="w-4 h-4 rounded accent-[#0D6EFD]"
            />
            Featured on Home
          </label>
        </div>

        <div>
          <span className="block text-[13px] font-semibold text-[#0F2942] mb-1.5">
            Category banner image (optional)
          </span>
          <div className="flex items-center gap-4">
            <label className="flex-1 min-h-14 px-4 py-3 rounded-xl border-2 border-dashed border-[#B8C7D8] hover:border-[#0D6EFD] bg-[#F7F9FC] flex items-center gap-3 cursor-pointer">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setFile(f);
                    setPreview(URL.createObjectURL(f));
                  }
                }}
              />
              <UploadCloud size={18} className="text-[#0D6EFD] shrink-0" />
              <span className="text-xs font-semibold text-[#435970]">
                {preview ? "Replace image (JPG/PNG/WebP)" : "Upload image (max 5MB)"}
              </span>
            </label>
            {preview && (
              <div className="w-16 h-16 rounded-xl overflow-hidden border border-[#D8E2EC] shrink-0">
                <SafeImage
                  src={preview}
                  alt="Category preview"
                  fallbackLabel="No image"
                />
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {isEdit ? "Save changes" : "Create category"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
