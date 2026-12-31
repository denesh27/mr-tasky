import React, { useRef } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";

interface ThemeToggleProps {
  overDarkHero?: boolean;
  showLabel?: boolean;
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  overDarkHero = false,
  showLabel = false,
  className = "",
}) => {
  const { isDark, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const btnRef = useRef<HTMLButtonElement>(null);

  const ariaLabel = isDark
    ? t("common.switchToLight")
    : t("common.switchToDark");

  const handleClick = () => {
    toggleTheme(btnRef.current);
  };

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={handleClick}
      aria-label={ariaLabel}
      aria-pressed={isDark}
      title={ariaLabel}
      className={`group relative inline-flex items-center justify-center gap-2 min-w-11 min-h-11 ${
        showLabel ? "px-3.5" : "px-2.5"
      } rounded-xl border text-sm font-semibold transition-all duration-200 cursor-pointer select-none ${
        overDarkHero
          ? "border-white/25 bg-white/10 hover:bg-white/20 text-white"
          : "border-[#D8E2EC] bg-white/75 hover:bg-white text-[#0F2942] dark:border-white/15 dark:bg-white/8 dark:hover:bg-white/15 dark:text-[#F1F6FC]"
      } ${className}`}
    >
      <span className="relative w-[18px] h-[18px] flex items-center justify-center">
        <Sun
          size={18}
          aria-hidden="true"
          className={`absolute transition-all duration-300 ${
            isDark
              ? "opacity-100 rotate-0 scale-100 text-[#FBBF24]"
              : "opacity-0 -rotate-90 scale-50"
          }`}
        />
        <Moon
          size={18}
          aria-hidden="true"
          className={`absolute transition-all duration-300 ${
            isDark
              ? "opacity-0 rotate-90 scale-50"
              : "opacity-100 rotate-0 scale-100"
          }`}
        />
      </span>
      {showLabel && (
        <span className="text-xs font-semibold">
          {isDark ? t("common.lightMode") : t("common.darkMode")}
        </span>
      )}
    </button>
  );
};
