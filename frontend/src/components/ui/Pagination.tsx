import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { Button } from "./Button";

export interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  page,
  totalPages,
  onPageChange,
}) => {
  const { t } = useLanguage();
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-between gap-4 pt-6"
    >
      <p className="text-sm font-medium text-[#435970] tabular-nums-strict">
        {t("common.pageOf", { page, total: totalPages })}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          disabledReason={t("common.firstPageReason")}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={16} /> {t("common.previous")}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          disabledReason={t("common.lastPageReason")}
          onClick={() => onPageChange(page + 1)}
        >
          {t("common.next")} <ChevronRight size={16} />
        </Button>
      </div>
    </nav>
  );
};
