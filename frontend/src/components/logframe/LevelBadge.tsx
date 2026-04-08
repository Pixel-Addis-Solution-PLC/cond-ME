import { cn } from "../../lib/utils";
import { LogframeNodeType } from "../../types";

interface LevelBadgeProps {
  level: keyof typeof LogframeNodeType | "Indicator";
  className?: string;
  customLabel?: string;
}

const BADGE_CLASSES: Record<string, string> = {
  Goal: "badge-goal",
  Outcome: "badge-outcome",
  Output: "badge-output",
  Activity: "badge-activity",
  Indicator: "badge-indicator",
  GOAL: "badge-goal",
  OUTCOME: "badge-outcome",
  OUTPUT: "badge-output",
  ACTIVITY: "badge-activity",
};

export default function LevelBadge({ level, className, customLabel }: LevelBadgeProps) {
  const label = customLabel || (level === "Indicator" ? "Indicator" : level.charAt(0).toUpperCase() + level.slice(1).toLowerCase());
  const badgeClass = BADGE_CLASSES[level] || `badge-${level.toLowerCase()}`;

  return (
    <span className={cn(badgeClass, "shrink-0", className)}>
      {label}
    </span>
  );
}

