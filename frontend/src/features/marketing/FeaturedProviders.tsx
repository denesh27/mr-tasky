import React from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, MapPin, ArrowRight } from "lucide-react";
import type { ProviderSummary } from "../../types/models";
import { useLanguage } from "../../context/LanguageContext";
import { formatRm } from "../../lib/format";
import { Avatar } from "../../components/ui/Avatar";
import { Badge } from "../../components/ui/Badge";
import { StarRating } from "../../components/ui/StarRating";

export const FeaturedProviders: React.FC<{ providers: ProviderSummary[] }> = ({
  providers,
}) => {
  const { language, t, localizeCategory } = useLanguage();

  if (providers.length === 0) return null;

  return (
    <section className="border-y border-white/70 bg-white/35 backdrop-blur-sm">
      <div className="container-wide py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
              {t("featured.title")}
            </h2>
            <p className="text-[15px] text-[#435970] mt-1.5">
              {t("featured.subtitle")}
            </p>
          </div>
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B5ED7] hover:underline no-underline"
          >
            {t("featured.openExplorer")} <ArrowRight size={15} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {providers.map((provider) => (
            <Link
              key={provider.profile_id}
              to={`/providers/${provider.profile_id}`}
              className="group rounded-2xl glass-surface hover:bg-white/90 p-5 sm:p-6 flex flex-col justify-between gap-4 hover:border-[#0D6EFD]/50 hover:shadow-[var(--shadow-lg)] hover:-translate-y-0.5 transition-all no-underline"
            >
              <div className="space-y-3.5">
                <div className="flex items-start gap-3.5">
                  <Avatar
                    src={provider.profile_image}
                    name={provider.name}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-base font-bold text-[#0F2942] group-hover:text-[#0B5ED7] truncate">
                        {provider.name}
                      </h3>
                      <CheckCircle2
                        size={15}
                        className="text-[#0F766E] shrink-0"
                        aria-label={t("provider.verifiedProvider")}
                      />
                    </div>
                    <p className="flex items-center gap-1 text-xs font-medium text-[#435970] mt-0.5 truncate">
                      <MapPin size={12} className="shrink-0 text-[#62778C]" />
                      {provider.location || t("common.klangValley")}
                    </p>
                    <div className="mt-1.5">
                      <StarRating
                        rating={provider.avg_rating}
                        reviewCount={provider.review_count}
                        size={14}
                      />
                    </div>
                  </div>
                </div>

                {provider.bio && (
                  <p className="text-sm text-[#435970] line-clamp-2 leading-relaxed">
                    {provider.bio}
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {provider.categories.slice(0, 2).map((cat) => (
                    <Badge key={cat.categoryid} tone="neutral">
                      {localizeCategory(cat).name}
                    </Badge>
                  ))}
                  {provider.is_available && (
                    <Badge tone="success">{t("featured.available")}</Badge>
                  )}
                </div>
              </div>

              <div className="pt-3.5 border-t border-[#D8E2EC]/70 flex items-center justify-between">
                <div>
                  <span className="block text-[11px] font-medium text-[#62778C]">
                    {t("featured.startingFrom")}
                  </span>
                  <span className="text-base font-extrabold text-[#0F2942] tabular-nums-strict">
                    {formatRm(provider.starting_price, language)}
                  </span>
                </div>
                <span className="text-sm font-semibold text-[#0B5ED7] group-hover:underline">
                  {t("featured.viewRates")}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};
