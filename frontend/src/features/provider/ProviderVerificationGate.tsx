import React from "react";
import { useNavigate } from "react-router-dom";
import { Clock, ShieldAlert, XCircle, ArrowRight } from "lucide-react";
import type { VerificationStatusResponse } from "../../types/models";
import { useLanguage } from "../../context/LanguageContext";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";

export const ProviderVerificationGate: React.FC<{
  statusData: VerificationStatusResponse;
}> = ({ statusData }) => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const status = statusData.verification_status;

  if (status === "pending") {
    return (
      <div className="max-w-lg mx-auto my-12 rounded-3xl glass-surface-strong p-8 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center mx-auto">
          <Clock size={30} />
        </div>
        <Badge tone="warning">{t("provider.kycPendingBadge")}</Badge>
        <h1 className="text-2xl font-extrabold text-[#0F2942]">
          {t("provider.kycPendingTitle")}
        </h1>
        <p className="text-sm text-[#435970] leading-relaxed">
          {t("provider.kycPendingBody")}
        </p>
      </div>
    );
  }

  if (status === "rejected") {
    return (
      <div className="max-w-lg mx-auto my-12 rounded-3xl glass-surface-strong border-[#DC2626]/25 p-8 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto">
          <XCircle size={30} />
        </div>
        <h1 className="text-2xl font-extrabold text-[#0F2942]">
          {t("provider.kycRejectedTitle")}
        </h1>
        <div className="rounded-xl bg-[#FEF2F2] border border-[#DC2626]/20 p-4 text-left text-sm text-[#0F2942]">
          <p className="text-xs font-bold text-[#DC2626] mb-1">
            {t("provider.kycAdminFeedback")}
          </p>
          <p>
            {statusData.admin_remarks ||
              "Please ensure your MyKad front, back, selfie, and portfolio photos are sharp and legible."}
          </p>
        </div>
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          onClick={() => navigate("/provider-verify")}
        >
          {t("provider.kycResubmitBtn")} <ArrowRight size={16} />
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto my-12 rounded-3xl glass-surface-strong p-8 text-center space-y-5">
      <div className="w-16 h-16 rounded-2xl bg-[#EBF3FF] text-[#0D6EFD] flex items-center justify-center mx-auto">
        <ShieldAlert size={30} />
      </div>
      <h1 className="text-2xl font-extrabold text-[#0F2942]">
        {t("provider.kycUnverifiedTitle")}
      </h1>
      <p className="text-sm text-[#435970] leading-relaxed">
        {t("provider.kycUnverifiedBody")}
      </p>
      <Button
        variant="primary"
        size="lg"
        className="w-full"
        onClick={() => navigate("/provider-verify")}
      >
        {t("provider.kycStartBtn")} <ArrowRight size={16} />
      </Button>
    </div>
  );
};
