import React, { useState } from "react";
import { Camera, Plus, Save, Trash2 } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { formatRm } from "../../lib/format";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import type {
  Category,
  ProviderStudioProfile,
  ServiceRate,
} from "../../types/models";
import { AddressAutocomplete } from "../../components/ui/AddressAutocomplete";
import { Avatar } from "../../components/ui/Avatar";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Textarea } from "../../components/ui/Textarea";

interface ProviderProfileEditorProps {
  profile: ProviderStudioProfile;
  categories: Category[];
  onSaved: () => void;
}

export const ProviderProfileEditor: React.FC<ProviderProfileEditorProps> = ({
  profile,
  categories,
  onSaved,
}) => {
  const { language, t, localizeCategory } = useLanguage();
  const { toast } = useToast();

  const [phone, setPhone] = useState(profile.phone_number || "");
  const [location, setLocation] = useState(profile.location || "");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    profile.latitude !== null && profile.longitude !== null
      ? { lat: Number(profile.latitude), lng: Number(profile.longitude) }
      : null,
  );
  const [bio, setBio] = useState(profile.bio || "");
  const [yearsExp, setYearsExp] = useState(String(profile.years_experience ?? 2));
  const [radiusKm, setRadiusKm] = useState(String(profile.service_radius_km ?? 25));
  const [responseMins, setResponseMins] = useState(
    String(profile.response_time_mins ?? 30),
  );
  const [isAvailable, setIsAvailable] = useState(profile.is_available);
  const [categoryIds, setCategoryIds] = useState<string[]>(
    profile.category_ids || [],
  );
  const [serviceRates, setServiceRates] = useState<ServiceRate[]>(
    profile.service_rates || [],
  );

  const [newServiceName, setNewServiceName] = useState("");
  const [newServicePrice, setNewServicePrice] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const toggleCategory = (catId: string) => {
    setCategoryIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId],
    );
  };

  const handleAddRate = () => {
    const trimmed = newServiceName.trim();
    const numPrice = Number(newServicePrice);
    if (!trimmed || !Number.isFinite(numPrice) || numPrice < 0) {
      toast.error("Enter a service name and valid RM price.");
      return;
    }
    setServiceRates((prev) => [...prev, { name: trimmed, price: numPrice }]);
    setNewServiceName("");
    setNewServicePrice("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("phone_number", phone.trim());
      formData.append("location", location.trim());
      if (coords) {
        formData.append("latitude", String(coords.lat));
        formData.append("longitude", String(coords.lng));
      }
      formData.append("bio", bio.trim());
      formData.append("years_experience", yearsExp);
      formData.append("service_radius_km", radiusKm);
      formData.append("response_time_mins", responseMins);
      formData.append("is_available", String(isAvailable));
      formData.append("category_ids", JSON.stringify(categoryIds));
      formData.append("service_rates", JSON.stringify(serviceRates));
      if (avatarFile) formData.append("profile_image", avatarFile);

      await api.post("/api/provider/profile", formData);
      toast.success("Provider profile and service rates saved.");
      onSaved();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Unable to save provider profile."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-2xl glass-surface p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EEF3F8]">
          <div className="flex items-center gap-4">
            <Avatar
              src={avatarPreview || profile.profile_image}
              name={profile.name}
              size="lg"
            />
            <div>
              <p className="text-sm font-bold text-[#0F2942]">{profile.name}</p>
              <label className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B5ED7] hover:underline cursor-pointer">
                <Camera size={14} /> {t("provider.uploadAvatar")}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setAvatarFile(f);
                      setAvatarPreview(URL.createObjectURL(f));
                    }
                  }}
                />
              </label>
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-[#D8E2EC] bg-[#F7F9FC] text-sm font-semibold text-[#0F2942] cursor-pointer">
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="w-4 h-4 rounded accent-[#0F766E]"
            />
            {t("provider.acceptingNewBookings")}
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label={t("provider.contactPhoneLabel")}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="012-918 4420"
            required
          />
          <AddressAutocomplete
            label={t("provider.serviceAreaLabel")}
            value={location}
            onChange={(val) => {
              setLocation(val);
              setCoords(null);
            }}
            onSelectSuggestion={(s) => setCoords({ lat: s.lat, lng: s.lng })}
            placeholder={t("provider.serviceAreaPlaceholder")}
            helperText={
              coords
                ? t("provider.coordsLocked", {
                    lat: coords.lat.toFixed(4),
                    lng: coords.lng.toFixed(4),
                  })
                : t("provider.coordsHint")
            }
            required
          />
        </div>

        <Textarea
          label={t("provider.bioLabel")}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder={t("provider.bioPlaceholder")}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label={t("provider.yearsExpLabel")}
            type="number"
            min={0}
            max={60}
            value={yearsExp}
            onChange={(e) => setYearsExp(e.target.value)}
          />
          <Input
            label={t("provider.radiusLabel")}
            type="number"
            min={1}
            max={200}
            value={radiusKm}
            onChange={(e) => setRadiusKm(e.target.value)}
          />
          <Input
            label={t("provider.replyTimeLabel")}
            type="number"
            min={5}
            max={1440}
            value={responseMins}
            onChange={(e) => setResponseMins(e.target.value)}
          />
        </div>
      </div>

      {/* Categories Selector */}
      <div className="rounded-2xl glass-surface p-6 space-y-4">
        <div>
          <h3 className="text-base font-bold text-[#0F2942]">
            {t("provider.categoriesTitle")}
          </h3>
          <p className="text-xs text-[#435970] mt-0.5">
            {t("provider.categoriesDesc")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const active = categoryIds.includes(cat.categoryid);
            return (
              <button
                key={cat.categoryid}
                type="button"
                aria-pressed={active}
                onClick={() => toggleCategory(cat.categoryid)}
                className={`min-h-10 px-3.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#EBF3FF] border-[#0D6EFD] text-[#0B5ED7]"
                    : "bg-white border-[#D8E2EC] text-[#435970] hover:border-[#B8C7D8]"
                }`}
              >
                {localizeCategory(cat).name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Service Rates Table */}
      <div className="rounded-2xl glass-surface p-6 space-y-4">
        <div>
          <h3 className="text-base font-bold text-[#0F2942]">
            {t("provider.rateSheetTitle")}
          </h3>
          <p className="text-xs text-[#435970] mt-0.5">
            {t("provider.rateSheetDesc")}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-end">
          <div className="flex-1 w-full">
            <Input
              label={t("provider.serviceItemLabel")}
              placeholder="e.g. 1.5HP Chemical Overhaul"
              value={newServiceName}
              onChange={(e) => setNewServiceName(e.target.value)}
            />
          </div>
          <div className="w-full sm:w-36">
            <Input
              label={t("provider.priceRmLabel")}
              type="number"
              min={0}
              placeholder="140"
              value={newServicePrice}
              onChange={(e) => setNewServicePrice(e.target.value)}
            />
          </div>
          <Button variant="secondary" onClick={handleAddRate}>
            <Plus size={16} /> {t("provider.addRateBtn")}
          </Button>
        </div>

        {serviceRates.length > 0 && (
          <div className="rounded-xl border border-[#EEF3F8] divide-y divide-[#EEF3F8]">
            {serviceRates.map((rate, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between px-4 py-3 text-sm"
              >
                <span className="font-semibold text-[#0F2942]">{rate.name}</span>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-[#0B5ED7] tabular-nums-strict">
                    {formatRm(rate.price, language)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${rate.name}`}
                    onClick={() =>
                      setServiceRates((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="min-w-9 min-h-9 rounded-lg text-[#62778C] hover:text-[#DC2626] hover:bg-[#FEF2F2] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <Button type="submit" size="lg" loading={saving}>
          <Save size={17} /> {t("provider.saveProfileBtn")}
        </Button>
      </div>
    </form>
  );
};
