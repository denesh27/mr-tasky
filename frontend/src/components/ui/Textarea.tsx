import React, { useId } from "react";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  helperText,
  error,
  id,
  className = "",
  ...props
}) => {
  const generatedId = useId();
  const areaId = id || generatedId;
  const feedbackId = `${areaId}-feedback`;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={areaId}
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
      <textarea
        id={areaId}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error || helperText ? feedbackId : undefined}
        className={`w-full min-h-24 px-3.5 py-2.5 rounded-xl border bg-white text-[15px] font-medium text-[#0F2942] placeholder:text-[#62778C] leading-relaxed transition-colors resize-y ${
          error
            ? "border-[#DC2626] bg-[#FEF2F2]/30"
            : "border-[#D8E2EC] hover:border-[#B8C7D8] focus:border-[#0D6EFD]"
        } disabled:bg-[#EEF3F8] disabled:text-[#62778C] disabled:cursor-not-allowed ${className}`}
        {...props}
      />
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
