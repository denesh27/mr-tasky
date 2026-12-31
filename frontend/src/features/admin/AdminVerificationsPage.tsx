import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock, Eye } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { formatDateMy } from "../../lib/format";
import { useLanguage, type TranslationKey } from "../../context/LanguageContext";
import type { VerificationRequestItem } from "../../types/models";
import { PageMeta } from "../../components/layout/PageMeta";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { Skeleton } from "../../components/ui/Skeleton";
import { VerificationReviewModal } from "./VerificationReviewModal";

type FilterStatus = "pending" | "approved" | "rejected" | "all";

export const AdminVerificationsPage: React.FC = () => {
  const { language, t } = useLanguage();
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("pending");
  const [requests, setRequests] = useState<VerificationRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<VerificationRequestItem | null>(
    null,
  );

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<VerificationRequestItem[]>(
        "/api/verification/admin/requests",
        { params: { status: statusFilter } },
      );
      setRequests(res.data);
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Unable to load KYC verification queue."),
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  return (
    <div className="space-y-6">
      <PageMeta title="KYC Verification Console" />

      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
          {t("admin.kycTitle")}
        </h1>
        <p className="text-sm text-[#435970] mt-1">{t("admin.kycSubtitle")}</p>
      </div>

      <div
        role="tablist"
        aria-label="Filter verification applications"
        className="flex flex-wrap gap-2"
      >
        {(
          [
            { value: "pending", labelKey: "admin.tabPending" },
            { value: "approved", labelKey: "admin.tabApproved" },
            { value: "rejected", labelKey: "admin.tabRejected" },
            { value: "all", labelKey: "admin.tabAllHistory" },
          ] as Array<{ value: FilterStatus; labelKey: TranslationKey }>
        ).map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStatusFilter(tab.value)}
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

      <div className="rounded-2xl glass-surface overflow-hidden">
        {loading ? (
          <div className="p-5 space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : error ? (
          <div className="p-6">
            <ErrorState message={error} onRetry={loadRequests} />
          </div>
        ) : requests.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<CheckCircle2 size={24} />}
              title={t("admin.queueClearTitle")}
              description={`No ${statusFilter === "all" ? "" : statusFilter} verification requests found right now.`}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F7F9FC] border-b border-[#EEF3F8] text-xs font-semibold text-[#62778C]">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">{t("admin.colApplicant")}</th>
                  <th className="py-3 px-4">{t("admin.colSubmitted")}</th>
                  <th className="py-3 px-4">{t("admin.colStatus")}</th>
                  <th className="py-3 px-4 text-right">{t("admin.colAction")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F8]">
                {requests.map((req) => (
                  <tr key={req.verification_id} className="hover:bg-[#F7F9FC]">
                    <td className="py-3.5 px-4 font-mono-code text-xs font-semibold text-[#62778C]">
                      #{req.verification_id}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-[#0F2942]">{req.full_name}</p>
                      <p className="text-xs text-[#62778C]">{req.email}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#435970] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock size={13} />{" "}
                        {formatDateMy(req.submitted_at, language)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge
                        tone={
                          req.status === "approved"
                            ? "success"
                            : req.status === "rejected"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {req.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Button
                        size="sm"
                        variant={req.status === "pending" ? "primary" : "outline"}
                        onClick={() => setSelected(req)}
                      >
                        <Eye size={14} /> {t("admin.reviewBtn")}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <VerificationReviewModal
        request={selected}
        onClose={() => setSelected(null)}
        onDecided={loadRequests}
      />
    </div>
  );
};
