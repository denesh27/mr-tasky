import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, Clock } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { formatRm, getTodayIso } from "../../lib/format";
import { bookingFormSchema } from "../../lib/schemas";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import type {
  ProviderSummary,
  ServiceRate,
  SlotAvailability,
} from "../../types/models";
import { AddressAutocomplete } from "../../components/ui/AddressAutocomplete";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { Select } from "../../components/ui/Select";
import { Skeleton } from "../../components/ui/Skeleton";
import { Textarea } from "../../components/ui/Textarea";

interface BookServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  provider: ProviderSummary;
  initialRate?: ServiceRate | null;
}

export const BookServiceModal: React.FC<BookServiceModalProps> = ({
  isOpen,
  onClose,
  provider,
  initialRate,
}) => {
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const { toast } = useToast();

  const defaultRate = initialRate || provider.service_rates[0] || null;
  const [selectedService, setSelectedService] = useState(
    defaultRate?.name || "General Service Inspection",
  );
  const [quotedPrice, setQuotedPrice] = useState(
    defaultRate ? Number(defaultRate.price) : 100,
  );
  const [scheduledDate, setScheduledDate] = useState(getTodayIso());
  const [scheduledSlot, setScheduledSlot] = useState("");
  const [serviceAddress, setServiceAddress] = useState("");
  const [notes, setNotes] = useState("");

  const [slots, setSlots] = useState<SlotAvailability[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");
  const [slotsReloadKey, setSlotsReloadKey] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialRate) {
      setSelectedService(initialRate.name);
      setQuotedPrice(Number(initialRate.price));
    } else if (provider.service_rates[0]) {
      setSelectedService(provider.service_rates[0].name);
      setQuotedPrice(Number(provider.service_rates[0].price));
    }
    setFieldErrors({});
    setSubmitError("");
  }, [isOpen, initialRate, provider.service_rates]);

  useEffect(() => {
    if (!isOpen || !scheduledDate) return;
    let active = true;
    setSlotsLoading(true);
    setSlotsError("");
    setScheduledSlot("");

    api
      .get<{ slots: SlotAvailability[] }>(
        `/api/providers/${provider.profile_id}/availability`,
        { params: { date: scheduledDate } },
      )
      .then((res) => {
        if (!active) return;
        setSlots(res.data.slots);
        const firstOpen = res.data.slots.find((s) => s.available);
        if (firstOpen) setScheduledSlot(firstOpen.slot);
      })
      .catch((err) => {
        if (!active) return;
        setSlots([]);
        setSlotsError(
          getApiErrorMessage(
            err,
            "Could not load time slots for this date. Check your connection and retry.",
          ),
        );
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, provider.profile_id, scheduledDate, slotsReloadKey]);

  const handleServiceSelect = (serviceName: string) => {
    setSelectedService(serviceName);
    const found = provider.service_rates.find((r) => r.name === serviceName);
    if (found) setQuotedPrice(Number(found.price));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setSubmitError("");

    const parsed = bookingFormSchema.safeParse({
      service_name: selectedService,
      quoted_price: quotedPrice,
      scheduled_date: scheduledDate,
      scheduled_slot: scheduledSlot,
      service_address: serviceAddress,
      notes,
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post<{ booking_id: number; booking_code: string }>(
        "/api/bookings",
        {
          provider_profile_id: provider.profile_id,
          category_id: provider.category_ids[0] || null,
          ...parsed.data,
        },
      );
      toast.success(`Booking ${res.data.booking_code} sent to ${provider.name}.`);
      onClose();
      navigate(`/bookings/${res.data.booking_id}`);
    } catch (err) {
      setSubmitError(
        getApiErrorMessage(err, "Unable to create booking. Try another slot."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const rateOptions =
    provider.service_rates.length > 0
      ? provider.service_rates.map((r) => ({
          value: r.name,
          label: `${r.name} — ${formatRm(r.price)}`,
        }))
      : [{ value: "General Service Inspection", label: "General Service Inspection — RM 100" }];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("bookingModal.title", { name: provider.name })}
      subtitle={t("bookingModal.subtitle")}
      size="md"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {submitError && (
          <div
            role="alert"
            className="rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#DC2626]"
          >
            {submitError}
          </div>
        )}

        <Select
          label={t("bookingModal.serviceLabel")}
          value={selectedService}
          onChange={(e) => handleServiceSelect(e.target.value)}
          options={rateOptions}
          error={fieldErrors.service_name}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label={t("bookingModal.dateLabel")}
            type="date"
            min={getTodayIso()}
            value={scheduledDate}
            onChange={(e) => setScheduledDate(e.target.value)}
            leftIcon={<Calendar size={16} />}
            error={fieldErrors.scheduled_date}
            required
          />

          <div className="rounded-xl border border-[#D8E2EC] bg-[#F7F9FC] px-4 py-2.5 flex flex-col justify-center">
            <span className="text-xs font-medium text-[#62778C]">
              {t("bookingModal.estimatedQuote")}
            </span>
            <span className="text-lg font-extrabold text-[#0F2942] tabular-nums-strict">
              {formatRm(quotedPrice, language)}
            </span>
          </div>
        </div>

        <div>
          <span className="block text-[13px] font-semibold text-[#0F2942] mb-2">
            {t("bookingModal.slotLabel")} <span className="text-[#DC2626]">*</span>
          </span>
          {slotsLoading ? (
            <div className="grid grid-cols-2 gap-2.5">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-14 rounded-xl" />
              ))}
            </div>
          ) : slotsError ? (
            <div
              role="alert"
              className="rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] p-3.5 flex items-center justify-between gap-3"
            >
              <p className="text-xs font-medium text-[#DC2626]">
                {t("bookingModal.slotsLoadError", { detail: slotsError })}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSlotsReloadKey((k) => k + 1)}
              >
                {t("common.retryShort")}
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {slots.map((item) => {
                const selected = scheduledSlot === item.slot;
                return (
                  <button
                    key={item.slot}
                    type="button"
                    disabled={!item.available}
                    title={!item.available ? item.reason : undefined}
                    onClick={() => setScheduledSlot(item.slot)}
                    className={`min-h-14 px-3.5 py-2.5 rounded-xl border text-left transition-all flex flex-col justify-center ${
                      !item.available
                        ? "bg-[#EEF3F8] border-[#D8E2EC] text-[#62778C] opacity-70 cursor-not-allowed"
                        : selected
                          ? "bg-[#EBF3FF] border-[#0D6EFD] text-[#0F2942] ring-2 ring-[#0D6EFD]/15 cursor-pointer"
                          : "bg-white border-[#D8E2EC] text-[#0F2942] hover:border-[#0D6EFD] cursor-pointer"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold tabular-nums-strict">
                      <Clock size={14} /> {item.slot}
                    </span>
                    <span className="text-[11px] font-medium mt-0.5">
                      {item.available
                        ? t("bookingModal.available")
                        : item.reason || t("bookingModal.unavailable")}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          {fieldErrors.scheduled_slot && (
            <p className="mt-1.5 text-xs font-medium text-[#DC2626]">
              {fieldErrors.scheduled_slot}
            </p>
          )}
        </div>

        <AddressAutocomplete
          label={t("bookingModal.addressLabel")}
          placeholder={t("bookingModal.addressPlaceholder")}
          helperText={t("bookingModal.addressHelper")}
          value={serviceAddress}
          onChange={setServiceAddress}
          error={fieldErrors.service_address}
          required
        />

        <Textarea
          label={t("bookingModal.notesLabel")}
          placeholder={t("bookingModal.notesPlaceholder")}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
          <Button variant="outline" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            loading={submitting}
            disabled={!scheduledSlot}
            disabledReason={t("bookingModal.chooseSlotReason")}
          >
            {t("bookingModal.confirmRequest")}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
