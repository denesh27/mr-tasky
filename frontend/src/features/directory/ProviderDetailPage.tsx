import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  CalendarPlus,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { api, getApiErrorMessage, resolveMediaUrl } from "../../lib/api";
import {
  buildWhatsAppUrl,
  formatDateMy,
  formatRm,
} from "../../lib/format";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import type { ProviderDetail, ServiceRate } from "../../types/models";
import { PageMeta } from "../../components/layout/PageMeta";
import { Avatar } from "../../components/ui/Avatar";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { Modal } from "../../components/ui/Modal";
import { SafeImage } from "../../components/ui/SafeImage";
import { Skeleton } from "../../components/ui/Skeleton";
import { StarRating } from "../../components/ui/StarRating";
import { BookServiceModal } from "./BookServiceModal";

export const ProviderDetailPage: React.FC = () => {
  const { profileId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language, t, localizeCategory } = useLanguage();
  const { toast } = useToast();

  const [provider, setProvider] = useState<ProviderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [chosenRate, setChosenRate] = useState<ServiceRate | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const loadProvider = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<ProviderDetail>(`/api/providers/${profileId}`);
      setProvider(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load this provider profile."));
    } finally {
      setLoading(false);
    }
  }, [profileId]);

  useEffect(() => {
    loadProvider();
  }, [loadProvider]);

  const handleOpenBooking = (rate?: ServiceRate) => {
    if (!user) {
      toast.info("Sign in to book an appointment with this provider.");
      navigate("/login", { state: { from: `/providers/${profileId}` } });
      return;
    }
    if (provider && user.id === provider.user_id) {
      toast.info("You are viewing your own provider profile.");
      return;
    }
    setChosenRate(rate || null);
    setBookingOpen(true);
  };

  const handleToggleFavorite = async () => {
    if (!provider) return;
    if (!user) {
      toast.info("Sign in to save favorite providers.");
      navigate("/login", { state: { from: `/providers/${profileId}` } });
      return;
    }
    const next = !provider.is_favorited;
    setProvider({ ...provider, is_favorited: next });
    try {
      if (next) {
        await api.post(`/api/favorites/${provider.profile_id}`);
        toast.success(`Saved ${provider.name}`);
      } else {
        await api.delete(`/api/favorites/${provider.profile_id}`);
        toast.info("Removed from saved providers");
      }
    } catch (err) {
      setProvider({ ...provider, is_favorited: !next });
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) {
    return (
      <main className="container-wide py-10 space-y-6">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-44 w-full rounded-3xl" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-72 lg:col-span-2 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </main>
    );
  }

  if (error || !provider) {
    return (
      <main className="container-wide py-16">
        <div className="max-w-3xl mx-auto">
          <ErrorState
            message={error || "Provider not found."}
            onRetry={loadProvider}
          />
        </div>
      </main>
    );
  }

  const waUrl = buildWhatsAppUrl(
    provider.phone_number,
    `Hi ${provider.name}, I saw your verified profile on MR TASKY and would like to ask about booking a service.`,
  );
  const isSelf = user?.id === provider.user_id;

  return (
    <main className="container-wide py-8 sm:py-10 space-y-8">
      <PageMeta
        title={provider.name}
        description={provider.bio || `Book ${provider.name} on MR TASKY.`}
      />

      <Link
        to="/services"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#435970] hover:text-[#0F2942] no-underline"
      >
        <ArrowLeft size={16} /> {t("providerDetail.backToExplorer")}
      </Link>

      {/* Provider Identity Header Card */}
      <section className="rounded-3xl glass-surface-strong p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            <Avatar
              src={provider.profile_image}
              name={provider.name}
              size="xl"
            />
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
                  {provider.name}
                </h1>
                <Badge tone="success">
                  <ShieldCheck size={14} /> {t("providerDetail.myKadVerified")}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-[#435970]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={15} className="text-[#0D6EFD]" />
                  {provider.location || t("common.klangValley")} (
                  {t("providerDetail.withinRadius", {
                    km: provider.service_radius_km,
                  })}
                  )
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Briefcase size={15} className="text-[#62778C]" />
                  {t("providerDetail.yearsExp", {
                    years: provider.years_experience,
                  })}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={15} className="text-[#0F766E]" />
                  {t("providerDetail.repliesIn", {
                    mins: provider.response_time_mins,
                  })}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <StarRating
                  rating={provider.avg_rating}
                  reviewCount={provider.review_count}
                  size={16}
                />
                <span className="text-sm font-semibold text-[#435970] tabular-nums-strict">
                  {t("providerDetail.completedJobsCount", {
                    count: provider.completed_jobs_count,
                  })}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {provider.categories.map((cat) => (
                  <Link
                    key={cat.categoryid}
                    to={`/services/${cat.categoryid}`}
                    className="no-underline"
                  >
                    <Badge tone="blue">{localizeCategory(cat).name}</Badge>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0 lg:min-w-56">
            <Button
              size="lg"
              disabled={!provider.is_available || isSelf}
              disabledReason={
                isSelf
                  ? t("providerDetail.ownProfileReason")
                  : t("providerDetail.pausedReason")
              }
              onClick={() => handleOpenBooking()}
            >
              <CalendarPlus size={18} /> {t("providerDetail.bookAppointment")}
            </Button>

            <div className="grid grid-cols-2 gap-2">
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-11 px-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 no-underline"
                >
                  <MessageCircle size={15} /> {t("explorer.whatsapp")}
                </a>
              )}
              {provider.phone_number && (
                <a
                  href={`tel:${provider.phone_number}`}
                  className="min-h-11 px-3 rounded-xl border border-[#D8E2EC] bg-white hover:border-[#0D6EFD] text-[#0F2942] text-sm font-semibold inline-flex items-center justify-center gap-1.5 no-underline"
                >
                  <Phone size={15} /> {t("explorer.call")}
                </a>
              )}
            </div>

            <Button variant="outline" size="sm" onClick={handleToggleFavorite}>
              <Bookmark
                size={15}
                className={provider.is_favorited ? "fill-[#0D6EFD] text-[#0D6EFD]" : ""}
              />
              {provider.is_favorited
                ? t("providerDetail.savedInFavorites")
                : t("providerDetail.saveProvider")}
            </Button>
          </div>
        </div>

        {provider.bio && (
          <div className="mt-6 pt-6 border-t border-[#EEF3F8]">
            <h2 className="text-sm font-bold text-[#0F2942] mb-2">
              {t("providerDetail.aboutSpecialist")}
            </h2>
            <p className="text-[15px] text-[#435970] leading-relaxed max-w-[70ch]">
              {provider.bio}
            </p>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left 7 Columns: Service Rates + Reviews */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-8">
          <section className="rounded-2xl glass-surface overflow-hidden">
            <div className="px-6 py-4 border-b border-[#D8E2EC]/70 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F2942]">
                {t("providerDetail.serviceRatesHeading")}
              </h2>
              <span className="text-xs font-medium text-[#62778C]">
                {t("providerDetail.selectRateHint")}
              </span>
            </div>

            {provider.service_rates.length === 0 ? (
              <div className="p-6 text-sm text-[#62778C]">
                {t("providerDetail.customQuoteCopy")}
              </div>
            ) : (
              <div className="divide-y divide-[#D8E2EC]/60">
                {provider.service_rates.map((rate, idx) => (
                  <div
                    key={idx}
                    className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-white/75 transition-colors"
                  >
                    <span className="text-[15px] font-semibold text-[#0F2942]">
                      {rate.name}
                    </span>
                    <div className="flex items-center gap-4 shrink-0">
                      <span className="text-base font-extrabold text-[#0B5ED7] tabular-nums-strict">
                        {formatRm(rate.price, language)}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={!provider.is_available || isSelf}
                        disabledReason={
                          isSelf
                            ? t("providerDetail.ownProfileReason")
                            : t("providerDetail.pausedReason")
                        }
                        onClick={() => handleOpenBooking(rate)}
                      >
                        {t("providerDetail.bookBtn")}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-[#0F2942]">
                {t("providerDetail.reviewsHeading", {
                  count: provider.review_count,
                })}
              </h2>
            </div>

            {provider.reviews.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 size={24} />}
                title={t("providerDetail.noReviewsTitle")}
                description={t("providerDetail.noReviewsDesc")}
              />
            ) : (
              <div className="space-y-4">
                {provider.reviews.map((review) => (
                  <article
                    key={review.review_id}
                    className="rounded-2xl glass-surface p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-[#0F2942]">
                          {review.client_name}
                        </p>
                        {review.service_name && (
                          <p className="text-xs text-[#62778C] mt-0.5">
                            {t("providerDetail.bookedPrefix", {
                              service: review.service_name,
                            })}
                          </p>
                        )}
                      </div>
                      <span className="text-xs text-[#62778C] tabular-nums-strict">
                        {formatDateMy(review.created_at, language)}
                      </span>
                    </div>

                    <StarRating rating={review.rating} showValue={false} />

                    <p className="text-sm text-[#435970] leading-relaxed">
                      {review.comment}
                    </p>

                    {review.provider_reply && (
                      <div className="rounded-xl bg-white/75 border border-[#D8E2EC]/70 p-3.5 mt-2">
                        <p className="text-xs font-bold text-[#0F2942] mb-1">
                          {t("providerDetail.replyFrom", {
                            name: provider.name,
                          })}
                        </p>
                        <p className="text-xs text-[#435970] leading-relaxed">
                          {review.provider_reply}
                        </p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Columns: Portfolio Gallery + Booking Guarantee */}
        <aside className="lg:col-span-5 xl:col-span-4 space-y-6">
          <div className="rounded-2xl glass-surface p-5 space-y-4">
            <h2 className="text-base font-bold text-[#0F2942]">
              {t("providerDetail.workPortfolio")}
            </h2>
            {provider.portfolio_photos.length === 0 ? (
              <p className="text-sm text-[#62778C]">
                {t("providerDetail.noPortfolio")}
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {provider.portfolio_photos.map((photo, idx) => {
                  const url = resolveMediaUrl(photo);
                  if (!url) return null;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setLightboxUrl(url)}
                      className="group aspect-[4/3] rounded-xl overflow-hidden border border-[#D8E2EC] bg-[#EEF3F8] cursor-zoom-in"
                    >
                      <SafeImage
                        src={url}
                        alt={`${provider.name} work sample ${idx + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        fallbackLabel="Sample unavailable"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-[#0F2942] text-white p-6 space-y-3 border border-white/10">
            <h2 className="text-base font-bold">
              {t("providerDetail.protectionHeading")}
            </h2>
            <ul className="space-y-2.5 text-sm text-[#CBD5E1] list-none p-0 m-0">
              <li className="flex items-start gap-2">
                <CheckCircle2 size={16} className="text-[#5EEAD4] shrink-0 mt-0.5" />
                {t("providerDetail.protection1")}
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={16} className="text-[#5EEAD4] shrink-0 mt-0.5" />
                {t("providerDetail.protection2")}
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={16} className="text-[#5EEAD4] shrink-0 mt-0.5" />
                {t("providerDetail.protection3")}
              </li>
            </ul>
          </div>
        </aside>
      </div>

      <BookServiceModal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        provider={provider}
        initialRate={chosenRate}
      />

      <Modal
        isOpen={Boolean(lightboxUrl)}
        onClose={() => setLightboxUrl(null)}
        title={t("providerDetail.portfolioPreview")}
        size="lg"
      >
        {lightboxUrl && (
          <SafeImage
            src={lightboxUrl}
            alt="Full-size work portfolio"
            className="w-full max-h-[70dvh] object-contain rounded-xl bg-[#F7F9FC]"
            fallbackLabel="Portfolio image unavailable"
          />
        )}
      </Modal>
    </main>
  );
};
