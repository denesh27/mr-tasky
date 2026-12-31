import React from "react";
import { Loader2 } from "lucide-react";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "whatsapp" | "navy";
type Size = "sm" | "md" | "lg";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabledReason?: string;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "bg-[#0D6EFD] text-white border border-transparent hover:bg-[#0A58CA] shadow-[var(--shadow-sm)]",
  navy:
    "bg-[#0F2942] text-white border border-transparent hover:bg-[#173A5E] shadow-[var(--shadow-sm)]",
  secondary:
    "bg-[#EEF3F8] text-[#0F2942] border border-[#D8E2EC] hover:bg-[#E2EBF3] hover:border-[#B8C7D8]",
  outline:
    "bg-white text-[#0F2942] border border-[#D8E2EC] hover:border-[#0D6EFD] hover:text-[#0B5ED7] hover:bg-[#EBF3FF]/50",
  ghost:
    "bg-transparent text-[#435970] border border-transparent hover:bg-[#EEF3F8] hover:text-[#0F2942]",
  danger:
    "bg-[#DC2626] text-white border border-transparent hover:bg-[#B91C1C] shadow-[var(--shadow-sm)]",
  whatsapp:
    "bg-[#15803D] text-white border border-transparent hover:bg-[#166534] shadow-[var(--shadow-sm)]",
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: "min-h-10 px-3.5 text-sm rounded-[10px] gap-1.5",
  md: "min-h-11 px-5 text-sm rounded-xl gap-2",
  lg: "min-h-12 px-6 text-[15px] rounded-xl gap-2",
};

export const Button: React.FC<ButtonProps> = ({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  disabledReason,
  children,
  className = "",
  title,
  type = "button",
  ...props
}) => {
  const isDisabled = Boolean(disabled || loading);
  return (
    <button
      type={type}
      disabled={isDisabled}
      title={isDisabled && disabledReason ? disabledReason : title}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 cursor-pointer select-none active:enabled:scale-[0.985] disabled:opacity-55 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 size={16} className="animate-spin shrink-0" />}
      {children}
    </button>
  );
};
