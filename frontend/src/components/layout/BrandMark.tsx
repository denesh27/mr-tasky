import React from "react";

export const BrandMark: React.FC<{ inverted?: boolean }> = ({
  inverted = false,
}) => (
  <span className="inline-flex items-center gap-2.5 select-none">
    <span
      className={`w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0 transition-colors ${
        inverted
          ? "bg-white/15 border border-white/25"
          : "bg-[#0F2942] border border-[#0F2942] dark:bg-[#132C4A] dark:border-[#3B82F6]/45"
      }`}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="2.5"
          y="2.5"
          width="19"
          height="19"
          rx="4.5"
          stroke={inverted ? "#93C5FD" : "#3B82F6"}
          strokeWidth="2"
        />
        <path
          d="M7.5 12.5L10.5 15.5L16.8 8.8"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
    <span
      className={`text-[17px] font-extrabold tracking-tight ${
        inverted ? "text-white" : "text-[#0F2942]"
      }`}
    >
      MR TASKY
    </span>
  </span>
);
