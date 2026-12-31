import type { Language } from "../i18n/types";
import { LANGUAGE_MAP } from "../i18n/types";

const QUOTE_FALLBACK: Record<Language, string> = {
  en: "Quote on request",
  ms: "Sebut harga atas permintaan",
  zh: "按需报价",
};

export const formatRm = (
  value: number | string | null | undefined,
  lang: Language = "en",
): string => {
  if (value === null || value === undefined || value === "") {
    return QUOTE_FALLBACK[lang];
  }
  const num = Number(value);
  if (!Number.isFinite(num)) return QUOTE_FALLBACK[lang];
  const formatted = Number.isInteger(num)
    ? num.toLocaleString("en-MY")
    : num.toLocaleString("en-MY", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
  return `RM ${formatted}`;
};

export const formatDateMy = (
  dateStr?: string | null,
  lang: Language = "en",
): string => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  const locale = LANGUAGE_MAP[lang]?.locale || "en-MY";
  return d.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export const formatRelativeTime = (
  dateStr?: string | null,
  lang: Language = "en",
): string => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) {
    return lang === "ms"
      ? "Baru sebentar tadi"
      : lang === "zh"
        ? "刚刚"
        : "Just now";
  }
  if (mins < 60) {
    return lang === "ms"
      ? `${mins} minit lalu`
      : lang === "zh"
        ? `${mins}分钟前`
        : `${mins}m ago`;
  }
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) {
    return lang === "ms"
      ? `${hrs} jam lalu`
      : lang === "zh"
        ? `${hrs}小时前`
        : `${hrs}h ago`;
  }
  const days = Math.floor(hrs / 24);
  if (days < 7) {
    return lang === "ms"
      ? `${days} hari lalu`
      : lang === "zh"
        ? `${days}天前`
        : `${days}d ago`;
  }
  return formatDateMy(dateStr, lang);
};

export const buildWhatsAppUrl = (
  phone?: string | null,
  prefillText?: string,
): string | null => {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("0")) digits = `60${digits.slice(1)}`;
  const query = prefillText ? `?text=${encodeURIComponent(prefillText)}` : "";
  return `https://wa.me/${digits}${query}`;
};

export const getInitials = (name?: string | null): string => {
  if (!name) return "MT";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "MT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

export const getTodayIso = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};
