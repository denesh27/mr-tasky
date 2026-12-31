import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  MapPin,
  Search,
  ShieldCheck,
} from "lucide-react";
import type { Category, PlatformStats, ProviderSummary } from "../../types/models";
import { useLanguage } from "../../context/LanguageContext";
import { formatRm } from "../../lib/format";
import { Avatar } from "../../components/ui/Avatar";
import { Button } from "../../components/ui/Button";
import { StarRating } from "../../components/ui/StarRating";

interface HeroSectionProps {
  categories: Category[];
  topProvider: ProviderSummary | null;
  stats: PlatformStats | null;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  categories,
  topProvider,
  stats,
}) => {
  const navigate = useNavigate();
  const { language, t, localizeCategory } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCat, setSelectedCat] = useState("");

  const quickCategories = categories.slice(0, 6);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (selectedCat && trimmed) {
      navigate(`/services/${selectedCat}?q=${encodeURIComponent(trimmed)}`);
    } else if (selectedCat) {
      navigate(`/services/${selectedCat}`);
    } else if (trimmed) {
      navigate(`/services?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/services");
    }
  };

  return (
    <section
      id="hero-top"
      className="relative min-h-[min(88svh,860px)] flex items-center overflow-hidden bg-[#0F2942]"
    >
      {/* Full-Bleed Architectural Background Photograph */}
      <picture className="absolute inset-0 w-full h-full pointer-events-none select-none">
        <source srcSet="/images/hero-klang-valley.webp" type="image/webp" />
        <img
          src="/images/hero-klang-valley.jpg"
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          decoding="async"
          className="w-full h-full object-cover object-center scale-[1.01]"
        />
      </picture>

      {/* Multi-stop Eased Architectural Scrim for Crisp WCAG Contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(102deg, rgba(8, 22, 38, 0.88) 0%, rgba(12, 32, 54, 0.72) 44%, rgba(15, 41, 66, 0.48) 76%, rgba(15, 41, 66, 0.34) 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-28 pointer-events-none"
        style={{
          background: "var(--hero-bottom-fade)",
        }}
      />

      {/* Wide Spread Foreground Content */}
      <div className="relative z-10 container-wide pt-28 pb-20 sm:pt-32 sm:pb-24 lg:pt-36 lg:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-14 items-center">
          {/* Left 7 Cols — Headline + Floating Frosted-Glass Search Dock */}
          <div className="lg:col-span-7 xl:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-chip-dark text-xs font-semibold text-white">
              <ShieldCheck size={15} className="text-[#5EEAD4]" />
              {t("hero.badge")}
            </div>

            <h1 className="text-[clamp(2.35rem,4.4vw,3.9rem)] font-extrabold text-white leading-[1.08] tracking-[-0.03em] max-w-[20ch] drop-shadow-xs">
              {t("hero.headline")}
            </h1>

            <p className="text-base sm:text-lg text-[#E2ECF7] leading-relaxed max-w-[58ch]">
              {t("hero.subtitle")}
            </p>

            {/* Floating Frosted-Glass Search Dock */}
            <form
              onSubmit={handleSearchSubmit}
              className="glass-surface-strong rounded-2xl p-2 flex flex-col md:flex-row items-stretch gap-2 max-w-3xl"
            >
              <div className="relative flex-1 min-w-0">
                <Search
                  size={18}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#435970]"
                />
                <label htmlFor="hero-search" className="sr-only">
                  {t("hero.searchLabel")}
                </label>
                <input
                  id="hero-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("hero.searchPlaceholder")}
                  className="w-full min-h-12 pl-11 pr-4 rounded-xl bg-white/80 focus:bg-white border border-transparent focus:border-[#0D6EFD] text-[15px] font-medium text-[#0F2942] placeholder:text-[#62778C] transition-colors"
                />
              </div>

              <div className="relative md:w-52 shrink-0">
                <label htmlFor="hero-category" className="sr-only">
                  {t("hero.categoryLabel")}
                </label>
                <select
                  id="hero-category"
                  value={selectedCat}
                  onChange={(e) => setSelectedCat(e.target.value)}
                  className="mrtasky-select w-full min-h-12 py-3 pl-4 pr-10 leading-6 rounded-xl bg-[#EEF3F8]/80 hover:bg-[#EEF3F8] border border-transparent focus:border-[#0D6EFD] text-sm font-semibold text-[#0F2942] cursor-pointer transition-colors"
                >
                  <option value="">{t("hero.allTrades")}</option>
                  {categories.map((cat) => (
                    <option key={cat.categoryid} value={cat.categoryid}>
                      {localizeCategory(cat).name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#435970]"
                />
              </div>

              <Button type="submit" size="lg" className="shrink-0 md:px-7">
                {t("hero.findPros")}
              </Button>
            </form>

            {quickCategories.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-semibold text-[#CBD5E1] mr-1">
                  {t("hero.popular")}
                </span>
                {quickCategories.map((cat) => (
                  <button
                    key={cat.categoryid}
                    type="button"
                    onClick={() => navigate(`/services/${cat.categoryid}`)}
                    className="min-h-11 sm:min-h-9 px-3.5 rounded-full glass-chip-dark hover:bg-white/25 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    {localizeCategory(cat).name}
                  </button>
                ))}
              </div>
            )}

            {/* Frosted Live Platform Stats Strip */}
            <dl className="inline-grid grid-cols-3 gap-5 sm:gap-8 px-5 py-4 rounded-2xl glass-dark max-w-xl">
              <div>
                <dt className="text-xs font-medium text-[#CBD5E1]">
                  {t("hero.statCategories")}
                </dt>
                <dd className="text-2xl font-extrabold text-white tabular-nums-strict mt-0.5">
                  {stats ? stats.totalCategories : "20"}
                </dd>
              </div>
              <div className="border-l border-white/15 pl-5 sm:pl-8">
                <dt className="text-xs font-medium text-[#CBD5E1]">
                  {t("hero.statVerifiedPros")}
                </dt>
                <dd className="text-2xl font-extrabold text-white tabular-nums-strict mt-0.5">
                  {stats ? stats.verifiedProviders : "14"}
                </dd>
              </div>
              <div className="border-l border-white/15 pl-5 sm:pl-8">
                <dt className="text-xs font-medium text-[#CBD5E1]">
                  {t("hero.statAvgRating")}
                </dt>
                <dd className="text-2xl font-extrabold text-white tabular-nums-strict mt-0.5">
                  {stats ? stats.averageRating.toFixed(1) : "4.9"}
                  <span className="text-xs font-semibold text-[#CBD5E1] ml-1">
                    / 5
                  </span>
                </dd>
              </div>
            </dl>
          </div>

          {/* Right 5 Cols — Floating Smoked-Glass Featured Specialist Card */}
          <div className="lg:col-span-5 xl:col-span-5 lg:pl-6">
            <div className="rounded-3xl glass-dark p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[#E2ECF7]">
                  {t("hero.featuredSpecialist")}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0F766E]/35 border border-[#5EEAD4]/40 text-xs font-semibold text-[#99F6E4]">
                  <CheckCircle2 size={13} /> {t("hero.idVerified")}
                </span>
              </div>

              {topProvider ? (
                <div className="rounded-2xl glass-surface-strong p-5 space-y-4">
                  <div className="flex items-start gap-3.5">
                    <Avatar
                      src={topProvider.profile_image}
                      name={topProvider.name}
                      size="lg"
                    />
                    <div className="min-w-0 flex-1">
                      <h2 className="text-lg font-bold text-[#0F2942] leading-snug truncate">
                        {topProvider.name}
                      </h2>
                      <p className="flex items-center gap-1 text-xs font-medium text-[#435970] mt-1">
                        <MapPin size={13} className="text-[#0D6EFD] shrink-0" />
                        <span className="truncate">
                          {topProvider.location || t("common.klangValley")}
                        </span>
                      </p>
                      <div className="mt-2">
                        <StarRating
                          rating={topProvider.avg_rating}
                          reviewCount={topProvider.review_count}
                        />
                      </div>
                    </div>
                  </div>

                  {topProvider.service_rates.length > 0 && (
                    <div className="rounded-xl bg-[#F3F7FC]/85 border border-[#D8E2EC]/70 divide-y divide-[#D8E2EC]/60">
                      {topProvider.service_rates.slice(0, 3).map((rate, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between px-3.5 py-2.5 text-sm"
                        >
                          <span className="font-medium text-[#0F2942] truncate pr-3">
                            {rate.name}
                          </span>
                          <span className="font-bold text-[#0B5ED7] tabular-nums-strict shrink-0">
                            {formatRm(rate.price, language)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#435970]">
                      <Clock size={14} className="text-[#0F766E]" />
                      {t("hero.repliesIn", {
                        mins: topProvider.response_time_mins,
                      })}
                    </span>
                    <Button
                      size="sm"
                      onClick={() =>
                        navigate(`/providers/${topProvider.profile_id}`)
                      }
                    >
                      {t("hero.viewAndBook")}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl glass-surface-strong p-6 text-sm text-[#435970]">
                  {t("hero.fallbackProviderCopy")}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl glass-chip-dark p-3.5 text-white">
                  <p className="font-bold">{t("hero.guardTitle")}</p>
                  <p className="text-[#CBD5E1] mt-0.5">{t("hero.guardBody")}</p>
                </div>
                <div className="rounded-xl glass-chip-dark p-3.5 text-white">
                  <p className="font-bold">{t("hero.reviewsTitle")}</p>
                  <p className="text-[#CBD5E1] mt-0.5">
                    {t("hero.reviewsBody")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
