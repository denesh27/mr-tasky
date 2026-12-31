import React from "react";
import { CalendarClock, Search, Star } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";

export const HowItWorks: React.FC = () => {
  const { t } = useLanguage();

  const sequence = [
    {
      step: "1",
      icon: Search,
      title: t("howItWorks.step1Title"),
      desc: t("howItWorks.step1Desc"),
    },
    {
      step: "2",
      icon: CalendarClock,
      title: t("howItWorks.step2Title"),
      desc: t("howItWorks.step2Desc"),
    },
    {
      step: "3",
      icon: Star,
      title: t("howItWorks.step3Title"),
      desc: t("howItWorks.step3Desc"),
    },
  ];

  return (
    <section className="container-wide py-16 lg:py-20">
      <div className="max-w-2xl mb-10">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
          {t("howItWorks.title")}
        </h2>
        <p className="text-[15px] text-[#435970] mt-2 leading-relaxed">
          {t("howItWorks.subtitle")}
        </p>
      </div>

      <ol className="grid grid-cols-1 md:grid-cols-3 gap-6 list-none p-0 m-0">
        {sequence.map(({ step, icon: Icon, title, desc }) => (
          <li
            key={step}
            className="rounded-2xl glass-surface p-6 sm:p-7 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-xl bg-[#EBF3FF]/90 border border-[#0D6EFD]/20 text-[#0B5ED7] flex items-center justify-center">
                <Icon size={21} />
              </div>
              <span className="font-mono-code text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#EEF3F8] text-[#0F2942]">
                {t("howItWorks.stepLabel", { step })}
              </span>
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#0F2942] mb-1.5">
                {title}
              </h3>
              <p className="text-sm text-[#435970] leading-relaxed">{desc}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
};
