import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  CalendarCheck,
  Clock,
  MapPin,
  ArrowRight,
  Star,
} from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { formatDateMy, formatRm } from "../../lib/format";
import { useAuth } from "../../context/AuthContext";
import { useLanguage, type TranslationKey } from "../../context/LanguageContext";
import type {
  BookingStatus,
  BookingSummary,
  PaginatedResponse,
} from "../../types/models";
import { PageMeta } from "../../components/layout/PageMeta";
import { Avatar } from "../../components/ui/Avatar";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { Pagination } from "../../components/ui/Pagination";
import { Skeleton } from "../../components/ui/Skeleton";
import { BookingStatusBadge } from "./BookingStatusBadge";

const STATUS_TABS: Array<{ value: "" | BookingStatus; labelKey: TranslationKey }> = [
  { value: "", labelKey: "bookings.tabAll" },
  { value: "pending", labelKey: "bookings.statusPending" },
  { value: "accepted", labelKey: "bookings.statusAccepted" },
  { value: "in_progress", labelKey: "bookings.statusInProgress" },
  { value: "completed", labelKey: "bookings.statusCompleted" },
  { value: "cancelled", labelKey: "bookings.statusCancelled" },
];

export const BookingsPage: React.FC = () => {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [scope, setScope] = useState<"client" | "provider">("client");
  const [statusFilter, setStatusFilter] = useState<"" | BookingStatus>("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<BookingSummary[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<PaginatedResponse<BookingSummary>>(
        "/api/bookings",
        {
          params: {
            scope,
            status: statusFilter || undefined,
            page,
            limit: 10,
          },
        },
      );
      setItems(res.data.items);
      setTotalPages(res.data.totalPages);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load your bookings."));
    } finally {
      setLoading(false);
    }
  }, [scope, statusFilter, page]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  return (
    <main className="container-wide py-8 sm:py-10 space-y-6">
      <PageMeta title="My Bookings" />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
            {t("bookings.title")}
          </h1>
          <p className="text-sm text-[#435970] mt-1">
            {t("bookings.subtitle")}
          </p>
        </div>

        {user?.role === "provider" && (
          <div className="inline-flex rounded-xl glass-surface p-1 self-start">
            <button
              type="button"
              onClick={() => {
                setScope("client");
                setPage(1);
              }}
              className={`min-h-9 px-3.5 rounded-lg text-xs font-semibold cursor-pointer ${
                scope === "client"
                  ? "bg-white text-[#0F2942] shadow-xs"
                  : "text-[#435970]"
              }`}
            >
              {t("bookings.jobsIBooked")}
            </button>
            <button
              type="button"
              onClick={() => {
                setScope("provider");
                setPage(1);
              }}
              className={`min-h-9 px-3.5 rounded-lg text-xs font-semibold cursor-pointer ${
                scope === "provider"
                  ? "bg-white text-[#0F2942] shadow-xs"
                  : "text-[#435970]"
              }`}
            >
              {t("bookings.incomingJobs")}
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.labelKey}
              type="button"
              onClick={() => {
                setStatusFilter(tab.value);
                setPage(1);
              }}
              className={`min-h-10 px-4 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                active
                  ? "bg-[#0F2942] text-white border-[#0F2942] shadow-xs"
                  : "glass-surface text-[#435970] hover:border-[#0D6EFD] hover:bg-white/90"
              }`}
            >
              {t(tab.labelKey)}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadBookings} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck size={24} />}
          title={t("bookings.emptyTitle")}
          description={
            scope === "client"
              ? t("bookings.emptyClientDesc")
              : t("bookings.emptyProviderDesc")
          }
          action={
            scope === "client" ? (
              <Link to="/services" className="no-underline">
                <Button size="sm">{t("bookings.exploreVerifiedPros")}</Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3.5">
          {items.map((booking) => {
            const counterpartName =
              scope === "provider"
                ? booking.client_name
                : booking.provider_name;
            return (
              <Link
                key={booking.booking_id}
                to={`/bookings/${booking.booking_id}`}
                className="block rounded-2xl glass-surface hover:bg-white/92 hover:border-[#0D6EFD]/50 p-5 transition-all no-underline"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <Avatar
                      src={scope === "client" ? booking.provider_image : null}
                      name={counterpartName}
                      size="md"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-code text-xs font-semibold text-[#62778C]">
                          {booking.booking_code}
                        </span>
                        <BookingStatusBadge status={booking.status} />
                        {booking.status === "completed" &&
                          scope === "client" &&
                          !booking.has_review && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309]">
                              <Star size={12} className="fill-[#F59E0B] text-[#F59E0B]" />
                              {t("bookings.readyToReview")}
                            </span>
                          )}
                      </div>
                      <h2 className="text-base font-bold text-[#0F2942] truncate">
                        {booking.service_name}
                      </h2>
                      <p className="text-sm font-medium text-[#435970]">
                        {scope === "provider"
                          ? t("bookings.clientPrefix")
                          : t("bookings.providerPrefix")}
                        <strong className="text-[#0F2942]">
                          {counterpartName}
                        </strong>
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#62778C] pt-0.5">
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={13} />
                          {formatDateMy(booking.scheduled_date, language)}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums-strict">
                          <Clock size={13} />
                          {booking.scheduled_slot}
                        </span>
                        <span className="inline-flex items-center gap-1 truncate max-w-xs">
                          <MapPin size={13} />
                          {booking.service_address}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#EEF3F8]">
                    <span className="text-lg font-extrabold text-[#0F2942] tabular-nums-strict">
                      {formatRm(booking.quoted_price, language)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5ED7]">
                      {t("bookings.manage")} <ArrowRight size={14} />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </div>
      )}
    </main>
  );
};
