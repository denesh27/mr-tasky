import React, { useState } from "react";
import { ImageOff } from "lucide-react";
import { resolveMediaUrl } from "../../lib/api";

export interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallback?: React.ReactNode;
  fallbackLabel?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = "w-full h-full object-cover",
  fallback,
  fallbackLabel,
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const resolved = resolveMediaUrl(src);
  const failed = Boolean(resolved && failedSrc === resolved);

  if (resolved && !failed) {
    return (
      <img
        src={resolved}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={() => setFailedSrc(resolved)}
        className={className}
      />
    );
  }

  if (fallback) return <>{fallback}</>;

  return (
    <div
      role="img"
      aria-label={fallbackLabel || alt}
      className="w-full h-full bg-[#EEF3F8] text-[#62778C] flex flex-col items-center justify-center gap-1 p-2 text-center"
    >
      <ImageOff size={18} aria-hidden="true" />
      {fallbackLabel && (
        <span className="text-[11px] font-medium leading-tight">
          {fallbackLabel}
        </span>
      )}
    </div>
  );
};
