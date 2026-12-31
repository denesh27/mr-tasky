import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, MapPin, Trash2 } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { formatRm } from "../../lib/format";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import type { ProviderSummary } from "../../types/models";
import { PageMeta } from "../../components/layout/PageMeta";
import { Avatar } from "../../components/ui/Avatar";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { CardSkeletonGrid } from "../../components/ui/Skeleton";
import { StarRating } from "../../components/ui/StarRating";

export const SavedProvidersPage: React.FC = () => {
  const { language, t } = useLanguage();
  const { toast } = useToast();
  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFavorites = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<ProviderSummary[]>("/api/favorites");
      setProviders(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load saved providers."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  const handleRemove = async (profileId: number, name: string) => {
    const previous = providers;
    setProviders((prev) => prev.filter((p) => p.profile_id !== profileId));
    try {
      await api.delete(`/api/favorites/${profileId}`);
      toast.info(`Removed ${name} from saved providers.`);
    } catch (err) {
      setProviders(previous);
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <main className="container-wide py-8 sm:py-10 space-y-6">
      <PageMeta title="Saved Providers" />

      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
          {t("saved.title")}
        </h1>
        <p className="text-sm text-[#435970] mt-1">{t("saved.subtitle")}</p>
      </div>

      {loading ? (
        <CardSkeletonGrid count={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadFavorites} />
      ) : providers.length === 0 ? (
        <EmptyState
          icon={<Bookmark size={24} />}
          title={t("saved.emptyTitle")}
          description={t("saved.emptyDesc")}
          action={
            <Link to="/services" className="no-underline">
              <Button size="sm">{t("saved.browseVerified")}</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
          {providers.map((provider) => (
            <article
              key={provider.profile_id}
              className="rounded-2xl glass-surface hover:bg-white/90 p-5 flex flex-col justify-between gap-4 transition-all"
            >
              <div className="flex items-start gap-3.5">
                <Avatar
                  src={provider.profile_image}
                  name={provider.name}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/providers/${provider.profile_id}`}
                    className="text-base font-bold text-[#0F2942] hover:text-[#0B5ED7] truncate block no-underline"
                  >
                    {provider.name}
                  </Link>
                  <p className="flex items-center gap-1 text-xs text-[#435970] mt-0.5">
                    <MapPin size={12} />{" "}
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

              <div className="pt-3.5 border-t border-[#EEF3F8] flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold text-[#0F2942] tabular-nums-strict">
                  {t("explorer.startsShort", {
                    price: formatRm(provider.starting_price, language),
                  })}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Remove ${provider.name}`}
                    onClick={() =>
                      handleRemove(provider.profile_id, provider.name)
                    }
                    className="min-w-10 min-h-10 rounded-xl border border-[#D8E2EC] text-[#62778C] hover:text-[#DC2626] hover:border-[#DC2626]/40 hover:bg-[#FEF2F2] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 size={15} />
                  </button>
                  <Link
                    to={`/providers/${provider.profile_id}`}
                    className="min-h-10 px-4 rounded-xl bg-[#0D6EFD] hover:bg-[#0A58CA] text-white text-xs font-semibold inline-flex items-center no-underline"
                  >
                    {t("saved.bookAgain")}
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
};
