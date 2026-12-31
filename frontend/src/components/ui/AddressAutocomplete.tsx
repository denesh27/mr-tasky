import React, { useEffect, useId, useRef, useState } from "react";
import { Crosshair, Loader2, MapPin } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { api } from "../../lib/api";

export interface AddressSuggestion {
  primary: string;
  secondary: string;
  label: string;
  lat: number;
  lng: number;
}

export interface AddressAutocompleteProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  onSelectSuggestion?: (suggestion: AddressSuggestion) => void;
  placeholder?: string;
  helperText?: string;
  error?: string;
  required?: boolean;
  allowLocate?: boolean;
  id?: string;
}

export const AddressAutocomplete: React.FC<AddressAutocompleteProps> = ({
  label,
  value,
  onChange,
  onSelectSuggestion,
  placeholder,
  helperText,
  error,
  required,
  allowLocate = true,
  id,
}) => {
  const { t } = useLanguage();
  const resolvedPlaceholder =
    placeholder ?? t("addressAutocomplete.defaultPlaceholder");
  const generatedId = useId();
  const inputId = id || generatedId;
  const listboxId = `${inputId}-suggestions`;
  const feedbackId = `${inputId}-feedback`;

  const containerRef = useRef<HTMLDivElement>(null);
  const skipNextFetchRef = useRef(false);

  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState("");
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  useEffect(() => {
    const trimmed = value.trim();
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }

    if (trimmed.length < 3 || !isOpen) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get<{ suggestions: AddressSuggestion[] }>(
          "/api/geocode/suggest",
          {
            params: { q: trimmed },
            signal: controller.signal,
          },
        );
        setSuggestions(res.data.suggestions || []);
        setActiveIndex(-1);
      } catch {
        if (!controller.signal.aborted) {
          setSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value, isOpen]);

  const handleSelect = (item: AddressSuggestion) => {
    skipNextFetchRef.current = true;
    onChange(item.label);
    onSelectSuggestion?.(item);
    setSuggestions([]);
    setIsOpen(false);
    setActiveIndex(-1);
    setLocateError("");
  };

  const handleLocateMe = () => {
    setLocateError("");
    if (!navigator.geolocation) {
      setLocateError(t("addressAutocomplete.geoUnsupported"));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await api.get<{ suggestion: AddressSuggestion | null }>(
            "/api/geocode/reverse",
            {
              params: {
                lat: pos.coords.latitude,
                lng: pos.coords.longitude,
              },
            },
          );
          if (res.data.suggestion) {
            handleSelect(res.data.suggestion);
          } else {
            setLocateError(t("addressAutocomplete.geoNoMatch"));
          }
        } catch {
          setLocateError(t("addressAutocomplete.geoLookupFail"));
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setLocateError(t("addressAutocomplete.geoDenied"));
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 },
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || suggestions.length === 0) {
      if (e.key === "Escape") setIsOpen(false);
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : 0,
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev > 0 ? prev - 1 : suggestions.length - 1,
      );
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      handleSelect(suggestions[activeIndex]);
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  const showDropdown =
    isOpen &&
    value.trim().length >= 3 &&
    (loading || suggestions.length > 0);

  const displayedError = error || locateError;

  return (
    <div ref={containerRef} className="w-full relative">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-[13px] font-semibold text-[#0F2942] mb-1.5"
        >
          {label}
          {required && (
            <span className="text-[#DC2626] ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#62778C]">
          {loading ? (
            <Loader2 size={16} className="animate-spin text-[#0D6EFD]" />
          ) : (
            <MapPin size={16} />
          )}
        </span>

        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
          }
          aria-invalid={displayedError ? "true" : undefined}
          aria-describedby={displayedError || helperText ? feedbackId : undefined}
          autoComplete="off"
          required={required}
          placeholder={resolvedPlaceholder}
          value={value}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setLocateError("");
            setIsOpen(true);
            onChange(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          className={`w-full min-h-11 rounded-xl border bg-white text-[15px] font-medium text-[#0F2942] placeholder:text-[#62778C] transition-colors pl-10 ${
            allowLocate ? "pr-12" : "pr-3.5"
          } ${
            displayedError
              ? "border-[#DC2626] focus:border-[#DC2626] bg-[#FEF2F2]/30"
              : "border-[#D8E2EC] hover:border-[#B8C7D8] focus:border-[#0D6EFD]"
          }`}
        />

        {allowLocate && (
          <button
            type="button"
            aria-label={t("addressAutocomplete.detectCurrentAddress")}
            title={t("addressAutocomplete.useCurrentLocation")}
            disabled={locating}
            onClick={handleLocateMe}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-9 min-h-9 rounded-lg flex items-center justify-center text-[#0B5ED7] hover:bg-[#EBF3FF] transition-colors cursor-pointer disabled:opacity-50"
          >
            {locating ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Crosshair size={16} />
            )}
          </button>
        )}
      </div>

      {showDropdown && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={t("addressAutocomplete.recommendedAria")}
          className="absolute left-0 right-0 mt-1.5 z-[750] max-h-64 overflow-y-auto rounded-2xl glass-surface-strong p-1.5 list-none m-0"
        >
          {loading && suggestions.length === 0 ? (
            <li className="px-3.5 py-3 text-xs font-medium text-[#62778C] flex items-center gap-2">
              <Loader2 size={14} className="animate-spin text-[#0D6EFD]" />
              {t("addressAutocomplete.searching")}
            </li>
          ) : (
            suggestions.map((item, idx) => {
              const highlighted = idx === activeIndex;
              return (
                <li
                  key={`${item.label}-${idx}`}
                  id={`${listboxId}-opt-${idx}`}
                  role="option"
                  aria-selected={highlighted}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(item);
                  }}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`min-h-11 px-3 py-2.5 rounded-xl flex items-start gap-2.5 cursor-pointer transition-colors ${
                    highlighted
                      ? "bg-[#EBF3FF] text-[#0F2942]"
                      : "hover:bg-[#F7F9FC] text-[#0F2942]"
                  }`}
                >
                  <MapPin
                    size={15}
                    className={`shrink-0 mt-0.5 ${
                      highlighted ? "text-[#0D6EFD]" : "text-[#62778C]"
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F2942] leading-snug truncate">
                      {item.primary}
                    </p>
                    {item.secondary && (
                      <p className="text-xs text-[#62778C] leading-snug truncate mt-0.5">
                        {item.secondary}
                      </p>
                    )}
                  </div>
                </li>
              );
            })
          )}
        </ul>
      )}

      {displayedError ? (
        <p id={feedbackId} className="mt-1.5 text-xs font-medium text-[#DC2626]">
          {displayedError}
        </p>
      ) : helperText ? (
        <p id={feedbackId} className="mt-1.5 text-xs text-[#62778C]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
};
