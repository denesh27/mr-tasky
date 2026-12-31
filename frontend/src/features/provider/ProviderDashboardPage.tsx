import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageSquare,
  Star,
} from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { formatDateMy, formatRm } from "../../lib/format";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import type {
  BookingSummary,
  Category,
  PaginatedResponse,
  ProviderStudioProfile,
  VerificationStatusResponse,
} from "../../types/models";
import { PageMeta } from "../../components/layout/PageMeta";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { Skeleton } from "../../components/ui/Skeleton";
import { StarRating } from "../../components/ui/StarRating";
import { BookingStatusBadge } from "../bookings/BookingStatusBadge";
import { ProviderVerificationGate } from "./ProviderVerificationGate";
import { ProviderProfileEditor } from "./ProviderProfileEditor";

type TabKey = "jobs" | "profile" | "reviews";

export const ProviderDashboardPage: React.FC = () => {
  const { language, t } = useLanguage();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusData, setStatusData] =
    useState<VerificationStatusResponse | null>(null);
  const [profile, setProfile] = useState<ProviderStudioProfile | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [bookings, setBookings] = useState<BookingSummary[]>([]);
  const [activeTab, setActiveTab] = useState<TabKey>("jobs");

  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [busyBookingId, setBusyBookingId] = useState<number | null>(null);

  const loadStudio = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const statusRes = await api.get<VerificationStatusResponse>(
        "/api/verification/status",
      );
      setStatusData(statusRes.data);

      if (statusRes.data.verification_status === "approved") {
        const [profRes, catRes, bookRes] = await Promise.all([
          api.get<ProviderStudioProfile>("/api/provider/profile"),
          api.get<Category[]>("/api/category"),
          api.get<PaginatedResponse<BookingSummary>>("/api/bookings", {
            params: { scope: "provider", limit: 25 },
          }),
        ]);
        setProfile(profRes.data);
        setCategories(catRes.data);
        setBookings(bookRes.data.items);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load Provider Studio."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudio();
  }, [loadStudio]);

  const handleQuickStatus = async (
    bookingId: number,
    nextStatus: "accepted" | "declined" | "in_progress" | "completed",
  ) => {
    setBusyBookingId(bookingId);
    try {
      await api.patch(`/api/bookings/${bookingId}/status`, {
        status: nextStatus,
      });
      toast.success(`Job marked ${nextStatus.replace("_", " ")}.`);
      await loadStudio();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not update job status."));
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleSendReply = async (reviewId: number) => {
    const text = (replyDrafts[reviewId] || "").trim();
    if (text.length < 2) {
      toast.error("Write a short reply before submitting.");
      return;
    }
    try {
      await api.patch(`/api/reviews/${reviewId}/reply`, {
        provider_reply: text,
      });
      toast.success("Reply published.");
      setReplyDrafts((prev) => ({ ...prev, [reviewId]: "" }));
      await loadStudio();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to save reply."));
    }
  };

  if (loading) {
    return (
      <main className="container-wide py-10 space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </main>
    );
  }

  if (error) {
    return (
      <main className="container-wide py-16">
        <div className="max-w-3xl mx-auto">
          <ErrorState message={error} onRetry={loadStudio} />
        </div>
      </main>
    );
  }

  if (!statusData || statusData.verification_status !== "approved") {
    return (
      <main className="px-4">
        <PageMeta title="Provider Verification" />
        <ProviderVerificationGate
          statusData={statusData || { verification_status: "unverified" }}
        />
      </main>
    );
  }

  if (!profile) return null;

  return (
    <main className="container-wide py-8 sm:py-10 space-y-7">
      <PageMeta title="Provider Studio" />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge tone="success">
              <CheckCircle2 size={13} /> {t("provider.verifiedProvider")}
            </Badge>
            <Badge tone={profile.is_available ? "blue" : "neutral"}>
              {profile.is_available
                ? t("explorer.acceptingBookings")
                : t("explorer.paused")}
            </Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
            {t("provider.studioTitle")}
          </h1>
          <p className="text-sm text-[#435970] mt-0.5">{profile.name}</p>
        </div>

        {profile.profile_id && (
          <Link
            to={`/providers/${profile.profile_id}`}
            className="no-underline self-start"
          >
            <Button variant="outline" size="sm">
              {t("provider.viewPublicListing")} <ExternalLink size={15} />
            </Button>
          </Link>
        )}
      </div>

      {/* KPI Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl glass-surface p-5">
          <p className="text-xs font-semibold text-[#62778C]">
            {t("provider.kpiPending")}
          </p>
          <p className="text-3xl font-extrabold text-[#B45309] tabular-nums-strict mt-1.5">
            {profile.kpis.pendingBookings}
          </p>
          <p className="text-xs text-[#435970] mt-1">
            {t("provider.kpiActiveUpcoming", {
              count: profile.kpis.activeBookings,
            })}
          </p>
        </div>

        <div className="rounded-2xl glass-surface p-5">
          <p className="text-xs font-semibold text-[#62778C]">
            {t("provider.kpiCompleted")}
          </p>
          <p className="text-3xl font-extrabold text-[#0F2942] tabular-nums-strict mt-1.5">
            {profile.kpis.completedJobs}
          </p>
          <p className="text-xs text-[#435970] mt-1">
            {t("provider.kpiVerifiedCompletions")}
          </p>
        </div>

        <div className="rounded-2xl glass-surface p-5">
          <p className="text-xs font-semibold text-[#62778C]">
            {t("provider.kpiVolume")}
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold text-[#0F766E] tabular-nums-strict mt-1.5">
            {formatRm(profile.kpis.estimatedRevenueRm, language)}
          </p>
          <p className="text-xs text-[#435970] mt-1">
            {t("provider.kpiQuotedTotal")}
          </p>
        </div>

        <div className="rounded-2xl glass-surface p-5">
          <p className="text-xs font-semibold text-[#62778C]">
            {t("provider.kpiAvgRating")}
          </p>
          <p className="text-3xl font-extrabold text-[#0F2942] tabular-nums-strict mt-1.5">
            {profile.kpis.avgRating > 0
              ? profile.kpis.avgRating.toFixed(1)
              : "—"}
          </p>
          <p className="text-xs text-[#435970] mt-1">
            {t("provider.kpiReviewCount", { count: profile.kpis.reviewCount })}
          </p>
        </div>
      </section>

      {/* Studio Tabs */}
      <div
        role="tablist"
        aria-label="Provider Studio sections"
        className="flex gap-2 border-b border-[#D8E2EC] overflow-x-auto"
      >
        {[
          {
            id: "jobs" as const,
            label: t("provider.tabJobs", { count: bookings.length }),
          },
          { id: "profile" as const, label: t("provider.tabProfile") },
          {
            id: "reviews" as const,
            label: t("provider.tabReviews", { count: profile.reviews.length }),
          },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-11 px-4 text-sm font-semibold border-b-2 -mb-px whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? "border-[#0D6EFD] text-[#0B5ED7]"
                  : "border-transparent text-[#435970] hover:text-[#0F2942]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "jobs" && (
        <section className="space-y-3.5">
          {bookings.length === 0 ? (
            <EmptyState
              icon={<Calendar size={24} />}
              title={t("provider.noJobsTitle")}
              description={t("provider.noJobsDesc")}
              action={
                <Button size="sm" onClick={() => setActiveTab("profile")}>
                  {t("provider.editServicesProfile")}
                </Button>
              }
            />
          ) : (
            bookings.map((b) => (
              <div
                key={b.booking_id}
                className="rounded-2xl glass-surface p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-code text-xs font-semibold text-[#62778C]">
                      {b.booking_code}
                    </span>
                    <BookingStatusBadge status={b.status} />
                  </div>
                  <h2 className="text-base font-bold text-[#0F2942]">
                    {b.service_name}
                  </h2>
                  <p className="text-sm text-[#435970]">
                    {t("bookings.clientPrefix")}
                    <strong className="text-[#0F2942]">{b.client_name}</strong> ·{" "}
                    {b.service_address}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#62778C]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={13} />{" "}
                      {formatDateMy(b.scheduled_date, language)}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums-strict">
                      <Clock size={13} /> {b.scheduled_slot}
                    </span>
                    <span className="font-bold text-[#0F2942] tabular-nums-strict">
                      {formatRm(b.quoted_price, language)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    to={`/bookings/${b.booking_id}`}
                    className="no-underline"
                  >
                    <Button variant="outline" size="sm">
                      <MessageSquare size={14} /> {t("provider.openBtn")}
                    </Button>
                  </Link>
                  {b.status === "pending" && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        loading={busyBookingId === b.booking_id}
                        onClick={() => handleQuickStatus(b.booking_id, "declined")}
                        className="text-[#DC2626] border-[#DC2626]/30 hover:bg-[#FEF2F2]"
                      >
                        {t("bookings.decline")}
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        loading={busyBookingId === b.booking_id}
                        onClick={() => handleQuickStatus(b.booking_id, "accepted")}
                      >
                        {t("provider.acceptBtn")}
                      </Button>
                    </>
                  )}
                  {b.status === "accepted" && (
                    <Button
                      variant="primary"
                      size="sm"
                      loading={busyBookingId === b.booking_id}
                      onClick={() =>
                        handleQuickStatus(b.booking_id, "in_progress")
                      }
                    >
                      {t("bookings.startJob")}
                    </Button>
                  )}
                  {b.status === "in_progress" && (
                    <Button
                      variant="navy"
                      size="sm"
                      loading={busyBookingId === b.booking_id}
                      onClick={() =>
                        handleQuickStatus(b.booking_id, "completed")
                      }
                    >
                      {t("provider.completeBtn")}
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {activeTab === "profile" && (
        <ProviderProfileEditor
          profile={profile}
          categories={categories}
          onSaved={loadStudio}
        />
      )}

      {activeTab === "reviews" && (
        <section className="space-y-4">
          {profile.reviews.length === 0 ? (
            <EmptyState
              icon={<Star size={24} />}
              title={t("provider.noReviewsTitle")}
              description={t("provider.noReviewsDesc")}
            />
          ) : (
            profile.reviews.map((rev) => (
              <div
                key={rev.review_id}
                className="rounded-2xl glass-surface p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#0F2942]">
                      {rev.client_name}
                    </p>
                    <p className="text-xs text-[#62778C]">{rev.service_name}</p>
                  </div>
                  <StarRating rating={rev.rating} showValue={false} />
                </div>
                <p className="text-sm text-[#435970] leading-relaxed">
                  {rev.comment}
                </p>

                {rev.provider_reply ? (
                  <div className="rounded-xl bg-[#F7F9FC] border border-[#D8E2EC] p-3.5 text-xs text-[#435970]">
                    <strong className="text-[#0F2942]">
                      {t("provider.yourReplyPrefix")}{" "}
                    </strong>
                    {rev.provider_reply}
                  </div>
                ) : (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={replyDrafts[rev.review_id] || ""}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [rev.review_id]: e.target.value,
                        }))
                      }
                      placeholder={t("provider.replyPlaceholder")}
                      className="flex-1 min-h-10 px-3.5 rounded-xl border border-[#D8E2EC] text-sm text-[#0F2942]"
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleSendReply(rev.review_id)}
                    >
                      {t("provider.replyBtn")}
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </section>
      )}
    </main>
  );
};
