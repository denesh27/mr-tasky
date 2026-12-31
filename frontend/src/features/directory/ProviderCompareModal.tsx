import React from "react";
import { Link } from "react-router-dom";
import { Award, CheckCircle2, Clock, MapPin, Trash2, Zap } from "lucide-react";
import type { ProviderSummary } from "../../types/models";
import { useLanguage } from "../../context/LanguageContext";
import { formatRm } from "../../lib/format";
import { Avatar } from "../../components/ui/Avatar";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { StarRating } from "../../components/ui/StarRating";

interface ProviderCompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  providers: ProviderSummary[];
  onRemove: (profileId: number) => void;
}

/** Returns the winning value only if exactly one provider holds it (no tie badges). */
const uniqueBest = <T,>(values: T[], pick: (vals: T[]) => T): T | null => {
  if (values.length < 2) return null;
  const best = pick(values);
  return values.filter((v) => v === best).length === 1 ? best : null;
};

const LABEL_COL_WIDTH = 132;
const PROVIDER_COL_MIN = 210;

export const ProviderCompareModal: React.FC<ProviderCompareModalProps> = ({
  isOpen,
  onClose,
  providers,
  onRemove,
}) => {
  const { language, t } = useLanguage();

  if (providers.length === 0) return null;

  const prices = providers
    .map((p) => p.starting_price)
    .filter((v): v is number => v !== null && Number.isFinite(v));
  const bestPrice = uniqueBest(prices, (v) => Math.min(...v));
  const bestRating = uniqueBest(
    providers.map((p) => p.avg_rating).filter((r) => r > 0),
    (v) => Math.max(...v),
  );
  const fastestReply = uniqueBest(
    providers.map((p) => p.response_time_mins),
    (v) => Math.min(...v),
  );

  const minTableWidth = LABEL_COL_WIDTH + providers.length * PROVIDER_COL_MIN;
  const providerColWidth = `calc((100% - ${LABEL_COL_WIDTH}px) / ${providers.length})`;

  const rowLabel = "py-4 pr-3 align-top text-xs font-semibold text-[#62778C] leading-snug";
  const cell = "py-4 px-3 align-top min-w-0";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("compare.modalTitle")}
      subtitle={t("compare.modalSubtitle")}
      size="xl"
    >
      <div className="-mx-6 px-6 overflow-x-auto overscroll-x-contain">
        <table
          className="w-full table-fixed border-collapse text-sm"
          style={{ minWidth: minTableWidth }}
        >
          <colgroup>
            <col style={{ width: LABEL_COL_WIDTH }} />
            {providers.map((p) => (
              <col key={p.profile_id} style={{ width: providerColWidth }} />
            ))}
          </colgroup>

          <thead>
            <tr>
              <th scope="col" className="pb-4 pr-3">
                <span className="sr-only">{t("compare.modalTitle")}</span>
              </th>
              {providers.map((p) => (
                <th
                  key={p.profile_id}
                  scope="col"
                  className="pb-4 px-3 align-top text-left font-normal"
                >
                  <div className="h-full rounded-2xl bg-[#F7F9FC] border border-[#D8E2EC] p-3.5 flex flex-col gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Avatar src={p.profile_image} name={p.name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p
                          className="text-sm font-bold text-[#0F2942] leading-snug line-clamp-2 break-words"
                          title={p.name}
                        >
                          {p.name}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${p.name}`}
                        onClick={() => onRemove(p.profile_id)}
                        className="-mr-1.5 -mt-1.5 min-w-9 min-h-9 rounded-lg flex items-center justify-center text-[#62778C] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer shrink-0"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <Link
                      to={`/providers/${p.profile_id}`}
                      onClick={onClose}
                      className="block no-underline mt-auto"
                    >
                      <Button size="sm" className="w-full">
                        {t("explorer.viewAndBook")}
                      </Button>
                    </Link>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#EEF3F8] border-t border-[#D8E2EC]/80">
            <tr>
              <th scope="row" className={`${rowLabel} text-left`}>
                {t("compare.rowStartingPrice")}
              </th>
              {providers.map((p) => (
                <td key={p.profile_id} className={cell}>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-lg font-extrabold text-[#0F2942] tabular-nums-strict">
                      {formatRm(p.starting_price, language)}
                    </span>
                    {bestPrice !== null && p.starting_price === bestPrice && (
                      <Badge tone="success">{t("compare.bestPriceTag")}</Badge>
                    )}
                  </div>
                </td>
              ))}
            </tr>

            <tr>
              <th scope="row" className={`${rowLabel} text-left`}>
                {t("compare.rowRating")}
              </th>
              {providers.map((p) => (
                <td key={p.profile_id} className={cell}>
                  <div className="flex flex-col items-start gap-1.5">
                    <StarRating
                      rating={p.avg_rating}
                      reviewCount={p.review_count}
                      size={13}
                    />
                    {bestRating !== null && p.avg_rating === bestRating && (
                      <Badge tone="blue">
                        <Award size={11} /> {t("compare.topRatedTag")}
                      </Badge>
                    )}
                  </div>
                </td>
              ))}
            </tr>

            <tr>
              <th scope="row" className={`${rowLabel} text-left`}>
                {t("compare.rowLocation")}
              </th>
              {providers.map((p) => (
                <td key={p.profile_id} className={`${cell} text-xs`}>
                  <span
                    className="flex items-start gap-1 font-medium text-[#0F2942] leading-snug"
                    title={p.location || undefined}
                  >
                    <MapPin size={12} className="text-[#0D6EFD] shrink-0 mt-0.5" />
                    <span className="line-clamp-2 break-words min-w-0">
                      {p.location || t("common.klangValley")}
                    </span>
                  </span>
                  {p.distance_km !== null && (
                    <span className="block text-[#0B5ED7] font-semibold mt-1 pl-4 tabular-nums-strict">
                      {t("explorer.kmAway", { km: p.distance_km })}
                    </span>
                  )}
                </td>
              ))}
            </tr>

            <tr>
              <th scope="row" className={`${rowLabel} text-left`}>
                {t("compare.rowReplyTime")}
              </th>
              {providers.map((p) => (
                <td key={p.profile_id} className={`${cell} text-xs`}>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#0F2942] tabular-nums-strict">
                      <Clock size={13} className="text-[#0F766E]" />
                      {t("explorer.replyShort", { mins: p.response_time_mins })}
                    </span>
                    {fastestReply !== null &&
                      p.response_time_mins === fastestReply && (
                        <Badge tone="success">
                          <Zap size={11} /> {t("compare.fastestReplyTag")}
                        </Badge>
                      )}
                  </div>
                </td>
              ))}
            </tr>

            <tr>
              <th scope="row" className={`${rowLabel} text-left`}>
                {t("compare.rowExperience")}
              </th>
              {providers.map((p) => (
                <td
                  key={p.profile_id}
                  className={`${cell} text-xs font-semibold text-[#0F2942] tabular-nums-strict`}
                >
                  {t("providerDetail.yearsExp", { years: p.years_experience })}
                </td>
              ))}
            </tr>

            <tr>
              <th scope="row" className={`${rowLabel} text-left`}>
                {t("compare.rowCompletedJobs")}
              </th>
              {providers.map((p) => (
                <td
                  key={p.profile_id}
                  className={`${cell} text-xs font-semibold text-[#0F2942] tabular-nums-strict`}
                >
                  {p.completed_jobs_count}
                </td>
              ))}
            </tr>

            <tr>
              <th scope="row" className={`${rowLabel} text-left`}>
                {t("compare.rowAvailability")}
              </th>
              {providers.map((p) => (
                <td key={p.profile_id} className={cell}>
                  <Badge tone={p.is_available ? "success" : "neutral"}>
                    <CheckCircle2 size={12} />
                    {p.is_available
                      ? t("explorer.acceptingBookings")
                      : t("explorer.paused")}
                  </Badge>
                </td>
              ))}
            </tr>

            <tr>
              <th scope="row" className={`${rowLabel} text-left`}>
                {t("compare.rowTopRates")}
              </th>
              {providers.map((p) => (
                <td key={p.profile_id} className={cell}>
                  {p.service_rates.length === 0 ? (
                    <span className="text-xs text-[#62778C]">
                      {t("providerDetail.customQuoteCopy")}
                    </span>
                  ) : (
                    <ul className="space-y-2 text-xs list-none p-0 m-0">
                      {p.service_rates.slice(0, 3).map((r, i) => (
                        <li
                          key={i}
                          className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3"
                        >
                          <span
                            className="text-[#435970] leading-snug line-clamp-2 break-words"
                            title={r.name}
                          >
                            {r.name}
                          </span>
                          <strong className="text-[#0F2942] tabular-nums-strict whitespace-nowrap">
                            {formatRm(r.price, language)}
                          </strong>
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </Modal>
  );
};
