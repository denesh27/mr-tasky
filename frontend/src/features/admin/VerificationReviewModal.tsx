import React, { useEffect, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { api, getApiErrorMessage, resolveMediaUrl } from "../../lib/api";
import { formatDateMy } from "../../lib/format";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import type { VerificationRequestItem } from "../../types/models";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { SafeImage } from "../../components/ui/SafeImage";
import { Skeleton } from "../../components/ui/Skeleton";
import { Textarea } from "../../components/ui/Textarea";

interface VerificationReviewModalProps {
  request: VerificationRequestItem | null;
  onClose: () => void;
  onDecided: () => void;
}

export const VerificationReviewModal: React.FC<
  VerificationReviewModalProps
> = ({ request, onClose, onDecided }) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [remarks, setRemarks] = useState("");
  const [docsLoading, setDocsLoading] = useState(false);
  const [docUrls, setDocUrls] = useState<{
    front: string | null;
    back: string | null;
    selfie: string | null;
    portfolio: string[];
  }>({ front: null, back: null, selfie: null, portfolio: [] });
  const [zoomSrc, setZoomSrc] = useState<string | null>(null);
  const [deciding, setDeciding] = useState<"approved" | "rejected" | null>(
    null,
  );

  useEffect(() => {
    if (!request) return;
    setRemarks(request.admin_remarks || "");
    setDocsLoading(true);
    const createdObjectUrls: string[] = [];

    const loadSecureBlob = async (filename?: string | null) => {
      if (!filename) return null;
      const cleanName = filename.split(/[/\\]/).pop();
      if (!cleanName) return null;
      try {
        const res = await api.get<Blob>(
          `/api/verification/secure-image/${encodeURIComponent(cleanName)}`,
          { responseType: "blob" },
        );
        const objUrl = URL.createObjectURL(res.data);
        createdObjectUrls.push(objUrl);
        return objUrl;
      } catch {
        return null;
      }
    };

    let active = true;
    Promise.all([
      loadSecureBlob(request.id_front_path),
      loadSecureBlob(request.id_back_path),
      loadSecureBlob(request.id_selfie_path),
    ]).then(([front, back, selfie]) => {
      if (!active) return;
      let portfolio: string[] = [];
      if (Array.isArray(request.experience_photos)) {
        portfolio = request.experience_photos
          .map((p) => resolveMediaUrl(p))
          .filter((u): u is string => Boolean(u));
      } else if (typeof request.experience_photos === "string") {
        try {
          const parsed = JSON.parse(request.experience_photos);
          if (Array.isArray(parsed)) {
            portfolio = parsed
              .map((p) => resolveMediaUrl(String(p)))
              .filter((u): u is string => Boolean(u));
          }
        } catch {
          portfolio = [];
        }
      }
      setDocUrls({ front, back, selfie, portfolio });
      setDocsLoading(false);
    });

    return () => {
      active = false;
      createdObjectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [request]);

  if (!request) return null;

  const submitDecision = async (status: "approved" | "rejected") => {
    if (status === "rejected" && !remarks.trim()) {
      toast.error("Add feedback remarks explaining what needs to be fixed.");
      return;
    }
    setDeciding(status);
    try {
      await api.put(`/api/verification/admin/decide/${request.verification_id}`, {
        status,
        admin_remarks: remarks.trim(),
      });
      toast.success(
        status === "approved"
          ? `${request.full_name} approved as a verified provider.`
          : `Application rejected and feedback sent.`,
      );
      onDecided();
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Unable to record decision."));
    } finally {
      setDeciding(null);
    }
  };

  return (
    <>
      <Modal
        isOpen={Boolean(request)}
        onClose={onClose}
        title={request.full_name}
        subtitle={`Application #${request.verification_id} · Submitted ${formatDateMy(request.submitted_at)}`}
        size="xl"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Secure ID Documents + Portfolio */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <h3 className="text-sm font-bold text-[#0F2942] mb-2.5">
                Private MyKad &amp; Selfie Verification
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { label: "ID Front", src: docUrls.front },
                  { label: "ID Back", src: docUrls.back },
                  { label: "Selfie with ID", src: docUrls.selfie },
                ].map((doc) => (
                  <div
                    key={doc.label}
                    className="rounded-xl border border-[#D8E2EC] bg-[#F7F9FC] overflow-hidden"
                  >
                    <p className="px-3 py-1.5 text-[11px] font-semibold text-[#435970] border-b border-[#EEF3F8] bg-white">
                      {doc.label}
                    </p>
                    <div className="p-2">
                      {docsLoading ? (
                        <Skeleton className="h-28 w-full" />
                      ) : doc.src ? (
                        <button
                          type="button"
                          onClick={() => setZoomSrc(doc.src)}
                          className="w-full h-28 rounded-lg overflow-hidden bg-white cursor-zoom-in"
                        >
                          <img
                            src={doc.src}
                            alt={doc.label}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ) : (
                        <div className="h-28 flex items-center justify-center text-xs text-[#62778C]">
                          Not uploaded
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#0F2942] mb-2.5">
                Work Portfolio Samples ({docUrls.portfolio.length})
              </h3>
              {docUrls.portfolio.length === 0 ? (
                <p className="text-xs text-[#62778C]">
                  No portfolio photos attached.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2.5">
                  {docUrls.portfolio.map((src, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setZoomSrc(src)}
                      className="aspect-[4/3] rounded-xl overflow-hidden border border-[#D8E2EC] cursor-zoom-in"
                    >
                      <SafeImage
                        src={src}
                        alt={`Portfolio ${i + 1}`}
                        fallbackLabel="Unavailable"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Applicant Details & Decision Panel */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#F7F9FC] border border-[#D8E2EC] p-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#62778C]">
                    Status
                  </span>
                  <Badge
                    tone={
                      request.status === "approved"
                        ? "success"
                        : request.status === "rejected"
                          ? "danger"
                          : "warning"
                    }
                  >
                    {request.status}
                  </Badge>
                </div>
                <div>
                  <span className="text-xs text-[#62778C] block">Account</span>
                  <span className="font-semibold text-[#0F2942]">
                    {request.username} ({request.email})
                  </span>
                </div>
                {request.reviewed_by_name && (
                  <div>
                    <span className="text-xs text-[#62778C] block">
                      Last reviewed by
                    </span>
                    <span className="font-semibold text-[#0F2942]">
                      {request.reviewed_by_name} ·{" "}
                      {formatDateMy(request.reviewed_at)}
                    </span>
                  </div>
                )}
              </div>

              <Textarea
                label="Admin remarks"
                placeholder="Required when rejecting (e.g. 'MyKad glare obscures number'). Optional when approving."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                disabled={request.status !== "pending"}
                helperText={
                  request.status !== "pending"
                    ? "Remarks are locked once an application has been decided."
                    : undefined
                }
              />
            </div>

            {request.status === "pending" ? (
              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#EEF3F8]">
                <Button
                  variant="outline"
                  loading={deciding === "rejected"}
                  disabled={deciding !== null}
                  onClick={() => submitDecision("rejected")}
                  className="text-[#DC2626] border-[#DC2626]/35 hover:bg-[#FEF2F2]"
                >
                  <XCircle size={16} /> {t("admin.rejectBtn")}
                </Button>
                <Button
                  variant="primary"
                  loading={deciding === "approved"}
                  disabled={deciding !== null}
                  onClick={() => submitDecision("approved")}
                  className="bg-[#0F766E] hover:bg-[#115E59]"
                >
                  <CheckCircle2 size={16} /> {t("admin.approveProvider")}
                </Button>
              </div>
            ) : (
              <div className="rounded-xl bg-[#EEF3F8] border border-[#D8E2EC] px-4 py-3 text-xs font-semibold text-[#435970]">
                This application was already {request.status}. Historical KYC
                records are read-only to preserve audit integrity.
              </div>
            )}
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(zoomSrc)}
        onClose={() => setZoomSrc(null)}
        title="Document inspection"
        size="lg"
      >
        {zoomSrc && (
          <img
            src={zoomSrc}
            alt="Zoomed verification document"
            className="w-full max-h-[75dvh] object-contain rounded-xl bg-[#F7F9FC]"
          />
        )}
      </Modal>
    </>
  );
};
