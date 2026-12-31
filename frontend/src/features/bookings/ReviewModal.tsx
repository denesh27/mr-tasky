import React, { useState } from "react";
import { Star } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { Textarea } from "../../components/ui/Textarea";

interface ReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookingId: number;
  providerName: string;
  serviceName: string;
  onSubmitted: () => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  isOpen,
  onClose,
  bookingId,
  providerName,
  serviceName,
  onSubmitted,
}) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (comment.trim().length < 10) {
      setError("Share at least 10 characters describing the quality of work.");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/api/reviews", {
        booking_id: bookingId,
        rating,
        comment: comment.trim(),
      });
      toast.success("Thank you! Your verified review is now live.");
      setComment("");
      onSubmitted();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to publish review."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("bookings.reviewModalTitle")}
      subtitle={`${providerName} · ${serviceName}`}
      size="sm"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <span className="block text-[13px] font-semibold text-[#0F2942] mb-2">
            {t("bookings.yourRating")}
          </span>
          <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Star rating">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={rating === star}
                aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
                onClick={() => setRating(star)}
                className="min-w-11 min-h-11 rounded-xl border border-[#D8E2EC] hover:border-[#F59E0B] bg-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <Star
                  size={22}
                  className={
                    star <= rating
                      ? "fill-[#F59E0B] text-[#F59E0B]"
                      : "text-[#CBD5E1]"
                  }
                />
              </button>
            ))}
          </div>
        </div>

        <Textarea
          label={t("bookings.howDidJobGo")}
          placeholder={t("bookings.reviewPlaceholder")}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          error={error}
          required
        />

        <div className="flex justify-end gap-2.5">
          <Button variant="outline" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" loading={submitting}>
            {t("bookings.publishReview")}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
