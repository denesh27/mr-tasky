import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  FolderKanban,
  ShieldCheck,
  Users,
} from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { formatDateMy, formatRm } from "../../lib/format";
import { useLanguage } from "../../context/LanguageContext";
import type { AdminOverview } from "../../types/models";
import { PageMeta } from "../../components/layout/PageMeta";
import { Button } from "../../components/ui/Button";
import { ErrorState } from "../../components/ui/ErrorState";
import { Skeleton } from "../../components/ui/Skeleton";
import { BookingStatusBadge } from "../bookings/BookingStatusBadge";

export const AdminOverviewPage: React.FC = () => {
  const { language, t } = useLanguage();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<AdminOverview>("/api/admin/overview");
      setData(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load admin metrics."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-56" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  if (error || !data) {
    return <ErrorState message={error || "Overview unavailable."} onRetry={loadOverview} />;
  }

  const { stats, bookingBreakdown, recentBookings } = data;

  return (
    <div className="space-y-7">
      <PageMeta title="Admin Overview" />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
            {t("admin.overviewTitle")}
          </h1>
          <p className="text-sm text-[#435970] mt-1">
            {t("admin.overviewSubtitle")}
          </p>
        </div>

        {stats.pendingVerifications > 0 && (
          <Link to="/admin/verifications" className="no-underline self-start">
            <Button variant="primary" size="sm">
              {t("admin.reviewPendingBtn", {
                count: stats.pendingVerifications,
              })}{" "}
              <ArrowRight size={15} />
            </Button>
          </Link>
        )}
      </div>

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl glass-surface p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#62778C]">
            <span>{t("admin.totalAccounts")}</span>
            <Users size={16} className="text-[#0D6EFD]" />
          </div>
          <p className="text-3xl font-extrabold text-[#0F2942] tabular-nums-strict">
            {stats.totalUsers}
          </p>
          <p className="text-xs text-[#435970] tabular-nums-strict">
            {t("admin.clientsAndPros", {
              clients: stats.totalClients,
              pros: stats.verifiedProviders,
            })}
          </p>
        </div>

        <div className="rounded-2xl glass-surface p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#62778C]">
            <span>{t("admin.pendingKyc")}</span>
            <ShieldCheck size={16} className="text-[#B45309]" />
          </div>
          <p className="text-3xl font-extrabold text-[#B45309] tabular-nums-strict">
            {stats.pendingVerifications}
          </p>
          <Link
            to="/admin/verifications"
            className="text-xs font-semibold text-[#0B5ED7] hover:underline no-underline"
          >
            {t("admin.openKycQueue")}
          </Link>
        </div>

        <div className="rounded-2xl glass-surface p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#62778C]">
            <span>{t("admin.totalBookings")}</span>
            <CalendarCheck size={16} className="text-[#0F766E]" />
          </div>
          <p className="text-3xl font-extrabold text-[#0F2942] tabular-nums-strict">
            {stats.totalBookings}
          </p>
          <p className="text-xs text-[#435970] tabular-nums-strict">
            {t("admin.completedAndReviews", {
              completed: stats.completedBookings,
              reviews: stats.totalReviews,
            })}
          </p>
        </div>

        <div className="rounded-2xl glass-surface p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#62778C]">
            <span>{t("admin.completedVolume")}</span>
            <FolderKanban size={16} className="text-[#0F2942]" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-[#0F766E] tabular-nums-strict">
            {formatRm(stats.completedVolumeRm, language)}
          </p>
          <p className="text-xs text-[#435970] tabular-nums-strict">
            {t("admin.acrossCategories", { count: stats.totalCategories })}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Bookings Table */}
        <section className="lg:col-span-8 rounded-2xl glass-surface overflow-hidden">
          <div className="px-5 py-4 border-b border-[#D8E2EC]/70 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0F2942]">
              {t("admin.recentBookings")}
            </h2>
            <Link
              to="/admin/users"
              className="text-xs font-semibold text-[#0B5ED7] hover:underline no-underline"
            >
              {t("admin.viewAll")}
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F7F9FC] border-b border-[#EEF3F8] text-xs font-semibold text-[#62778C]">
                  <th className="py-3 px-4">{t("admin.colCode")}</th>
                  <th className="py-3 px-4">{t("admin.colService")}</th>
                  <th className="py-3 px-4">{t("admin.colClientPro")}</th>
                  <th className="py-3 px-4">{t("admin.colDate")}</th>
                  <th className="py-3 px-4 text-right">{t("admin.colQuote")}</th>
                  <th className="py-3 px-4">{t("admin.colStatus")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F8]">
                {recentBookings.map((b) => (
                  <tr key={b.booking_id} className="hover:bg-[#F7F9FC]">
                    <td className="py-3 px-4 font-mono-code text-xs font-semibold text-[#0F2942] whitespace-nowrap">
                      {b.booking_code}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#0F2942]">
                      {b.service_name}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#435970]">
                      <div>{b.client_name}</div>
                      <div className="text-[#62778C]">→ {b.provider_name}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#435970] whitespace-nowrap">
                      {formatDateMy(b.scheduled_date, language)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-[#0F2942] tabular-nums-strict whitespace-nowrap">
                      {formatRm(b.quoted_price, language)}
                    </td>
                    <td className="py-3 px-4">
                      <BookingStatusBadge status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Status Distribution */}
        <section className="lg:col-span-4 rounded-2xl glass-surface p-5 space-y-4">
          <h2 className="text-base font-bold text-[#0F2942]">
            {t("admin.statusMix")}
          </h2>
          <div className="space-y-3">
            {bookingBreakdown.map((item) => {
              const pct =
                stats.totalBookings > 0
                  ? Math.round((item.count / stats.totalBookings) * 100)
                  : 0;
              return (
                <div key={item.status} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <BookingStatusBadge status={item.status} />
                    <span className="text-[#0F2942] tabular-nums-strict">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EEF3F8] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0D6EFD]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
