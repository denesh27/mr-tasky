import React, { useId } from "react";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label,
  helperText,
  error,
  leftIcon,
  rightSlot,
  id,
  className = "",
  ...props
}) => {
  const generatedId = useId();
  const inputId = id || generatedId;
  const feedbackId = `${inputId}-feedback`;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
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
        {leftIcon && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#62778C]">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error || helperText ? feedbackId : undefined}
          className={`w-full min-h-11 rounded-xl border bg-white text-[15px] font-medium text-[#0F2942] placeholder:text-[#62778C] transition-colors ${
            leftIcon ? "pl-10" : "pl-3.5"
          } ${rightSlot ? "pr-11" : "pr-3.5"} ${
            error
              ? "border-[#DC2626] focus:border-[#DC2626] bg-[#FEF2F2]/30"
              : "border-[#D8E2EC] hover:border-[#B8C7D8] focus:border-[#0D6EFD]"
          } disabled:bg-[#EEF3F8] disabled:text-[#62778C] disabled:cursor-not-allowed ${className}`}
          {...props}
        />
        {rightSlot && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2">
            {rightSlot}
          </div>
        )}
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
