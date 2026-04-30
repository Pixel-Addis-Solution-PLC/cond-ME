import { cn } from "../../lib/utils";
import { LogframeNodeType } from "../../types";
import { Badge } from "@/components/ui/badge";

interface LevelBadgeProps {
  level: keyof typeof LogframeNodeType | "Indicator";
  className?: string;
  customLabel?: string;
}

const BADGE_CONFIG: Record<string, { color: string; minWidth: string }> = {
  Goal: { color: "bg-[#2c5e7b]", minWidth: "min-w-[40px]" },
  Outcome: { color: "bg-primary", minWidth: "min-w-[54px]" },
  Output: { color: "bg-primary", minWidth: "min-w-[48px]" },
  Activity: { color: "bg-[#9b8cb9]", minWidth: "min-w-[50px]" },
  Indicator: { color: "bg-[#f5a623]", minWidth: "min-w-[50px]" },
  GOAL: { color: "bg-[#2c5e7b]", minWidth: "min-w-[40px]" },
  OUTCOME: { color: "bg-primary", minWidth: "min-w-[54px]" },
  OUTPUT: { color: "bg-primary", minWidth: "min-w-[48px]" },
  ACTIVITY: { color: "bg-[#9b8cb9]", minWidth: "min-w-[50px]" },
};

export default function LevelBadge({ level, className, customLabel }: LevelBadgeProps) {
  const label = customLabel || (level === "Indicator" ? "Indicator" : level.charAt(0).toUpperCase() + level.slice(1).toLowerCase());
  const config = BADGE_CONFIG[level] || { color: "bg-gray-500", minWidth: "min-w-[40px]" };

  return (
    <Badge 
      className={cn(
        "shrink-0 rounded-sm text-[8.5px] font-black uppercase tracking-tighter text-white border-none shadow-sm",
        config.color,
        config.minWidth,
        "flex items-center justify-center px-1.5 py-0.5 h-[18px]",
        className
      )}
    >
      {label}
    </Badge>
  );
}

