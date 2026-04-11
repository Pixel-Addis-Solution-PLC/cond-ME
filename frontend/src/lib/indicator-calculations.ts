import { 
  startOfMonth, 
  endOfMonth, 
  startOfQuarter, 
  endOfQuarter, 
  startOfYear, 
  endOfYear, 
  addMonths, 
  addQuarters, 
  addYears, 
  format, 
  isWithinInterval,
  parseISO
} from "date-fns";
import type { IndicatorResult, Indicator } from "../types";

export type PeriodFrequency = "Once" | "Monthly" | "Quarterly" | "Yearly";

export interface Period {
  id: string;
  label: string;
  startDate: Date;
  endDate: Date;
}

/**
 * Generates periods based on project dates and frequency
 */
export function generatePeriods(projectStart: string, projectEnd: string, frequency: PeriodFrequency): Period[] {
  const start = parseISO(projectStart);
  const end = parseISO(projectEnd);
  const periods: Period[] = [];

  if (frequency === "Once") {
    periods.push({
      id: "once",
      label: "Project Duration",
      startDate: start,
      endDate: end
    });
    return periods;
  }

  let current = start;
  while (current <= end) {
    let periodStart: Date;
    let periodEnd: Date;
    let label: string;
    let id: string;

    if (frequency === "Monthly") {
      periodStart = startOfMonth(current);
      periodEnd = endOfMonth(current);
      label = format(current, "yyyy-MM");
      id = label;
      current = addMonths(current, 1);
    } else if (frequency === "Quarterly") {
      periodStart = startOfQuarter(current);
      periodEnd = endOfQuarter(current);
      const quarter = Math.floor(current.getMonth() / 3) + 1;
      label = `${current.getFullYear()} Q${quarter}`;
      id = label;
      current = addQuarters(current, 1);
    } else { // Yearly
      periodStart = startOfYear(current);
      periodEnd = endOfYear(current);
      label = format(current, "yyyy");
      id = label;
      current = addYears(current, 1);
    }

    // Only add if it overlaps with project duration
    if (periodEnd >= start && periodStart <= end) {
      periods.push({ id, label, startDate: periodStart, endDate: periodEnd });
    }
  }

  return periods;
}

/**
 * Calculates cumulative value for a specific period
 */
export function calculateCumulative(
  results: IndicatorResult[], 
  targetPeriodEnDate: Date, 
  indicator: Indicator
): number | null {
  const relation = indicator.metadata?.progressCumulativeRelation || "Dependent";
  const disaggCalcMethod = indicator.metadata?.disaggCalculationMethod || "Sum";

  if (relation === "Independent") return null;

  // Filter results up to the target period end date
  const relevantResults = results.filter(r => parseISO(r.periodEndDate) <= targetPeriodEnDate);
  
  if (relevantResults.length === 0) return 0;

  if (disaggCalcMethod === "Average") {
    const sum = relevantResults.reduce((acc, r) => acc + Number(r.actualValue || 0), 0);
    return sum / relevantResults.length;
  }

  return relevantResults.reduce((acc, r) => acc + Number(r.actualValue || 0), 0);
}

/**
 * Calculates achievement rate percentage
 */
export function calculateRate(actual: number, baseline: number, target: number): number | string {
  if (!target || target === baseline) return "N/A";
  
  const rate = ((actual - baseline) / (target - baseline)) * 100;
  return Math.round(rate);
}
