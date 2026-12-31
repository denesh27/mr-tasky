import React from "react";

type BadgeTone = "neutral" | "blue" | "success" | "warning" | "danger" | "navy";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-[#EEF3F8] text-[#435970] border-[#D8E2EC]",
  blue: "bg-[#EBF3FF] text-[#0B5ED7] border-[#0D6EFD]/25",
  success: "bg-[#E6F7F5] text-[#0F766E] border-[#0F766E]/25",
  warning: "bg-[#FEF3C7] text-[#B45309] border-[#D97706]/30",
  danger: "bg-[#FEF2F2] text-[#DC2626] border-[#DC2626]/25",
  navy: "bg-[#0F2942] text-white border-[#0F2942]",
};

export interface BadgeProps {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  tone = "neutral",
  children,
  className = "",
}) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
  >
    {children}
  </span>
);
