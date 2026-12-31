import React from "react";

export const Skeleton: React.FC<{ className?: string }> = ({
  className = "h-5 w-full",
}) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded-xl bg-[#E3ECF4] ${className}`}
  />
);

export const CardSkeletonGrid: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="rounded-2xl glass-surface p-5 space-y-4"
      >
        <div className="flex items-center gap-3.5">
          <Skeleton className="w-14 h-14 rounded-2xl shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3.5 w-1/2" />
          </div>
        </div>
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-4/5" />
        <div className="flex justify-between pt-2">
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-10 w-28" />
        </div>
      </div>
    ))}
  </div>
);
