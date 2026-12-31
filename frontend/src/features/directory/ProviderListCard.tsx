import React from "react";
import { Link } from "react-router-dom";
import {
  Bookmark,
  CheckCircle2,
  Clock,
  GitCompareArrows,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import type { ProviderSummary } from "../../types/models";
import { useLanguage } from "../../context/LanguageContext";
import { buildWhatsAppUrl, formatRm } from "../../lib/format";
import { Avatar } from "../../components/ui/Avatar";
import { Badge } from "../../components/ui/Badge";
import { StarRating } from "../../components/ui/StarRating";

interface ProviderListCardProps {
  provider: ProviderSummary;
  isSelected: boolean;
  onSelect: () => void;
  onToggleFavorite?: (provider: ProviderSummary) => void;
  isCompared?: boolean;
  onToggleCompare?: (provider: ProviderSummary) => void;
}

export const ProviderListCard: React.FC<ProviderListCardProps> = ({
  provider,
  isSelected,
  onSelect,
  onToggleFavorite,
  isCompared = false,
  onToggleCompare,
}) => {
  const { language, t } = useLanguage();
  const waUrl = buildWhatsAppUrl(
    provider.phone_number,
    `Hi ${provider.name}, I found your verified profile on MR TASKY and would like to enquire about your services.`,
  );

  return (
    <article
      onClick={onSelect}
      className={`rounded-2xl glass-surface p-4 sm:p-5 transition-all cursor-pointer ${
        isSelected
          ? "border-[#0D6EFD] ring-2 ring-[#0D6EFD]/20 bg-white/90"
          : "hover:bg-white/88 hover:border-white"
      }`}
    >
      <div className="flex items-start gap-3.5">
        <Avatar src={provider.profile_image} name={provider.name} size="lg" />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Link
                  to={`/providers/${provider.profile_id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="text-base font-bold text-[#0F2942] hover:text-[#0B5ED7] truncate no-underline"
                >
                  {provider.name}
                </Link>
                <CheckCircle2
                  size={15}
                  className="text-[#0F766E] shrink-0"
                  aria-label="Verified provider"
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#435970] mt-1">
                <span className="inline-flex items-center gap-1">
                  <MapPin size={12} className="text-[#62778C]" />
                  {provider.location || t("common.klangValley")}
                </span>
                {provider.distance_km !== null && (
                  <span className="font-semibold text-[#0B5ED7] tabular-nums-strict">
                    {t("explorer.kmAway", { km: provider.distance_km })}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-[#62778C]">
                  <Clock size={12} />{" "}
                  {t("explorer.replyShort", {
                    mins: provider.response_time_mins,
                  })}
                </span>
              </div>
            </div>

            {onToggleFavorite && (
              <button
                type="button"
                aria-label={
                  provider.is_favorited
                    ? `Remove ${provider.name} from saved`
                    : `Save ${provider.name}`
                }
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(provider);
                }}
                className={`min-w-10 min-h-10 -mr-1.5 -mt-1.5 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                  provider.is_favorited
                    ? "text-[#0D6EFD] bg-[#EBF3FF]"
                    : "text-[#62778C] hover:bg-[#EEF3F8] hover:text-[#0F2942]"
                }`}
              >
                <Bookmark
                  size={17}
                  className={provider.is_favorited ? "fill-current" : ""}
                />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 mt-2">
            <StarRating
              rating={provider.avg_rating}
              reviewCount={provider.review_count}
              size={14}
            />
            {provider.completed_jobs_count > 0 && (
              <span className="text-xs font-medium text-[#62778C] tabular-nums-strict">
                {t("explorer.completedJobs", {
                  count: provider.completed_jobs_count,
                  unit:
                    provider.completed_jobs_count === 1
                      ? t("explorer.jobSingular")
                      : t("explorer.jobPlural"),
                })}
              </span>
            )}
            <Badge tone={provider.is_available ? "success" : "neutral"}>
              {provider.is_available
                ? t("explorer.acceptingBookings")
                : t("explorer.paused")}
            </Badge>
          </div>

          {provider.service_rates.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {provider.service_rates.slice(0, 3).map((rate, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-lg bg-white/75 border border-[#D8E2EC]/70 text-xs font-medium text-[#435970]"
                >
                  {rate.name}{" "}
                  <strong className="text-[#0F2942] tabular-nums-strict">
                    {formatRm(rate.price, language)}
                  </strong>
                </span>
              ))}
              {provider.service_rates.length > 3 && (
                <span className="px-2 py-1 text-xs font-medium text-[#62778C]">
                  {t("explorer.moreRates", {
                    count: provider.service_rates.length - 3,
                  })}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 pt-3.5 border-t border-[#D8E2EC]/65 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="block text-[11px] font-medium text-[#62778C]">
            {t("explorer.startsFrom")}
          </span>
          <span className="text-lg font-extrabold text-[#0F2942] tabular-nums-strict">
            {formatRm(provider.starting_price, language)}
          </span>
        </div>

        <div
          className="flex flex-wrap items-center gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          {onToggleCompare && (
            <button
              type="button"
              aria-pressed={isCompared}
              onClick={() => onToggleCompare(provider)}
              className={`min-h-10 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isCompared
                  ? "bg-[#EBF3FF] border-[#0D6EFD] text-[#0B5ED7]"
                  : "border-[#D8E2EC] bg-white hover:border-[#0D6EFD] text-[#435970] hover:text-[#0F2942]"
              }`}
            >
              <GitCompareArrows size={14} />
              {isCompared ? t("compare.addedBtn") : t("compare.addBtn")}
            </button>
          )}
          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`WhatsApp ${provider.name}`}
              className="min-h-10 px-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1.5 no-underline transition-colors"
            >
              <MessageCircle size={14} /> {t("explorer.whatsapp")}
            </a>
          )}
          {provider.phone_number && (
            <a
              href={`tel:${provider.phone_number}`}
              aria-label={`Call ${provider.name}`}
              className="min-h-10 px-3 rounded-xl border border-[#D8E2EC] bg-white hover:border-[#0D6EFD] text-[#0F2942] text-xs font-semibold inline-flex items-center gap-1.5 no-underline transition-colors"
            >
              <Phone size={14} /> {t("explorer.call")}
            </a>
          )}
          <Link
            to={`/providers/${provider.profile_id}`}
            className="min-h-10 px-4 rounded-xl bg-[#0D6EFD] hover:bg-[#0A58CA] text-white text-xs font-semibold inline-flex items-center no-underline transition-colors"
          >
            {t("explorer.viewAndBook")}
          </Link>
        </div>
      </div>
    </article>
  );
};
