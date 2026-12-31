import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { PageMeta } from "../../components/layout/PageMeta";
import { Button } from "../../components/ui/Button";

export const NotFoundPage: React.FC = () => {
  const { t } = useLanguage();

  return (
    <main className="min-h-[calc(100svh-68px)] px-4 py-16 flex items-center justify-center">
      <PageMeta title={t("system.notFoundTitle")} />
      <div className="max-w-md w-full glass-surface-strong rounded-3xl p-8 text-center space-y-4">
        <p className="font-mono-code text-xs font-semibold px-3 py-1 rounded-full bg-[#EEF3F8] text-[#0F2942] inline-block">
          404
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
          {t("system.notFoundTitle")}
        </h1>
        <p className="text-sm text-[#435970] leading-relaxed">
          {t("system.notFoundBody")}
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-2.5 pt-2">
          <Link to="/" className="no-underline">
            <Button variant="outline" className="w-full sm:w-auto">
              <ArrowLeft size={16} /> {t("system.backHome")}
            </Button>
          </Link>
          <Link to="/services" className="no-underline">
            <Button variant="primary" className="w-full sm:w-auto">
              <Compass size={16} /> {t("system.exploreServices")}
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
};
