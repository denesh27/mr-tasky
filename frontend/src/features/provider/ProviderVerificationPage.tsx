import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ImagePlus,
  ShieldCheck,
  UploadCloud,
  User as UserIcon,
  X,
} from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import type { VerificationStatusResponse } from "../../types/models";
import { PageMeta } from "../../components/layout/PageMeta";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Skeleton } from "../../components/ui/Skeleton";
import { ProviderVerificationGate } from "./ProviderVerificationGate";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

interface UploadTileProps {
  label: string;
  preview: string | null;
  onSelect: (file: File) => void;
}

const UploadTile: React.FC<UploadTileProps> = ({ label, preview, onSelect }) => {
  const { t } = useLanguage();
  return (
    <div>
      <span className="block text-[13px] font-semibold text-[#0F2942] mb-1.5">
        {label} <span className="text-[#DC2626]">*</span>
      </span>
      <label className="group relative h-44 rounded-2xl border-2 border-dashed border-[#B8C7D8] hover:border-[#0D6EFD] bg-[#F7F9FC] overflow-hidden flex flex-col items-center justify-center cursor-pointer transition-colors">
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onSelect(f);
          }}
        />
        {preview ? (
          <>
            <img
              src={preview}
              alt={label}
              className="w-full h-full object-cover"
            />
            <span className="absolute inset-0 bg-[#0F2942]/60 text-white text-xs font-semibold flex items-center justify-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <UploadCloud size={16} /> {t("provider.kycReplaceImage")}
            </span>
          </>
        ) : (
          <div className="text-center px-3">
            <UploadCloud size={22} className="mx-auto text-[#0D6EFD] mb-2" />
            <p className="text-xs font-semibold text-[#0F2942]">
              {t("provider.kycClickUpload")}
            </p>
            <p className="text-[11px] text-[#62778C] mt-0.5">
              JPG, PNG / WebP · Max 5MB
            </p>
          </div>
        )}
      </label>
    </div>
  );
};

export const ProviderVerificationPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { toast } = useToast();

  const [fullName, setFullName] = useState("");
  const [idFront, setIdFront] = useState<File | null>(null);
  const [idBack, setIdBack] = useState<File | null>(null);
  const [idSelfie, setIdSelfie] = useState<File | null>(null);
  const [expPhotos, setExpPhotos] = useState<File[]>([]);
  const [previews, setPreviews] = useState<{
    front: string | null;
    back: string | null;
    selfie: string | null;
    exp: string[];
  }>({ front: null, back: null, selfie: null, exp: [] });

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [statusData, setStatusData] =
    useState<VerificationStatusResponse | null>(null);

  useEffect(() => {
    let active = true;
    api
      .get<VerificationStatusResponse>("/api/verification/status")
      .then((res) => {
        if (active) setStatusData(res.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const validateFile = (file: File): boolean => {
    if (!ALLOWED_TYPES.has(file.type)) {
      toast.error("Only JPEG, PNG, or WebP images are supported.");
      return false;
    }
    if (file.size > MAX_BYTES) {
      toast.error(`${file.name} exceeds the 5MB file limit.`);
      return false;
    }
    return true;
  };

  const handleSingleFile = (type: "front" | "back" | "selfie", file: File) => {
    if (!validateFile(file)) return;
    const url = URL.createObjectURL(file);
    if (type === "front") {
      setIdFront(file);
      setPreviews((p) => ({ ...p, front: url }));
    } else if (type === "back") {
      setIdBack(file);
      setPreviews((p) => ({ ...p, back: url }));
    } else {
      setIdSelfie(file);
      setPreviews((p) => ({ ...p, selfie: url }));
    }
  };

  const handlePortfolioFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files || []).filter(validateFile);
    if (incoming.length + expPhotos.length > 5) {
      toast.error("You can attach up to 5 portfolio photos.");
      return;
    }
    setExpPhotos((prev) => [...prev, ...incoming]);
    setPreviews((p) => ({
      ...p,
      exp: [...p.exp, ...incoming.map((f) => URL.createObjectURL(f))],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (fullName.trim().length < 2) {
      setError("Enter your full legal name exactly as printed on your MyKad.");
      return;
    }
    if (!idFront || !idBack || !idSelfie || expPhotos.length === 0) {
      setError(
        "Upload your ID Front, ID Back, Selfie with ID, and at least one trade portfolio photo.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("full_name", fullName.trim());
      formData.append("id_front_image", idFront);
      formData.append("id_back_image", idBack);
      formData.append("id_selfie_image", idSelfie);
      expPhotos.forEach((f) => formData.append("experience_photos", f));

      await api.post("/api/verification/submit", formData);
      toast.success("Verification documents submitted for review.");
      navigate("/dashboard");
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Unable to submit verification application."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingStatus) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-56 w-full rounded-2xl" />
      </main>
    );
  }

  if (statusData?.verification_status === "pending") {
    return (
      <main className="px-4">
        <PageMeta title="Verification Pending" />
        <ProviderVerificationGate statusData={statusData} />
      </main>
    );
  }

  if (statusData?.verification_status === "approved") {
    return (
      <main className="max-w-lg mx-auto my-12 px-4">
        <PageMeta title="Already Verified" />
        <div className="rounded-3xl glass-surface-strong p-8 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#E6F7F5] text-[#0F766E] flex items-center justify-center mx-auto">
            <ShieldCheck size={30} />
          </div>
          <h1 className="text-2xl font-extrabold text-[#0F2942]">
            {t("provider.kycAlreadyVerifiedTitle")}
          </h1>
          <p className="text-sm text-[#435970]">
            {t("provider.kycAlreadyVerifiedBody")}
          </p>
          <Button className="w-full" onClick={() => navigate("/dashboard")}>
            {t("profile.openStudio")}
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <PageMeta title={t("provider.kycPageTitle")} />

      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
          <ShieldCheck size={15} /> {t("provider.kycStorageNote")}
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
          {t("provider.kycPageTitle")}
        </h1>
        <p className="text-sm text-[#435970] leading-relaxed">
          {t("provider.kycPageBody")}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#DC2626]"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="rounded-2xl glass-surface p-6 space-y-4">
          <h2 className="text-base font-bold text-[#0F2942]">
            {t("provider.kycStep1")}
          </h2>
          <Input
            label={t("provider.kycLegalNameLabel")}
            placeholder="e.g. Muhammad Hafiz Bin Ismail"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            leftIcon={<UserIcon size={16} />}
            required
          />
        </section>

        <section className="rounded-2xl glass-surface p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#0F2942]">
              {t("provider.kycStep2")}
            </h2>
            <p className="text-xs text-[#435970] mt-0.5">
              {t("provider.kycStep2Desc")}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <UploadTile
              label={t("provider.kycIdFront")}
              preview={previews.front}
              onSelect={(f) => handleSingleFile("front", f)}
            />
            <UploadTile
              label={t("provider.kycIdBack")}
              preview={previews.back}
              onSelect={(f) => handleSingleFile("back", f)}
            />
            <UploadTile
              label={t("provider.kycIdSelfie")}
              preview={previews.selfie}
              onSelect={(f) => handleSingleFile("selfie", f)}
            />
          </div>
        </section>

        <section className="rounded-2xl glass-surface p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#0F2942]">
              {t("provider.kycStep3")}
            </h2>
            <p className="text-xs text-[#435970] mt-0.5">
              {t("provider.kycStep3Desc")}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {previews.exp.length < 5 && (
              <label className="aspect-square rounded-xl border-2 border-dashed border-[#B8C7D8] hover:border-[#0D6EFD] bg-[#F7F9FC] flex flex-col items-center justify-center cursor-pointer text-[#435970] gap-1">
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={handlePortfolioFiles}
                />
                <ImagePlus size={20} className="text-[#0D6EFD]" />
                <span className="text-xs font-semibold">
                  {t("provider.kycAddPhoto")}
                </span>
              </label>
            )}

            {previews.exp.map((src, idx) => (
              <div
                key={idx}
                className="relative aspect-square rounded-xl overflow-hidden border border-[#D8E2EC]"
              >
                <img
                  src={src}
                  alt={`Portfolio sample ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  aria-label="Remove portfolio photo"
                  onClick={() => {
                    setExpPhotos((prev) => prev.filter((_, i) => i !== idx));
                    setPreviews((p) => ({
                      ...p,
                      exp: p.exp.filter((_, i) => i !== idx),
                    }));
                  }}
                  className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-[#DC2626] text-white flex items-center justify-center cursor-pointer"
                >
                  <X size={13} />
                </button>
              </div>
            ))}
          </div>
        </section>

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => navigate("/dashboard")}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" size="lg" loading={submitting}>
            <ShieldCheck size={17} /> {t("provider.kycSubmitBtn")}
          </Button>
        </div>
      </form>
    </main>
  );
};
