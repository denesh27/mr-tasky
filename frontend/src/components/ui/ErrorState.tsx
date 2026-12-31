import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { Button } from "./Button";

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title,
  message,
  onRetry,
}) => {
  const { t } = useLanguage();

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center text-center rounded-2xl border border-[#DC2626]/25 bg-[#FEF2F2]/75 backdrop-blur-md px-6 py-12"
    >
      <div className="w-12 h-12 rounded-2xl bg-[#FEF2F2] border border-[#DC2626]/20 text-[#DC2626] flex items-center justify-center mb-3.5">
        <AlertCircle size={22} />
      </div>
      <h3 className="text-base font-bold text-[#0F2942] mb-1">
        {title || t("common.errorSectionTitle")}
      </h3>
      <p className="text-sm text-[#435970] max-w-md mb-5">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw size={15} /> {t("common.retry")}
        </Button>
      )}
    </div>
  );
};
