export type Language = "en" | "ms" | "zh";

export interface LanguageOption {
  code: Language;
  shortLabel: string;
  nativeLabel: string;
  htmlLang: string;
  locale: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: "en",
    shortLabel: "EN",
    nativeLabel: "English",
    htmlLang: "en",
    locale: "en-MY",
  },
  {
    code: "ms",
    shortLabel: "BM",
    nativeLabel: "Bahasa Melayu",
    htmlLang: "ms",
    locale: "ms-MY",
  },
  {
    code: "zh",
    shortLabel: "中文",
    nativeLabel: "简体中文",
    htmlLang: "zh-Hans",
    locale: "zh-CN",
  },
];

export const LANGUAGE_MAP: Record<Language, LanguageOption> = {
  en: LANGUAGE_OPTIONS[0],
  ms: LANGUAGE_OPTIONS[1],
  zh: LANGUAGE_OPTIONS[2],
};
