import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  MapPin,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { useLanguage, type TranslationKey } from "../../context/LanguageContext";
import { formatRm } from "../../lib/format";
import { Avatar } from "../../components/ui/Avatar";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { StarRating } from "../../components/ui/StarRating";
import { Textarea } from "../../components/ui/Textarea";

interface TriageProvider {
  profile_id: number;
  name: string;
  location: string | null;
  profile_image: string | null;
  avg_rating: number;
  review_count: number;
  response_time_mins: number;
  starting_price: number | null;
}

interface TriageResult {
  diagnosis_key: string;
  urgency: "standard" | "priority" | "urgent";
  estimated_min_rm: number;
  estimated_max_rm: number;
  photo_reviewed: boolean;
  category: {
    categoryid: string;
    categoryname: string;
    description: string | null;
    icon_name: string | null;
  } | null;
  matched_providers: TriageProvider[];
}

interface IssueTriageModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const IssueTriageModal: React.FC<IssueTriageModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { language, t, localizeCategory } = useLanguage();
  const [description, setDescription] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<TriageResult | null>(null);

  const examples = [
    t("triage.example1"),
    t("triage.example2"),
    t("triage.example3"),
    t("triage.example4"),
  ];

  const handleAnalyze = async (e?: React.FormEvent, overrideText?: string) => {
    e?.preventDefault();
    const text = (overrideText ?? description).trim();
    if (text.length < 4) {
      setError("Enter a brief description of the issue first.");
      return;
    }

    setError("");
    setLoading(true);
    try {
      const res = await api.post<TriageResult>("/api/triage/analyze", {
        description: text,
        has_photo: Boolean(photoPreview),
      });
      setResult(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to analyze issue right now."));
    } finally {
      setLoading(false);
    }
  };

  const urgencyBadge = (u: TriageResult["urgency"]) => {
    if (u === "urgent") {
      return (
        <Badge tone="danger">
          <AlertTriangle size={12} /> {t("triage.urgencyUrgent")}
        </Badge>
      );
    }
    if (u === "priority") {
      return <Badge tone="warning">{t("triage.urgencyPriority")}</Badge>;
    }
    return <Badge tone="success">{t("triage.urgencyStandard")}</Badge>;
  };

  const adviceKey = result
    ? (`triage.advice_${result.diagnosis_key}` as TranslationKey)
    : ("triage.advice_handyman" as TranslationKey);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("triage.modalTitle")}
      subtitle={t("triage.modalSubtitle")}
      size="lg"
    >
      <div className="space-y-5">
        <form onSubmit={handleAnalyze} className="space-y-4">
          <Textarea
            label={t("triage.inputLabel")}
            placeholder={t("triage.inputPlaceholder")}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            error={error}
            required
          />

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#62778C]">
              {t("triage.quickExamples")}
            </span>
            {examples.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => {
                  setDescription(ex);
                  void handleAnalyze(undefined, ex);
                }}
                className="min-h-8 px-3 rounded-full bg-[#EEF3F8] hover:bg-[#EBF3FF] border border-[#D8E2EC] text-xs font-semibold text-[#0F2942] transition-colors cursor-pointer"
              >
                {ex}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-3">
              <label className="min-h-10 px-3.5 rounded-xl border border-[#D8E2EC] bg-[#F7F9FC] hover:border-[#0D6EFD] text-xs font-semibold text-[#0F2942] inline-flex items-center gap-2 cursor-pointer">
                <Camera size={15} className="text-[#0D6EFD]" />
                <span>
                  {photoPreview
                    ? t("triage.photoAttached")
                    : t("triage.photoChoose")}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setPhotoPreview(URL.createObjectURL(f));
                  }}
                />
              </label>

              {photoPreview && (
                <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-[#D8E2EC]">
                  <img
                    src={photoPreview}
                    alt="Attached issue preview"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    aria-label="Remove photo"
                    onClick={() => setPhotoPreview(null)}
                    className="absolute inset-0 bg-black/50 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                </div>
              )}
            </div>

            <Button type="submit" loading={loading}>
              <Sparkles size={15} /> {t("triage.analyzeBtn")}
            </Button>
          </div>
        </form>

        {result && (
          <div className="rounded-2xl glass-surface p-5 space-y-5 border border-[#0D6EFD]/30">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#F7F9FC] border border-[#D8E2EC] p-3.5">
                <span className="text-[11px] font-semibold text-[#62778C] block">
                  {t("triage.resultCategory")}
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#0F2942] mt-1">
                  <Wrench size={14} className="text-[#0D6EFD]" />
                  {result.category
                    ? localizeCategory(result.category).name
                    : result.diagnosis_key}
                </span>
              </div>

              <div className="rounded-xl bg-[#F7F9FC] border border-[#D8E2EC] p-3.5">
                <span className="text-[11px] font-semibold text-[#62778C] block">
                  {t("triage.resultPriceRange")}
                </span>
                <span className="text-base font-extrabold text-[#0B5ED7] tabular-nums-strict mt-1 block">
                  {formatRm(result.estimated_min_rm, language)} –{" "}
                  {formatRm(result.estimated_max_rm, language)}
                </span>
              </div>

              <div className="rounded-xl bg-[#F7F9FC] border border-[#D8E2EC] p-3.5">
                <span className="text-[11px] font-semibold text-[#62778C] block mb-1.5">
                  {t("triage.resultUrgency")}
                </span>
                {urgencyBadge(result.urgency)}
              </div>
            </div>

            <div className="rounded-xl bg-[#EBF3FF]/70 border border-[#0D6EFD]/20 p-4">
              <p className="text-xs font-bold text-[#0F2942] mb-1">
                {t("triage.adviceHeading")}
              </p>
              <p className="text-xs sm:text-sm text-[#435970] leading-relaxed">
                {t(adviceKey)}
              </p>
            </div>

            {result.matched_providers.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-[#0F2942]">
                  {t("triage.matchedProsHeading")}
                </p>
                <div className="space-y-2">
                  {result.matched_providers.map((p) => (
                    <div
                      key={p.profile_id}
                      className="rounded-xl bg-white border border-[#D8E2EC] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar
                          src={p.profile_image}
                          name={p.name}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-bold text-[#0F2942] truncate">
                              {p.name}
                            </p>
                            <CheckCircle2
                              size={13}
                              className="text-[#0F766E] shrink-0"
                            />
                          </div>
                          <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#62778C] mt-0.5">
                            <span className="inline-flex items-center gap-1">
                              <MapPin size={11} />{" "}
                              {p.location || t("common.klangValley")}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock size={11} />{" "}
                              {t("explorer.replyShort", {
                                mins: p.response_time_mins,
                              })}
                            </span>
                            <StarRating
                              rating={p.avg_rating}
                              reviewCount={p.review_count}
                              size={12}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-sm font-extrabold text-[#0F2942] tabular-nums-strict">
                          {formatRm(p.starting_price, language)}
                        </span>
                        <Link
                          to={`/providers/${p.profile_id}`}
                          onClick={onClose}
                          className="no-underline"
                        >
                          <Button size="sm">{t("explorer.viewAndBook")}</Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.category && (
              <div className="flex justify-end">
                <Link
                  to={`/services/${result.category.categoryid}`}
                  onClick={onClose}
                  className="no-underline"
                >
                  <Button variant="outline" size="sm">
                    {t("triage.exploreCategoryBtn")} <ArrowRight size={14} />
                  </Button>
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
