import React from "react";

export interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
}) => (
  <div className="flex flex-col items-center justify-center text-center rounded-2xl glass-surface border-dashed border-[#B8C7D8] px-6 py-14">
    <div className="w-14 h-14 rounded-2xl bg-[#EEF3F8]/90 text-[#0F2942] flex items-center justify-center mb-4">
      {icon}
    </div>
    <h3 className="text-lg font-bold text-[#0F2942] mb-1.5">{title}</h3>
    <p className="text-sm text-[#435970] max-w-md leading-relaxed mb-5">
      {description}
    </p>
    {action}
  </div>
);
