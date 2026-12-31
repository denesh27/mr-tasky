import React, { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { useLanguage } from "../../context/LanguageContext";
import type { Category, PlatformStats, ProviderSummary } from "../../types/models";
import { PageMeta } from "../../components/layout/PageMeta";
import { Button } from "../../components/ui/Button";
import { CardSkeletonGrid, Skeleton } from "../../components/ui/Skeleton";
import { ErrorState } from "../../components/ui/ErrorState";
import { HeroSection } from "./HeroSection";
import { CategoryBento } from "./CategoryBento";
import { ServiceBundleEstimator } from "./ServiceBundleEstimator";
import { FeaturedProviders } from "./FeaturedProviders";
import { HowItWorks } from "./HowItWorks";
import { ProviderCtaBand } from "./ProviderCtaBand";
import { IssueTriageModal } from "../triage/IssueTriageModal";

export const HomePage: React.FC = () => {
  const { t } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [triageOpen, setTriageOpen] = useState(false);

  const loadMarketplace = async () => {
    setLoading(true);
    setError(null);
    try {
      const [catRes, featRes] = await Promise.all([
        api.get<Category[]>("/api/category"),
        api.get<{ providers: ProviderSummary[]; stats: PlatformStats }>(
          "/api/providers/featured",
        ),
      ]);
      setCategories(catRes.data);
      setProviders(featRes.data.providers);
      setStats(featRes.data.stats);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load marketplace data."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMarketplace();
  }, []);

  return (
    <main>
      <PageMeta
        title="Verified Home & Auto Services in Malaysia"
        description="Book MyKad-verified plumbers, electricians, aircond specialists, cleaners, and auto pros across Klang Valley with transparent RM pricing."
      />

      {loading ? (
        <div className="container-wide pt-28 pb-14 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-4">
              <Skeleton className="h-7 w-56 rounded-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-3/4" />
              <Skeleton className="h-12 w-full max-w-2xl" />
            </div>
            <div className="lg:col-span-5">
              <Skeleton className="h-80 w-full rounded-3xl" />
            </div>
          </div>
          <CardSkeletonGrid count={6} />
        </div>
      ) : error ? (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-28 pb-16">
          <ErrorState message={error} onRetry={loadMarketplace} />
        </div>
      ) : (
        <>
          <HeroSection
            categories={categories}
            topProvider={providers[0] || null}
            stats={stats}
          />

          {/* Smart Issue Triage Quick Strip (#6) */}
          <section className="container-wide pt-10">
            <div className="rounded-2xl glass-surface p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-[#0D6EFD]/20">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[#EBF3FF] border border-[#0D6EFD]/25 text-[#0B5ED7] flex items-center justify-center shrink-0">
                  <Sparkles size={20} />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0F2942]">
                    {t("triage.bannerTitle")}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#435970] mt-0.5 max-w-2xl">
                    {t("triage.bannerDesc")}
                  </p>
                </div>
              </div>
              <Button
                variant="primary"
                onClick={() => setTriageOpen(true)}
                className="shrink-0"
              >
                <Sparkles size={16} /> {t("triage.launchBtn")}
              </Button>
            </div>
          </section>

          <CategoryBento categories={categories} />
          <ServiceBundleEstimator categories={categories} />
          <FeaturedProviders providers={providers} />
          <HowItWorks />
          <ProviderCtaBand />

          <IssueTriageModal
            isOpen={triageOpen}
            onClose={() => setTriageOpen(false)}
          />
        </>
      )}
    </main>
  );
};
