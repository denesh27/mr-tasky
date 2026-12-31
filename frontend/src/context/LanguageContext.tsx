import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { en, type TranslationDict } from "../i18n/en";
import { ms } from "../i18n/ms";
import { zh } from "../i18n/zh";
import { getLocalizedCategory } from "../i18n/categories";
import {
  LANGUAGE_MAP,
  type Language,
  type LanguageOption,
} from "../i18n/types";

type NestedKeyOf<T> = {
  [K in keyof T & string]: T[K] extends string
    ? K
    : `${K}.${NestedKeyOf<T[K]>}`;
}[keyof T & string];

export type TranslationKey = NestedKeyOf<TranslationDict>;

const DICTS: Record<Language, TranslationDict> = { en, ms, zh };
const STORAGE_KEY = "mrtasky_lang";

const resolveKey = (dict: TranslationDict, key: string): string => {
  const parts = key.split(".");
  let current: unknown = dict;
  for (const part of parts) {
    if (current && typeof current === "object" && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }
  return typeof current === "string" ? current : key;
};

const interpolate = (
  template: string,
  vars?: Record<string, string | number>,
): string => {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, token: string) =>
    token in vars ? String(vars[token]) : match,
  );
};

const applyLangToDom = (lang: Language) => {
  if (typeof document !== "undefined") {
    document.documentElement.lang = LANGUAGE_MAP[lang].htmlLang;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Ignore storage issues
  }
};

const readInitialLanguage = (): Language => {
  if (typeof window !== "undefined") {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === "en" || stored === "ms" || stored === "zh") {
        return stored;
      }
    } catch {
      // Ignore
    }
  }
  return "en";
};

interface LanguageContextValue {
  language: Language;
  languageMeta: LanguageOption;
  setLanguage: (next: Language) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  localizeCategory: (cat: {
    categoryname: string;
    description?: string | null;
  }) => { name: string; description: string };
}

const createFallbackTranslate =
  (lang: Language) =>
  (key: TranslationKey, vars?: Record<string, string | number>) =>
    interpolate(resolveKey(DICTS[lang], key), vars);

const defaultContextValue: LanguageContextValue = {
  language: "en",
  languageMeta: LANGUAGE_MAP.en,
  setLanguage: (next) => applyLangToDom(next),
  t: createFallbackTranslate("en"),
  localizeCategory: (cat) => getLocalizedCategory(cat, "en"),
};

const LanguageContext =
  createContext<LanguageContextValue>(defaultContextValue);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [language, setLanguageState] = useState<Language>(readInitialLanguage);

  useEffect(() => {
    applyLangToDom(language);
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    applyLangToDom(next);
  }, []);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) =>
      interpolate(resolveKey(DICTS[language], key), vars),
    [language],
  );

  const localizeCategory = useCallback(
    (cat: { categoryname: string; description?: string | null }) =>
      getLocalizedCategory(cat, language),
    [language],
  );

  const value = useMemo(
    () => ({
      language,
      languageMeta: LANGUAGE_MAP[language],
      setLanguage,
      t,
      localizeCategory,
    }),
    [language, setLanguage, t, localizeCategory],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
