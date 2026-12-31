import React, { useState } from "react";
import { getInitials } from "../../lib/format";
import { resolveMediaUrl } from "../../lib/api";

export interface AvatarProps {
  src?: string | null;
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "w-9 h-9 text-xs rounded-xl",
  md: "w-12 h-12 text-sm rounded-2xl",
  lg: "w-16 h-16 text-lg rounded-2xl",
  xl: "w-24 h-24 text-2xl rounded-3xl",
};

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  size = "md",
  className = "",
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const resolved = resolveMediaUrl(src);
  const failed = Boolean(resolved && failedSrc === resolved);

  if (resolved && !failed) {
    return (
      <img
        src={resolved}
        alt={name}
        loading="lazy"
        decoding="async"
        onError={() => setFailedSrc(resolved)}
        className={`object-cover border border-[#D8E2EC] bg-[#EEF3F8] shrink-0 ${SIZE_CLASSES[size]} ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      role="img"
      className={`flex items-center justify-center font-bold bg-[#0F2942] text-white border border-[#0F2942]/10 shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      {getInitials(name)}
    </div>
  );
};
