import React from "react";
import type { BookingStatus } from "../../types/models";
import { useLanguage, type TranslationKey } from "../../context/LanguageContext";
import { Badge } from "../../components/ui/Badge";

const CONFIG: Record<
  BookingStatus,
  { key: TranslationKey; tone: "warning" | "blue" | "success" | "danger" | "neutral" }
> = {
  pending: { key: "bookings.statusPending", tone: "warning" },
  accepted: { key: "bookings.statusAccepted", tone: "blue" },
  in_progress: { key: "bookings.statusInProgress", tone: "blue" },
  completed: { key: "bookings.statusCompleted", tone: "success" },
  declined: { key: "bookings.statusDeclined", tone: "danger" },
  cancelled: { key: "bookings.statusCancelled", tone: "neutral" },
};

export const BookingStatusBadge: React.FC<{ status: BookingStatus }> = ({
  status,
}) => {
  const { t } = useLanguage();
  const cfg = CONFIG[status];
  if (!cfg) return <Badge tone="neutral">{status}</Badge>;
  return <Badge tone={cfg.tone}>{t(cfg.key)}</Badge>;
};
