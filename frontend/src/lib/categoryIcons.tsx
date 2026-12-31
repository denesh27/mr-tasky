import React from "react";
import {
  BugOff,
  Car,
  Droplets,
  Grid2x2,
  Home,
  KeyRound,
  LifeBuoy,
  PaintRoller,
  Sparkles,
  Trees,
  Truck,
  Waves,
  Wind,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  Droplets,
  Zap,
  Wind,
  Sparkles,
  Car,
  KeyRound,
  PaintRoller,
  Wrench,
  BugOff,
  Truck,
  Trees,
  Waves,
  LifeBuoy,
  Home,
  Grid2x2,
};

export const CATEGORY_ICON_OPTIONS = Object.keys(ICON_MAP);

export const CategoryIcon: React.FC<{
  name?: string | null;
  size?: number;
  className?: string;
}> = ({ name, size = 18, className }) => {
  const Component = (name && ICON_MAP[name]) || Wrench;
  return React.createElement(Component, { size, className, "aria-hidden": true });
};
