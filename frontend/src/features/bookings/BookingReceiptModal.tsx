import React, { useMemo } from "react";
import { Printer, ShieldCheck, CheckCircle2 } from "lucide-react";
import type { BookingDetail } from "../../types/models";
import { useLanguage } from "../../context/LanguageContext";
import { formatDateMy, formatRm } from "../../lib/format";
import { BrandMark } from "../../components/layout/BrandMark";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";

interface BookingReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: BookingDetail;
}

const VerificationQrMatrix: React.FC<{ seed: string }> = ({ seed }) => {
  const cells = useMemo(() => {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const grid: boolean[] = [];
    for (let r = 0; r < 11; r++) {
      for (let c = 0; c < 11; c++) {
        const isFinder =
          (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3);
        if (isFinder) {
          grid.push(true);
        } else {
          hash = Math.imul(hash ^ (r * 31 + c * 17), 16777619);
          grid.push((hash >>> 24) % 2 === 0);
        }
      }
    }
    return grid;
  }, [seed]);

  return (
    <svg
      width="88"
      height="88"
      viewBox="0 0 11 11"
      role="img"
      aria-label={`Verification QR for ${seed}`}
      className="rounded-lg bg-white p-1.5 border border-[#D8E2EC] shrink-0"
    >
      {cells.map((filled, idx) =>
        filled ? (
          <rect
            key={idx}
            x={idx % 11}
            y={Math.floor(idx / 11)}
            width="0.92"
            height="0.92"
            rx="0.15"
            fill="#0F2942"
          />
        ) : null,
      )}
    </svg>
  );
};

export const BookingReceiptModal: React.FC<BookingReceiptModalProps> = ({
  isOpen,
  onClose,
  booking,
}) => {
  const { language, t } = useLanguage();

  const warrantyUntil = useMemo(() => {
    const base = new Date(booking.updated_at || booking.scheduled_date);
    if (Number.isNaN(base.getTime())) return "—";
    const expiry = new Date(base.getTime() + 30 * 24 * 60 * 60 * 1000);
    return formatDateMy(expiry.toISOString(), language);
  }, [booking.updated_at, booking.scheduled_date, language]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("receipt.modalTitle")}
      subtitle={t("receipt.modalSubtitle")}
      size="lg"
    >
      <div className="space-y-5">
        <div
          id="mrtasky-printable-receipt"
          className="rounded-2xl bg-white border border-[#D8E2EC] p-6 sm:p-8 space-y-6"
        >
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#EEF3F8]">
            <div className="space-y-2">
              <BrandMark />
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E6F7F5] border border-[#0F766E]/30 text-[11px] font-bold text-[#0F766E]">
                <CheckCircle2 size={13} />
                {t("receipt.officialStamp")}
              </div>
            </div>

            <div className="sm:text-right space-y-1">
              <p className="text-xs font-medium text-[#62778C]">
                {t("receipt.bookingRef")}
              </p>
              <p className="font-mono-code text-base font-extrabold text-[#0F2942]">
                {booking.booking_code}
              </p>
              <p className="text-xs text-[#62778C]">
                {t("receipt.completedOn")}:{" "}
                <strong className="text-[#0F2942]">
                  {formatDateMy(booking.updated_at, language)}
                </strong>
              </p>
            </div>
          </div>

          {/* Parties & Job Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="rounded-xl bg-[#F7F9FC] border border-[#EEF3F8] p-4 space-y-1">
              <p className="text-xs font-semibold text-[#62778C]">
                {t("receipt.customerLabel")}
              </p>
              <p className="font-bold text-[#0F2942]">{booking.client_name}</p>
              <p className="text-xs text-[#435970]">{booking.service_address}</p>
            </div>

            <div className="rounded-xl bg-[#F7F9FC] border border-[#EEF3F8] p-4 space-y-1">
              <p className="text-xs font-semibold text-[#62778C]">
                {t("receipt.providerLabel")}
              </p>
              <p className="font-bold text-[#0F2942]">
                {booking.provider_name}
              </p>
              <p className="text-xs text-[#435970]">
                {t("receipt.scheduledSlot")}:{" "}
                {formatDateMy(booking.scheduled_date, language)} ·{" "}
                {booking.scheduled_slot}
              </p>
            </div>
          </div>

          {/* Itemized Summary */}
          <div className="rounded-xl border border-[#D8E2EC] overflow-hidden">
            <div className="px-4 py-2.5 bg-[#F7F9FC] border-b border-[#EEF3F8] text-xs font-bold text-[#435970]">
              {t("receipt.itemizedHeading")}
            </div>
            <div className="px-4 py-3.5 flex items-center justify-between text-sm">
              <span className="font-semibold text-[#0F2942]">
                {booking.service_name}
              </span>
              <span className="font-bold text-[#0F2942] tabular-nums-strict">
                {formatRm(booking.quoted_price, language)}
              </span>
            </div>
            <div className="px-4 py-3.5 bg-[#EEF3F8]/70 border-t border-[#D8E2EC] flex items-center justify-between">
              <span className="text-sm font-bold text-[#0F2942]">
                {t("receipt.totalQuoted")}
              </span>
              <span className="text-xl font-extrabold text-[#0B5ED7] tabular-nums-strict">
                {formatRm(booking.quoted_price, language)}
              </span>
            </div>
          </div>

          {/* 30-Day Workmanship Warranty + QR */}
          <div className="rounded-2xl bg-[#0F2942] text-white p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5EEAD4]">
                <ShieldCheck size={15} /> {t("receipt.warrantyBadge")} ·{" "}
                {t("receipt.warrantyValidUntil", { date: warrantyUntil })}
              </div>
              <p className="text-xs text-[#CBD5E1] leading-relaxed max-w-lg">
                {t("receipt.warrantyTerms")}
              </p>
            </div>
            <div className="flex flex-col items-center gap-1 shrink-0">
              <VerificationQrMatrix seed={booking.booking_code} />
              <span className="text-[10px] text-[#94A3B8] text-center max-w-24">
                {t("receipt.qrCaption")}
              </span>
            </div>
          </div>
        </div>

        <div className="no-print flex justify-end gap-2.5">
          <Button variant="outline" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button variant="primary" onClick={() => window.print()}>
            <Printer size={16} /> {t("receipt.printPdfBtn")}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
