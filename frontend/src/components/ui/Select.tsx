import React, { useId } from "react";
import { ChevronDown } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  options: SelectOption[];
}

export const Select: React.FC<SelectProps> = ({
  label,
  helperText,
  error,
  options,
  id,
  className = "",
  ...props
}) => {
  const generatedId = useId();
  const selectId = id || generatedId;
  const feedbackId = `${selectId}-feedback`;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={selectId}
          className="block text-[13px] font-semibold text-[#0F2942] mb-1.5"
        >
          {label}
          {props.required && (
            <span className="text-[#DC2626] ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error || helperText ? feedbackId : undefined}
          className={`mrtasky-select w-full min-h-11 py-2.5 pl-3.5 pr-10 leading-6 rounded-xl border bg-white text-[14px] font-medium text-[#0F2942] cursor-pointer transition-colors ${
            error
              ? "border-[#DC2626]"
              : "border-[#D8E2EC] hover:border-[#B8C7D8] focus:border-[#0D6EFD]"
          } disabled:bg-[#EEF3F8] disabled:text-[#62778C] disabled:cursor-not-allowed ${className}`}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#435970]"
        />
      </div>
      {error ? (
        <p id={feedbackId} className="mt-1.5 text-xs font-medium text-[#DC2626]">
          {error}
        </p>
      ) : helperText ? (
        <p id={feedbackId} className="mt-1.5 text-xs text-[#62778C]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
};
