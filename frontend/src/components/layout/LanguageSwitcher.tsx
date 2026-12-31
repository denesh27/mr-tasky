import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { LANGUAGE_OPTIONS, type Language } from "../../i18n/types";

interface LanguageSwitcherProps {
  overDarkHero?: boolean;
  align?: "left" | "right";
  direction?: "down" | "up";
  className?: string;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  overDarkHero = false,
  align = "right",
  direction = "down",
  className = "",
}) => {
  const { language, languageMeta, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleChoose = (code: Language) => {
    setLanguage(code);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("common.selectLanguage")}
        className={`inline-flex items-center justify-center gap-1.5 min-h-11 px-3 rounded-xl border text-xs font-bold tracking-wide transition-colors cursor-pointer select-none ${
          overDarkHero
            ? "border-white/25 bg-white/10 hover:bg-white/20 text-white"
            : "border-[#D8E2EC] bg-white/75 hover:bg-white text-[#0F2942] dark:border-white/15 dark:bg-white/8 dark:hover:bg-white/15 dark:text-[#F1F6FC]"
        }`}
      >
        <Globe size={15} aria-hidden="true" className="shrink-0" />
        <span>{languageMeta.shortLabel}</span>
        <ChevronDown
          size={13}
          aria-hidden="true"
          className={`transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t("common.language")}
          className={`absolute ${
            align === "left" ? "left-0" : "right-0"
          } ${
            direction === "up" ? "bottom-full mb-2" : "mt-2"
          } w-44 glass-surface-strong rounded-2xl p-1.5 z-[680]`}
        >
          {LANGUAGE_OPTIONS.map((opt) => {
            const active = opt.code === language;
            return (
              <button
                key={opt.code}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => handleChoose(opt.code)}
                className={`w-full min-h-10 px-3 rounded-xl flex items-center justify-between gap-2 text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#EBF3FF] text-[#0B5ED7]"
                    : "text-[#0F2942] hover:bg-white/80"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="font-mono-code text-[11px] font-bold opacity-75 w-7 text-left">
                    {opt.shortLabel}
                  </span>
                  <span>{opt.nativeLabel}</span>
                </span>
                {active && <Check size={15} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
