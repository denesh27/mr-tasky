import React, { useCallback, useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  GitCompareArrows,
  List,
  Map as MapIcon,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import type {
  Category,
  PaginatedResponse,
  ProviderSummary,
} from "../../types/models";
import { formatRm } from "../../lib/format";
import { PageMeta } from "../../components/layout/PageMeta";
import { Avatar } from "../../components/ui/Avatar";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { Pagination } from "../../components/ui/Pagination";
import { Select } from "../../components/ui/Select";
import { Skeleton } from "../../components/ui/Skeleton";
import { StarRating } from "../../components/ui/StarRating";
import { ProviderCompareModal } from "./ProviderCompareModal";
import { ProviderListCard } from "./ProviderListCard";
import { ServicesMap } from "./ServicesMap";
import { IssueTriageModal } from "../triage/IssueTriageModal";

const KLANG_VALLEY_CENTER: [number, number] = [3.139, 101.6869];

export const ServicesExplorerPage: React.FC = () => {
  const { categoryId: routeCategoryId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language, t, localizeCategory } = useLanguage();
  const { toast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState(
    routeCategoryId || searchParams.get("categoryId") || "",
  );
  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "");
  const [debouncedSearch, setDebouncedSearch] = useState(
    searchParams.get("q") || "",
  );
  const [sortBy, setSortBy] = useState(searchParams.get("sort") || "rating");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [selectedProviderId, setSelectedProviderId] = useState<number | null>(
    null,
  );
  const [mobileView, setMobileView] = useState<"list" | "map">("list");
  const [comparedProviders, setComparedProviders] = useState<ProviderSummary[]>(
    [],
  );
  const [compareOpen, setCompareOpen] = useState(false);
  const [triageOpen, setTriageOpen] = useState(false);

  const handleToggleCompare = (provider: ProviderSummary) => {
    setComparedProviders((prev) => {
      const exists = prev.some((p) => p.profile_id === provider.profile_id);
      if (exists) {
        return prev.filter((p) => p.profile_id !== provider.profile_id);
      }
      if (prev.length >= 3) {
        toast.info(t("compare.maxReached"));
        return prev;
      }
      return [...prev, provider];
    });
  };

  useEffect(() => {
    setSelectedCategory(routeCategoryId || searchParams.get("categoryId") || "");
  }, [routeCategoryId, searchParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    api
      .get<Category[]>("/api/category")
      .then((res) => setCategories(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords([pos.coords.latitude, pos.coords.longitude]);
      },
      () => {
        // Gracefully remain on KLANG_VALLEY_CENTER when permission denied
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 120000 },
    );
  }, []);

  const fetchProviders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number> = {
        sort: sortBy,
        page,
        limit: 12,
      };
      if (selectedCategory) params.categoryId = selectedCategory;
      if (debouncedSearch) params.q = debouncedSearch;
      if (availableOnly) params.availableOnly = "true";
      if (userCoords) {
        params.lat = userCoords[0];
        params.lng = userCoords[1];
      }

      const res = await api.get<PaginatedResponse<ProviderSummary>>(
        "/api/providers",
        { params },
      );
      setProviders(res.data.items);
      setTotal(res.data.total);
      setTotalPages(res.data.totalPages);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load verified providers."));
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, debouncedSearch, sortBy, availableOnly, page, userCoords]);

  useEffect(() => {
    fetchProviders();
  }, [fetchProviders]);

  const activeCategoryObj = categories.find(
    (c) => c.categoryid === selectedCategory,
  );
  const activeCategoryName = activeCategoryObj
    ? localizeCategory(activeCategoryObj).name
    : t("explorer.allVerifiedServices");

  const handleCategoryChange = (value: string) => {
    setSelectedCategory(value);
    setPage(1);
    if (value) {
      navigate(`/services/${value}`);
    } else {
      navigate("/services");
    }
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setSelectedCategory("");
    setAvailableOnly(false);
    setSortBy("rating");
    setPage(1);
    setSearchParams({});
    navigate("/services");
  };

  const handleToggleFavorite = async (provider: ProviderSummary) => {
    if (!user) {
      toast.info("Sign in to save favorite service providers.");
      navigate("/login");
      return;
    }

    const nextState = !provider.is_favorited;
    setProviders((prev) =>
      prev.map((p) =>
        p.profile_id === provider.profile_id
          ? { ...p, is_favorited: nextState }
          : p,
      ),
    );

    try {
      if (nextState) {
        await api.post(`/api/favorites/${provider.profile_id}`);
        toast.success(`Saved ${provider.name}`);
      } else {
        await api.delete(`/api/favorites/${provider.profile_id}`);
        toast.info(`Removed ${provider.name} from saved`);
      }
    } catch (err) {
      setProviders((prev) =>
        prev.map((p) =>
          p.profile_id === provider.profile_id
            ? { ...p, is_favorited: !nextState }
            : p,
        ),
      );
      toast.error(getApiErrorMessage(err, "Could not update saved providers."));
    }
  };

  const selectedProvider = providers.find(
    (p) => p.profile_id === selectedProviderId,
  );

  return (
    <main className="h-[calc(100dvh-68px)] flex flex-col lg:flex-row overflow-hidden">
      <PageMeta
        title={activeCategoryName}
        description="Search verified Malaysian tradespeople with live map pins, transparent RM pricing, and real booking availability."
      />

      {/* Left Pane: Search, Filters & Provider List */}
      <section
        className={`w-full lg:w-[52%] xl:w-[48%] 2xl:w-[46%] h-full flex flex-col bg-transparent border-r border-[#D8E2EC]/80 ${
          mobileView === "map" ? "hidden lg:flex" : "flex"
        }`}
      >
        <div className="glass-surface-strong border-x-0 border-t-0 border-b border-[#D8E2EC]/80 px-4 sm:px-6 py-4 space-y-3.5 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F2942] tracking-tight">
                {activeCategoryName}
              </h1>
              <p className="text-xs font-medium text-[#435970] mt-0.5 tabular-nums-strict">
                {t("explorer.providersFound", {
                  count: total,
                  unit:
                    total === 1
                      ? t("explorer.providerSingular")
                      : t("explorer.providerPlural"),
                })}
                {" · "}
                {userCoords
                  ? t("explorer.gpsActive")
                  : t("explorer.klangValleyMap")}
              </p>
            </div>

            {/* Mobile List/Map Toggle */}
            <div className="flex lg:hidden rounded-xl border border-[#D8E2EC] bg-[#EEF3F8] p-1">
              <button
                type="button"
                onClick={() => setMobileView("list")}
                className={`min-h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  mobileView === "list"
                    ? "bg-white text-[#0F2942] shadow-xs"
                    : "text-[#435970]"
                }`}
              >
                <List size={14} /> {t("explorer.listView")}
              </button>
              <button
                type="button"
                onClick={() => setMobileView("map")}
                className={`min-h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  mobileView === "map"
                    ? "bg-white text-[#0F2942] shadow-xs"
                    : "text-[#435970]"
                }`}
              >
                <MapIcon size={14} /> {t("explorer.mapView")}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-5 relative">
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#62778C]"
              />
              <label htmlFor="explorer-search" className="sr-only">
                {t("explorer.searchLabel")}
              </label>
              <input
                id="explorer-search"
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t("explorer.searchPlaceholder")}
                className="w-full min-h-11 pl-10 pr-8 rounded-xl border border-[#D8E2EC] bg-[#F7F9FC] focus:bg-white focus:border-[#0D6EFD] text-sm font-medium text-[#0F2942] placeholder:text-[#62778C]"
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label={t("explorer.clearSearch")}
                  onClick={() => setSearchInput("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-w-8 min-h-8 rounded-lg flex items-center justify-center text-[#62778C] hover:text-[#0F2942] cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="sm:col-span-4">
              <Select
                aria-label={t("explorer.filterCategoryAria")}
                value={selectedCategory}
                onChange={(e) => handleCategoryChange(e.target.value)}
                options={[
                  { value: "", label: t("explorer.allCategories") },
                  ...categories.map((c) => ({
                    value: c.categoryid,
                    label: `${localizeCategory(c).name} (${c.verified_provider_count})`,
                  })),
                ]}
              />
            </div>

            <div className="sm:col-span-3">
              <Select
                aria-label={t("explorer.sortAria")}
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: "rating", label: t("explorer.sortRating") },
                  { value: "distance", label: t("explorer.sortDistance") },
                  { value: "price_low", label: t("explorer.sortPriceLow") },
                  { value: "price_high", label: t("explorer.sortPriceHigh") },
                  { value: "reviews", label: t("explorer.sortReviews") },
                ]}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#435970] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => {
                  setAvailableOnly(e.target.checked);
                  setPage(1);
                }}
                className="w-4 h-4 rounded accent-[#0D6EFD]"
              />
              {t("explorer.acceptingNow")}
            </label>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setTriageOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B5ED7] hover:underline cursor-pointer"
              >
                <Sparkles size={13} /> {t("triage.launchBtn")}
              </button>

              {(selectedCategory || debouncedSearch || availableOnly) && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-semibold text-[#435970] hover:text-[#0F2942] hover:underline cursor-pointer"
                >
                  {t("explorer.clearAllFilters")}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-3.5">
          {loading ? (
            Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl glass-surface p-5 space-y-3"
              >
                <div className="flex gap-3.5">
                  <Skeleton className="w-16 h-16 rounded-2xl shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3.5 w-36" />
                    <Skeleton className="h-4 w-28" />
                  </div>
                </div>
                <Skeleton className="h-9 w-full" />
              </div>
            ))
          ) : error ? (
            <ErrorState message={error} onRetry={fetchProviders} />
          ) : providers.length === 0 ? (
            <EmptyState
              icon={<SlidersHorizontal size={24} />}
              title={t("explorer.emptyTitle")}
              description={t("explorer.emptyDesc")}
              action={
                <Button variant="outline" size="sm" onClick={handleResetFilters}>
                  {t("explorer.resetFilters")}
                </Button>
              }
            />
          ) : (
            <>
              {providers.map((provider) => (
                <ProviderListCard
                  key={provider.profile_id}
                  provider={provider}
                  isSelected={selectedProviderId === provider.profile_id}
                  onSelect={() =>
                    setSelectedProviderId((prev) =>
                      prev === provider.profile_id ? null : provider.profile_id,
                    )
                  }
                  onToggleFavorite={handleToggleFavorite}
                  isCompared={comparedProviders.some(
                    (p) => p.profile_id === provider.profile_id,
                  )}
                  onToggleCompare={handleToggleCompare}
                />
              ))}
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </>
          )}
        </div>

        {/* Sticky Frosted Compare Tray */}
        {comparedProviders.length > 0 && (
          <div className="shrink-0 glass-surface-strong border-x-0 border-b-0 border-t border-[#D8E2EC]/80 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0F2942]">
              <GitCompareArrows size={16} className="text-[#0D6EFD]" />
              <span>
                {t("compare.trayLabel", { count: comparedProviders.length })}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setComparedProviders([])}
              >
                {t("compare.clearAll")}
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setCompareOpen(true)}
              >
                {t("compare.compareNow")}
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Right Pane: Interactive Klang Valley / GPS Leaflet Map */}
      <section
        aria-label={t("explorer.mapAria")}
        className={`relative flex-1 h-full bg-[#EEF3F8] ${
          mobileView === "map" ? "block" : "hidden lg:block"
        }`}
      >
        {mobileView === "map" && (
          <button
            type="button"
            onClick={() => setMobileView("list")}
            className="lg:hidden absolute top-4 left-4 z-[450] min-h-11 px-4 rounded-full glass-surface-strong text-sm font-semibold text-[#0F2942] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <List size={15} /> {t("explorer.backToList")}
          </button>
        )}

        <ServicesMap
          center={userCoords || KLANG_VALLEY_CENTER}
          userCoords={userCoords}
          providers={providers}
          selectedProviderId={selectedProviderId}
          onSelectProvider={setSelectedProviderId}
          visible={mobileView === "map"}
        />

        {/* Mobile Bottom Sheet on Pin Tap */}
        {mobileView === "map" && selectedProvider && (
          <div className="lg:hidden absolute bottom-4 left-4 right-4 z-[500] rounded-2xl glass-surface-strong p-4 space-y-3">
            <div className="flex items-start gap-3">
              <Avatar
                src={selectedProvider.profile_image}
                name={selectedProvider.name}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <p className="text-base font-bold text-[#0F2942] truncate">
                  {selectedProvider.name}
                </p>
                <p className="flex items-center gap-1 text-xs text-[#435970]">
                  <MapPin size={12} /> {selectedProvider.location || "Klang Valley"}
                </p>
                <div className="mt-1">
                  <StarRating
                    rating={selectedProvider.avg_rating}
                    reviewCount={selectedProvider.review_count}
                    size={13}
                  />
                </div>
              </div>
              <button
                type="button"
                aria-label="Dismiss preview"
                onClick={() => setSelectedProviderId(null)}
                className="min-w-9 min-h-9 rounded-lg flex items-center justify-center text-[#62778C] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[#EEF3F8]">
              <span className="text-sm font-extrabold text-[#0F2942] tabular-nums-strict">
                {t("explorer.startsShort", {
                  price: formatRm(selectedProvider.starting_price, language),
                })}
              </span>
              <Link
                to={`/providers/${selectedProvider.profile_id}`}
                className="min-h-10 px-4 rounded-xl bg-[#0D6EFD] text-white text-xs font-semibold inline-flex items-center no-underline"
              >
                {t("explorer.viewAndBook")}
              </Link>
            </div>
          </div>
        )}
      </section>

      <ProviderCompareModal
        isOpen={compareOpen}
        onClose={() => setCompareOpen(false)}
        providers={comparedProviders}
        onRemove={(id) =>
          setComparedProviders((prev) => prev.filter((p) => p.profile_id !== id))
        }
      />

      <IssueTriageModal
        isOpen={triageOpen}
        onClose={() => setTriageOpen(false)}
      />
    </main>
  );
};
