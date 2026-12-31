import React from "react";
import { Star } from "lucide-react";

export interface StarRatingProps {
  rating: number;
  reviewCount?: number;
  showValue?: boolean;
  size?: number;
}

export const StarRating: React.FC<StarRatingProps> = ({
  rating,
  reviewCount,
  showValue = true,
  size = 15,
}) => {
  const safeRating = Number.isFinite(rating) ? Math.max(0, Math.min(5, rating)) : 0;
  const rounded = Math.round(safeRating);
  const label =
    reviewCount !== undefined
      ? `Rated ${safeRating.toFixed(1)} out of 5 from ${reviewCount} ${reviewCount === 1 ? "review" : "reviews"}`
      : `Rated ${safeRating.toFixed(1)} out of 5`;

  return (
    <div
      role="img"
      aria-label={label}
      className="inline-flex items-center gap-1.5"
    >
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={size}
            className={
              star <= rounded
                ? "fill-[#F59E0B] text-[#F59E0B]"
                : "fill-[#E2E8F0] text-[#CBD5E1] dark:fill-[#1C324E] dark:text-[#334F70]"
            }
          />
        ))}
      </span>
      {showValue && (
        <span className="text-sm font-bold text-[#0F2942] tabular-nums-strict">
          {safeRating > 0 ? safeRating.toFixed(1) : "New"}
        </span>
      )}
      {reviewCount !== undefined && (
        <span className="text-xs font-medium text-[#62778C] tabular-nums-strict">
          ({reviewCount})
        </span>
      )}
    </div>
  );
};
