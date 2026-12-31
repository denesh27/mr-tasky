import React, { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { formatDateMy, formatRm } from "../../lib/format";
import { useLanguage } from "../../context/LanguageContext";
import type { BookingStatus, PaginatedResponse } from "../../types/models";
import { PageMeta } from "../../components/layout/PageMeta";
import { Badge } from "../../components/ui/Badge";
import { ErrorState } from "../../components/ui/ErrorState";
import { Pagination } from "../../components/ui/Pagination";
import { Select } from "../../components/ui/Select";
import { Skeleton } from "../../components/ui/Skeleton";
import { BookingStatusBadge } from "../bookings/BookingStatusBadge";

interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  role: string;
  verification_status: string;
  location: string | null;
  avg_rating: number | null;
  review_count: number | null;
  created_at: string;
}

interface AdminBookingRow {
  booking_id: number;
  booking_code: string;
  service_name: string;
  quoted_price: number;
  scheduled_date: string;
  scheduled_slot: string;
  status: BookingStatus;
  client_name: string;
  provider_name: string;
}

export const AdminUsersPage: React.FC = () => {
  const { language, t } = useLanguage();
  const [tab, setTab] = useState<"users" | "bookings">("users");
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(1);

  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [bookings, setBookings] = useState<AdminBookingRow[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (tab === "users") {
        const res = await api.get<PaginatedResponse<AdminUserRow>>(
          "/api/admin/users",
          {
            params: {
              q: q.trim() || undefined,
              role: roleFilter || undefined,
              page,
              limit: 15,
            },
          },
        );
        setUsers(res.data.items);
        setTotalPages(res.data.totalPages);
      } else {
        const res = await api.get<PaginatedResponse<AdminBookingRow>>(
          "/api/admin/bookings",
          {
            params: {
              q: q.trim() || undefined,
              page,
              limit: 15,
            },
          },
        );
        setBookings(res.data.items);
        setTotalPages(res.data.totalPages);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load directory records."));
    } finally {
      setLoading(false);
    }
  }, [tab, q, roleFilter, page]);

  useEffect(() => {
    const timer = window.setTimeout(loadData, 200);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  return (
    <div className="space-y-6">
      <PageMeta title="Users & Bookings Oversight" />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
            {t("admin.usersTitle")}
          </h1>
          <p className="text-sm text-[#435970] mt-1">
            {t("admin.usersSubtitle")}
          </p>
        </div>

        <div className="inline-flex rounded-xl glass-surface p-1 self-start">
          <button
            type="button"
            onClick={() => {
              setTab("users");
              setPage(1);
            }}
            className={`min-h-9 px-4 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === "users"
                ? "bg-white text-[#0F2942] shadow-xs"
                : "text-[#435970]"
            }`}
          >
            {t("admin.tabAccounts")}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("bookings");
              setPage(1);
            }}
            className={`min-h-9 px-4 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === "bookings"
                ? "bg-white text-[#0F2942] shadow-xs"
                : "text-[#435970]"
            }`}
          >
            {t("admin.tabAllBookings")}
          </button>
        </div>
      </div>

      <div className="rounded-2xl glass-surface overflow-hidden">
        <div className="p-4 border-b border-[#D8E2EC]/70 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#62778C]"
            />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder={
                tab === "users"
                  ? t("admin.searchUsersPlaceholder")
                  : t("admin.searchBookingsPlaceholder")
              }
              className="w-full min-h-11 pl-9 pr-3.5 rounded-xl border border-[#D8E2EC] bg-[#F7F9FC] focus:bg-white focus:border-[#0D6EFD] text-sm text-[#0F2942]"
            />
          </div>

          {tab === "users" && (
            <div className="w-full sm:w-44">
              <Select
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: "", label: t("admin.allRoles") },
                  { value: "user", label: t("admin.roleClients") },
                  { value: "provider", label: t("admin.roleProviders") },
                  { value: "admin", label: t("admin.roleAdmins") },
                ]}
              />
            </div>
          )}
        </div>

        {loading ? (
          <div className="p-5 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : error ? (
          <div className="p-6">
            <ErrorState message={error} onRetry={loadData} />
          </div>
        ) : tab === "users" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F7F9FC] border-b border-[#EEF3F8] text-xs font-semibold text-[#62778C]">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Name &amp; Email</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Verification</th>
                  <th className="py-3 px-4">Area</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F8]">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F7F9FC]">
                    <td className="py-3 px-4 font-mono-code text-xs text-[#62778C]">
                      #{u.id}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#0F2942]">{u.name}</p>
                      <p className="text-xs text-[#62778C]">{u.email}</p>
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        tone={
                          u.role === "admin"
                            ? "navy"
                            : u.role === "provider"
                              ? "blue"
                              : "neutral"
                        }
                      >
                        {u.role}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        tone={
                          u.verification_status === "approved"
                            ? "success"
                            : u.verification_status === "pending"
                              ? "warning"
                              : u.verification_status === "rejected"
                                ? "danger"
                                : "neutral"
                        }
                      >
                        {u.verification_status || "unverified"}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#435970]">
                      {u.location || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F7F9FC] border-b border-[#EEF3F8] text-xs font-semibold text-[#62778C]">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Client / Provider</th>
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 px-4 text-right">Quote</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F8]">
                {bookings.map((b) => (
                  <tr key={b.booking_id} className="hover:bg-[#F7F9FC]">
                    <td className="py-3 px-4 font-mono-code text-xs font-semibold text-[#0F2942]">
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
                      {formatDateMy(b.scheduled_date, language)} ·{" "}
                      {b.scheduled_slot}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-[#0F2942] tabular-nums-strict">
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
        )}

        <div className="px-5 pb-5">
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </div>
      </div>
    </div>
  );
};
