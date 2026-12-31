import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Star,
} from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import {
  buildWhatsAppUrl,
  formatDateMy,
  formatRelativeTime,
  formatRm,
} from "../../lib/format";
import { useAuth } from "../../context/AuthContext";
import { useLanguage, type TranslationKey } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { useRealtimeEvents } from "../../hooks/useRealtimeEvents";
import type { BookingDetail, BookingStatus } from "../../types/models";
import { PageMeta } from "../../components/layout/PageMeta";
import { Avatar } from "../../components/ui/Avatar";
import { Button } from "../../components/ui/Button";
import { ErrorState } from "../../components/ui/ErrorState";
import { Modal } from "../../components/ui/Modal";
import { Skeleton } from "../../components/ui/Skeleton";
import { StarRating } from "../../components/ui/StarRating";
import { Textarea } from "../../components/ui/Textarea";
import { BookingReceiptModal } from "./BookingReceiptModal";
import { BookingStatusBadge } from "./BookingStatusBadge";
import { LiveDispatchTracker } from "./LiveDispatchTracker";
import { ReviewModal } from "./ReviewModal";

const TIMELINE_STEPS: Array<{ status: BookingStatus; labelKey: TranslationKey }> = [
  { status: "pending", labelKey: "bookings.stepRequested" },
  { status: "accepted", labelKey: "bookings.stepConfirmed" },
  { status: "in_progress", labelKey: "bookings.stepInProgress" },
  { status: "completed", labelKey: "bookings.stepCompleted" },
];

export const BookingDetailPage: React.FC = () => {
  const { bookingId } = useParams();
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const { toast } = useToast();

  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [reviewOpen, setReviewOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);

  const [messageInput, setMessageInput] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);

  const { connected: realtimeConnected } = useRealtimeEvents({
    enabled: Boolean(user && bookingId),
    onBookingUpdated: (ev) => {
      if (String(ev.booking_id) !== String(bookingId)) return;
      setBooking((prev) =>
        prev
          ? {
              ...prev,
              status: ev.status,
              cancellation_reason:
                ev.cancellation_reason ?? prev.cancellation_reason,
              updated_at: ev.updated_at || prev.updated_at,
            }
          : prev,
      );
    },
    onBookingMessage: (msg) => {
      if (String(msg.booking_id) !== String(bookingId)) return;
      setBooking((prev) => {
        if (!prev) return prev;
        if (prev.messages.some((m) => m.message_id === msg.message_id)) {
          return prev;
        }
        return { ...prev, messages: [...prev.messages, msg] };
      });
    },
  });

  const loadBooking = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<BookingDetail>(`/api/bookings/${bookingId}`);
      setBooking(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load booking details."));
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  const handleStatusChange = async (
    nextStatus: BookingStatus,
    reason?: string,
  ) => {
    if (!booking) return;
    setUpdatingStatus(true);
    try {
      await api.patch(`/api/bookings/${booking.booking_id}/status`, {
        status: nextStatus,
        cancellation_reason: reason || undefined,
      });
      toast.success(`Booking updated to ${nextStatus.replace("_", " ")}.`);
      setCancelOpen(false);
      setCancelReason("");
      await loadBooking();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not update booking status."));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking || !messageInput.trim()) return;
    setSendingMsg(true);
    try {
      const res = await api.post(`/api/bookings/${booking.booking_id}/messages`, {
        body: messageInput.trim(),
      });
      setBooking((prev) =>
        prev ? { ...prev, messages: [...prev.messages, res.data] } : prev,
      );
      setMessageInput("");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to send message."));
    } finally {
      setSendingMsg(false);
    }
  };

  if (loading) {
    return (
      <main className="container-wide py-10 space-y-6">
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-48 w-full rounded-3xl" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </main>
    );
  }

  if (error || !booking) {
    return (
      <main className="container-wide py-16">
        <div className="max-w-3xl mx-auto">
          <ErrorState message={error || "Booking not found."} onRetry={loadBooking} />
        </div>
      </main>
    );
  }

  const isProvider = user?.id === booking.provider_id;
  const isClient = user?.id === booking.client_id;
  const currentStepIdx = TIMELINE_STEPS.findIndex(
    (s) => s.status === booking.status,
  );
  const counterpartPhone = isProvider
    ? booking.client_phone
    : booking.provider_phone;
  const waUrl = buildWhatsAppUrl(
    counterpartPhone,
    `Hi, regarding MR TASKY booking ${booking.booking_code} (${booking.service_name}).`,
  );

  return (
    <main className="container-wide py-8 sm:py-10 space-y-6">
      <PageMeta title={`Booking ${booking.booking_code}`} />

      <Link
        to={isProvider ? "/dashboard" : "/bookings"}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#435970] hover:text-[#0F2942] no-underline"
      >
        <ArrowLeft size={16} />{" "}
        {isProvider ? t("bookings.backToStudio") : t("bookings.backToBookings")}
      </Link>

      <section className="rounded-3xl glass-surface-strong p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono-code text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#EEF3F8] text-[#0F2942]">
                {booking.booking_code}
              </span>
              <BookingStatusBadge status={booking.status} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
              {booking.service_name}
            </h1>
            <p className="text-sm text-[#435970]">
              {isProvider
                ? t("bookings.requestedBy")
                : t("bookings.serviceProviderLabel")}
              :{" "}
              <strong className="text-[#0F2942]">
                {isProvider ? booking.client_name : booking.provider_name}
              </strong>
            </p>
          </div>

          <div className="sm:text-right">
            <span className="block text-xs font-medium text-[#62778C]">
              {t("bookings.quotedPrice")}
            </span>
            <span className="text-2xl font-extrabold text-[#0B5ED7] tabular-nums-strict">
              {formatRm(booking.quoted_price, language)}
            </span>
          </div>
        </div>

        {/* Status Timeline */}
        {currentStepIdx >= 0 && (
          <ol className="grid grid-cols-2 sm:grid-cols-4 gap-3 list-none p-0 m-0 pt-2">
            {TIMELINE_STEPS.map((step, idx) => {
              const reached = idx <= currentStepIdx;
              return (
                <li
                  key={step.status}
                  className={`rounded-xl border px-3.5 py-3 flex items-center gap-2.5 text-xs font-semibold ${
                    reached
                      ? "bg-[#E6F7F5] border-[#0F766E]/30 text-[#0F766E]"
                      : "bg-[#F7F9FC] border-[#D8E2EC] text-[#62778C]"
                  }`}
                >
                  <CheckCircle2 size={15} className="shrink-0" />
                  <span>{t(step.labelKey)}</span>
                </li>
              );
            })}
          </ol>
        )}

        {booking.cancellation_reason && (
          <div className="rounded-xl border border-[#DC2626]/25 bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]">
            <strong>{t("bookings.reasonLabel")}</strong>{" "}
            {booking.cancellation_reason}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#EEF3F8] text-sm">
          <div className="flex items-start gap-2.5">
            <Calendar size={17} className="text-[#0D6EFD] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-[#62778C]">{t("bookings.dateLabel")}</p>
              <p className="font-semibold text-[#0F2942]">
                {formatDateMy(booking.scheduled_date, language)}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Clock size={17} className="text-[#0D6EFD] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-[#62778C]">{t("bookings.slotLabel")}</p>
              <p className="font-semibold text-[#0F2942] tabular-nums-strict">
                {booking.scheduled_slot}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <MapPin size={17} className="text-[#0D6EFD] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-[#62778C]">
                {t("bookings.addressLabel")}
              </p>
              <p className="font-semibold text-[#0F2942]">
                {booking.service_address}
              </p>
            </div>
          </div>
        </div>

        {booking.notes && (
          <div className="rounded-xl bg-[#F7F9FC] border border-[#EEF3F8] p-4 text-sm text-[#435970]">
            <span className="font-semibold text-[#0F2942]">
              {t("bookings.jobNotesLabel")}{" "}
            </span>
            {booking.notes}
          </div>
        )}

        {/* Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EEF3F8]">
          <div className="flex flex-wrap gap-2">
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="min-h-11 px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold inline-flex items-center gap-2 no-underline"
              >
                <MessageCircle size={16} /> {t("explorer.whatsapp")}
              </a>
            )}
            {counterpartPhone && (
              <a
                href={`tel:${counterpartPhone}`}
                className="min-h-11 px-4 rounded-xl border border-[#D8E2EC] bg-white hover:border-[#0D6EFD] text-[#0F2942] text-sm font-semibold inline-flex items-center gap-2 no-underline"
              >
                <Phone size={16} /> {t("explorer.call")}
              </a>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {isProvider && booking.status === "pending" && (
              <>
                <Button
                  variant="outline"
                  loading={updatingStatus}
                  onClick={() => handleStatusChange("declined")}
                  className="text-[#DC2626] border-[#DC2626]/30 hover:bg-[#FEF2F2]"
                >
                  {t("bookings.decline")}
                </Button>
                <Button
                  variant="primary"
                  loading={updatingStatus}
                  onClick={() => handleStatusChange("accepted")}
                >
                  {t("bookings.acceptAndLock")}
                </Button>
              </>
            )}

            {isProvider && booking.status === "accepted" && (
              <Button
                variant="primary"
                loading={updatingStatus}
                onClick={() => handleStatusChange("in_progress")}
              >
                {t("bookings.startJob")}
              </Button>
            )}

            {isProvider && booking.status === "in_progress" && (
              <Button
                variant="navy"
                loading={updatingStatus}
                onClick={() => handleStatusChange("completed")}
              >
                {t("bookings.markCompleted")}
              </Button>
            )}

            {isClient &&
              (booking.status === "pending" || booking.status === "accepted") && (
                <Button
                  variant="outline"
                  onClick={() => setCancelOpen(true)}
                  className="text-[#DC2626] border-[#DC2626]/30 hover:bg-[#FEF2F2]"
                >
                  {t("bookings.cancelBooking")}
                </Button>
              )}

            {booking.status === "completed" && (
              <Button variant="outline" onClick={() => setReceiptOpen(true)}>
                <FileText size={16} /> {t("receipt.openBtn")}
              </Button>
            )}

            {isClient && booking.status === "completed" && !booking.review && (
              <Button variant="primary" onClick={() => setReviewOpen(true)}>
                <Star size={16} /> {t("bookings.leaveVerifiedReview")}
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Live Grab-Style Dispatch & ETA Map when Accepted / In Progress */}
      {(booking.status === "accepted" || booking.status === "in_progress") && (
        <LiveDispatchTracker
          booking={booking}
          realtimeConnected={realtimeConnected}
        />
      )}

      {/* Verified Review Display if already submitted */}
      {booking.review && (
        <section className="rounded-2xl glass-surface p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0F2942]">
              {t("bookings.verifiedReviewHeading")}
            </h2>
            <StarRating rating={booking.review.rating} showValue={false} />
          </div>
          <p className="text-sm text-[#435970] leading-relaxed">
            {booking.review.comment}
          </p>
          {booking.review.provider_reply && (
            <div className="rounded-xl bg-white/75 border border-[#D8E2EC]/70 p-3.5 text-xs text-[#435970]">
              <strong className="text-[#0F2942]">
                {t("bookings.providerReplyPrefix")}{" "}
              </strong>
              {booking.review.provider_reply}
            </div>
          )}
        </section>
      )}

      {/* Booking Message Thread */}
      <section className="rounded-3xl glass-surface overflow-hidden">
        <div className="px-6 py-4 border-b border-[#D8E2EC]/70 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0F2942]">
            {t("bookings.messagesHeading", { count: booking.messages.length })}
          </h2>
          <span className="text-xs text-[#62778C]">
            {t("bookings.messagesHint")}
          </span>
        </div>

        <div className="p-6 space-y-3.5 max-h-96 overflow-y-auto bg-white/35">
          {booking.messages.length === 0 ? (
            <p className="text-center text-sm text-[#62778C] py-8">
              {t("bookings.noMessages")}
            </p>
          ) : (
            booking.messages.map((msg) => {
              const mine = msg.sender_id === user?.id;
              return (
                <div
                  key={msg.message_id}
                  className={`flex gap-2.5 ${mine ? "justify-end" : "justify-start"}`}
                >
                  {!mine && <Avatar name={msg.sender_name} size="sm" />}
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
                      mine
                        ? "bg-[#0F2942] text-white"
                        : "bg-white border border-[#D8E2EC] text-[#0F2942]"
                    }`}
                  >
                    <p className="text-[11px] font-semibold opacity-75 mb-1">
                      {msg.sender_name} ·{" "}
                      {formatRelativeTime(msg.created_at, language)}
                    </p>
                    <p className="leading-relaxed whitespace-pre-wrap">
                      {msg.body}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <form
          onSubmit={handleSendMessage}
          className="p-4 border-t border-[#D8E2EC]/70 bg-white/75 flex gap-2.5"
        >
          <label htmlFor="booking-message-input" className="sr-only">
            {t("bookings.messageInputLabel")}
          </label>
          <input
            id="booking-message-input"
            type="text"
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            placeholder={t("bookings.messagePlaceholder")}
            className="flex-1 min-h-11 px-4 rounded-xl border border-[#D8E2EC] bg-[#F7F9FC] focus:bg-white focus:border-[#0D6EFD] text-sm font-medium text-[#0F2942]"
          />
          <Button
            type="submit"
            loading={sendingMsg}
            disabled={!messageInput.trim()}
            disabledReason={t("bookings.enterMessageReason")}
          >
            <Send size={16} /> {t("bookings.send")}
          </Button>
        </form>
      </section>

      <Modal
        isOpen={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title={t("bookings.cancelModalTitle")}
        subtitle={t("bookings.cancelModalSubtitle")}
        size="sm"
      >
        <div className="space-y-4">
          <Textarea
            label={t("bookings.cancelReasonLabel")}
            placeholder={t("bookings.cancelReasonPlaceholder")}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
          <div className="flex justify-end gap-2.5">
            <Button variant="outline" onClick={() => setCancelOpen(false)}>
              {t("bookings.keepBooking")}
            </Button>
            <Button
              variant="danger"
              loading={updatingStatus}
              onClick={() => handleStatusChange("cancelled", cancelReason)}
            >
              {t("bookings.confirmCancellation")}
            </Button>
          </div>
        </div>
      </Modal>

      <ReviewModal
        isOpen={reviewOpen}
        onClose={() => setReviewOpen(false)}
        bookingId={booking.booking_id}
        providerName={booking.provider_name}
        serviceName={booking.service_name}
        onSubmitted={loadBooking}
      />

      <BookingReceiptModal
        isOpen={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        booking={booking}
      />
    </main>
  );
};
