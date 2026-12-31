import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { Button } from "../../components/ui/Button";

export const ProviderCtaBand: React.FC = () => {
  const { t } = useLanguage();

  return (
    <section className="container-wide pb-16 lg:pb-20">
      <div className="relative overflow-hidden rounded-3xl bg-[#0F2942] text-white p-8 sm:p-12 lg:p-14 shadow-[var(--shadow-lg)] border border-white/15">
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-20 w-96 h-96 rounded-full pointer-events-none"
          style={{
            background:
              "radial-gradient(circle, rgba(13, 110, 253, 0.32) 0%, rgba(13, 110, 253, 0) 70%)",
          }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-chip-dark text-xs font-semibold text-[#93C5FD]">
              <ShieldCheck size={15} /> {t("ctaBand.badge")}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              {t("ctaBand.title")}
            </h2>
            <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed">
              {t("ctaBand.body")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link to="/register?role=provider" className="no-underline">
              <Button variant="primary" size="lg">
                {t("ctaBand.joinProvider")} <ArrowRight size={17} />
              </Button>
            </Link>
            <Link to="/login" className="no-underline">
              <Button
                variant="outline"
                size="lg"
                className="glass-chip-dark text-white border-white/30 hover:bg-white/20 hover:text-white hover:border-white/50"
              >
                {t("ctaBand.tryDemo")}
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
