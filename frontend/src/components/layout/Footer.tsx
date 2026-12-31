import React from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, MapPin } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { BrandMark } from "./BrandMark";

export const Footer: React.FC = () => {
  const { t } = useLanguage();

  return (
    <footer className="bg-[#0B1E33] dark:bg-[#050D19] text-white border-t border-white/10">
      <div className="container-wide py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/10">
          <div className="md:col-span-5 space-y-3">
            <BrandMark inverted />
            <p className="text-sm text-[#CBD5E1] max-w-md leading-relaxed">
              {t("footer.tagline")}
            </p>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#93C5FD]">
              <MapPin size={14} /> {t("footer.region")}
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-sm font-bold text-white">
              {t("footer.marketplaceHeading")}
            </h3>
            <ul className="space-y-2 text-sm text-[#CBD5E1] list-none p-0 m-0">
              <li>
                <Link
                  to="/services"
                  className="hover:text-white transition-colors"
                >
                  {t("footer.exploreAll")}
                </Link>
              </li>
              <li>
                <Link
                  to="/register"
                  className="hover:text-white transition-colors"
                >
                  {t("footer.joinProvider")}
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  className="hover:text-white transition-colors"
                >
                  {t("footer.demoLogin")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <h3 className="text-sm font-bold text-white">
              {t("footer.trustHeading")}
            </h3>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              {t("footer.trustBody")}
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass-chip-dark text-xs font-semibold text-white">
              <ShieldCheck size={14} className="text-[#5EEAD4]" />{" "}
              {t("footer.showcaseBadge")}
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#94A3B8]">
          <p>{t("footer.copyright", { year: new Date().getFullYear() })}</p>
          <p>{t("footer.techStack")}</p>
        </div>
      </div>
    </footer>
  );
};
