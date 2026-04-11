import React, { useState } from "react";
import {
  BarChart2,
  GitFork,
  MessageSquare,
  History as HistoryIcon,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import type { Indicator } from "../../types";
import IndicatorDetailDrawer from "../logframe/IndicatorDetailDrawer";
import IndicatorNotesDialog from "../logframe/IndicatorNotesDialog";
import IndicatorReportDialog from "../logframe/IndicatorReportDialog";
import { useAddIndicatorResult, useUpdateIndicatorResult } from "../../hooks/useIndicators";
import DataEntryCell from "./DataEntryCell";
import { useSystemLists } from "../../hooks/useSystemLists";
import { cn } from "../../lib/utils";
import { Badge } from "../../components/ui/badge";
import { 
  Tooltip, 
  TooltipContent, 
  TooltipTrigger, 
  TooltipProvider 
} from "../../components/ui/tooltip";
import type { PeriodFrequency } from "../../lib/indicator-calculations";
import { generatePeriods, calculateCumulative, calculateRate } from "../../lib/indicator-calculations";

interface DataEntryMatrixProps {
  indicators: Indicator[];
  projectId: string;
  frequency: PeriodFrequency;
  isGroupByEnabled: boolean;
  columnSettings: {
    showBaseline: boolean;
    showProgress: boolean;
    showCumulative: boolean;
    showProgressTarget: boolean;
    showCumulativeTarget: boolean;
    showNotes: boolean;
    showFinalTarget: boolean;
  };
  projectStart?: string;
  projectEnd?: string;
  currentPeriod: any;
}

export default function DataEntryMatrix({ 
  indicators, 
  projectId, 
  frequency,
  isGroupByEnabled,
  columnSettings,
  projectStart,
  projectEnd,
  currentPeriod
}: DataEntryMatrixProps) {
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  const addResultMutation = useAddIndicatorResult();
  const updateResultMutation = useUpdateIndicatorResult();
  const { data: systemLists } = useSystemLists();

  // Dialog States
  const [activeIndicatorId, setActiveIndicatorId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  
  const [notesIndicatorId, setNotesIndicatorId] = useState<string | null>(null);
  const [notesOpen, setNotesOpen] = useState(false);

  const [reportIndicatorId, setReportIndicatorId] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);

  const openIndicatorDetail = (id: string, type: "history" | "notes" | "report") => {
    if (type === "history") {
      setActiveIndicatorId(id);
      setDetailOpen(true);
    } else if (type === "notes") {
      setNotesIndicatorId(id);
      setNotesOpen(true);
    } else if (type === "report") {
      setReportIndicatorId(id);
      setReportOpen(true);
    }
  };

  // Period label for UI
  const periodLabel = currentPeriod?.label || "Current Period";

  const handleSaveResult = async (indicatorId: string, value: string) => {
    const numValue = parseFloat(value);
    if (isNaN(numValue)) {
      return;
    }

    const indicator = indicators.find(i => i.id === indicatorId);
    if (!indicator) {
      console.warn(`[handleSaveResult] Indicator ${indicatorId} not found.`);
      return;
    }

    const currentPeriodISO = currentPeriod?.startDate.toISOString().split('T')[0];
    const endPeriodISO = currentPeriod?.endDate.toISOString().split('T')[0];

    // Find result for current period
    const existingResult = currentPeriod ? indicator.results?.find(r => 
      r.periodStartDate === currentPeriodISO &&
      r.periodEndDate === endPeriodISO
    ) : null;

    console.log(`[handleSaveResult] Saving for indicator: ${indicator.name}`, {
      val: numValue,
      period: currentPeriod?.label,
      existing: !!existingResult,
      start: currentPeriodISO,
      end: endPeriodISO
    });

    try {
      if (existingResult) {
        console.log(`[handleSaveResult] Triggering UPDATE mutation for result ${existingResult.id}`);
        await updateResultMutation.mutateAsync({
          id: existingResult.id,
          actualValue: numValue,
        });
      } else if (currentPeriod) {
        console.log(`[handleSaveResult] Triggering ADD mutation for indicator ${indicatorId}`);
        await addResultMutation.mutateAsync({
          indicatorId,
          actualValue: numValue,
          periodStartDate: currentPeriodISO!,
          periodEndDate: endPeriodISO!,
        });
      } else {
         console.warn("[handleSaveResult] No current period identified; cannot save.");
      }
    } catch (error) {
      console.error("[handleSaveResult] Mutation failed:", error);
    }
  };

  if (indicators.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-gray-50/50 rounded-3xl border-2 border-dashed border-gray-100 italic text-gray-400">
        <div className="p-4 bg-white rounded-full shadow-sm mb-4">
           <BarChart2 size={24} className="text-gray-300" />
        </div>
        <p className="text-sm font-bold leading-none">No indicators found for this project</p>
        <p className="text-[10px] font-medium mt-2">Add indicators in the Logframe Design tab to start entering data</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full border-collapse min-w-[1000px]">
          <thead>
            {/* Main Group Headers */}
            <tr className="bg-gray-50/50 border-b border-gray-100">
               <th className="px-6 py-4 text-left w-[350px]">
                  <span className="text-[11px] font-bold text-gray-400">Indicator</span>
               </th>
               <th colSpan={2} className="px-4 py-4 border-l border-gray-100">
                  <span className="text-[11px] font-bold text-gray-400">Baseline</span>
               </th>
               <th colSpan={5} className="px-4 py-4 border-l border-gray-100 bg-[#48c1cf]/5">
                     <div className="flex items-center justify-center gap-2">
                        <span className="text-[11px] font-bold text-[#48c1cf]">Current</span>
                        <span className="px-2 py-0.5 bg-[#48c1cf] text-white text-[10px] font-bold rounded">{periodLabel}</span>
                     </div>
               </th>
               <th colSpan={2} className="px-4 py-4 border-l border-gray-100">
                  <span className="text-[11px] font-bold text-gray-400">Final target</span>
               </th>
              <th className="px-4 py-4 border-l border-gray-100"></th>
            </tr>
            
            {/* Detail Subheaders */}
             <tr className="text-[10px] font-bold text-gray-400 border-b border-gray-100 bg-white">
              <th className="px-6 py-2 sticky left-0 z-20 bg-white"></th>
              {columnSettings.showBaseline && (
                <>
                  <th className="px-2 py-2 border-l border-gray-100 text-center w-24">Date</th>
                  <th className="px-2 py-2 text-center w-16">Value</th>
                </>
              )}
              
              {columnSettings.showProgress && <th className="px-2 py-2 border-l border-gray-100 bg-[#48c1cf]/5 text-center w-20">Progress</th>}
              {columnSettings.showCumulative && <th className="px-2 py-2 bg-[#48c1cf]/5 text-center w-20">Cumulative</th>}
              {columnSettings.showProgressTarget && <th className="px-2 py-2 bg-[#48c1cf]/5 text-center w-20">P. Target</th>}
              {columnSettings.showCumulativeTarget && <th className="px-2 py-2 bg-[#48c1cf]/5 text-center w-20">C. Target</th>}
              {columnSettings.showNotes && <th className="px-2 py-2 bg-[#48c1cf]/5 text-center w-32">Notes</th>}

              {columnSettings.showFinalTarget && (
                <>
                  <th className="px-2 py-2 border-l border-gray-100 text-center w-20">Cumulative</th>
                  <th className="px-2 py-2 text-center w-16">Rate</th>
                </>
              )}
              <th className="px-4 py-2 border-l border-gray-100"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {indicators.map((indicator, idx) => {
               const code = indicator.metadata?.code || (idx === 0 ? "1" : idx === 1 ? "1.1" : idx === 2 ? "1.1.1.1" : `1.${idx}`);
               const depth = code.split('.').length;
               const level = indicator.metadata?.level || (idx === 0 ? "GOAL" : idx === 3 ? "ACTIVITY" : idx === 6 ? "OUTPUT" : null);

               return (
                <React.Fragment key={indicator.id}>
                  {isGroupByEnabled && level && (
                    <tr className={cn(
                      "border-y border-gray-200/50 transition-colors",
                      level === "GOAL" && "bg-gray-100/90",
                      level === "ACTIVITY" && "bg-purple-50/70",
                      level === "OUTPUT" && "bg-cyan-50/70"
                    )}>
                      <td colSpan={15} className="px-4 py-1.5 overflow-hidden sticky left-0 z-30 bg-inherit">
                        <div className="flex items-center gap-2">
                           <Badge 
                             className={cn(
                               "text-[9px] font-black px-2 py-0.5 rounded-sm tracking-tighter border-none shadow-sm",
                               level === "GOAL" && "bg-[#333333] text-white",
                               level === "ACTIVITY" && "bg-[#9b59b6] text-white",
                               level === "OUTPUT" && "bg-[#48c1cf] text-white"
                             )}
                           >
                             {level}
                           </Badge>
                           <span className="text-[11px] font-bold text-gray-700 uppercase tracking-tight">{code} — {level === "GOAL" ? "Goal 1" : level === "ACTIVITY" ? "activity 1" : "Output 1"}</span>
                        </div>
                      </td>
                    </tr>
                  )}
                  <tr className="group hover:bg-gray-50/30 transition-colors h-16">
                    <td className="px-6 py-2 sticky left-0 z-10 bg-white group-hover:bg-gray-50/30 border-r border-gray-100 shadow-[2px_0_5px_rgba(0,0,0,0.02)]">
                      <div className={cn(
                        "flex items-center gap-2 text-[12px] font-bold text-gray-700",
                        depth > 1 ? "pl-6" : ""
                      )}>
                        <button 
                          onClick={() => setExpandedRows(prev => ({ ...prev, [indicator.id]: !prev[indicator.id] }))}
                          className={cn(
                            "w-5 h-5 flex items-center justify-center rounded hover:bg-gray-100 transition-colors",
                            (!indicator.metadata?.selectedDisaggregationIds?.length) && "invisible"
                          )}
                        >
                          {expandedRows[indicator.id] ? <ChevronDown size={14} className="text-[#48c1cf]" /> : <ChevronRight size={14} className="text-gray-300" />}
                        </button>
                        {depth > 1 && <GitFork size={12} className="rotate-90 text-gray-300 shrink-0" />}
                        <TooltipProvider delayDuration={300}>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="flex items-center gap-2 cursor-help group/name">
                                <span className="text-[#48c1cf]/60 shrink-0 group-hover/name:text-[#48c1cf] transition-colors">{code}</span>
                                <span className="truncate group-hover/name:text-gray-900 transition-colors">{indicator.name}</span>
                              </div>
                            </TooltipTrigger>
                            {indicator.description && (
                              <TooltipContent side="right" className="max-w-xs bg-slate-800 text-white border-slate-700 shadow-xl p-3">
                                <p className="text-[11px] font-medium leading-relaxed">{indicator.description}</p>
                              </TooltipContent>
                            )}
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </td>
                    
                    {/* Baseline */}
                    {columnSettings.showBaseline && (
                      <>
                        <td className="px-2 py-2 text-center border-l border-gray-100">
                           <span className="text-[10px] font-bold text-gray-400">{indicator.metadata?.baselineDate || "2026-01-01"}</span>
                        </td>
                        <td className="px-4 py-2 text-center min-w-[80px]">
                           <span className="text-[11px] font-black text-gray-700">{indicator.baselineValue || 0}</span>
                        </td>
                      </>
                    )}

                    {/* Current Section (Simplified) */}
                    {columnSettings.showProgress && (
                      <td className="px-4 py-2 border-l border-[#48c1cf]/10 bg-[#48c1cf]/10 text-center min-w-[120px]">
                        <div className="flex items-center justify-center gap-1">
                          <span className="text-[#48c1cf] text-[10px] font-bold">↑</span>
                          <DataEntryCell 
                            indicator={indicator}
                            currentPeriod={currentPeriod}
                            onSave={handleSaveResult}
                          />
                        </div>
                      </td>
                    )}
                    {columnSettings.showCumulative && (
                      <td className="px-4 py-2 bg-[#48c1cf]/[0.02] text-center min-w-[100px]">
                        <span className="text-[11px] font-black text-gray-700 border-b border-dotted border-gray-300">
                          {currentPeriod ? (calculateCumulative(indicator.results || [], currentPeriod.endDate, indicator) || "—") : "—"}
                        </span>
                      </td>
                    )}
                    {columnSettings.showProgressTarget && (
                      <td className="px-2 py-2 bg-[#48c1cf]/[0.02] text-center">
                         <span className="text-[10px] font-bold text-gray-400">—</span>
                      </td>
                    )}
                    {columnSettings.showCumulativeTarget && (
                      <td className="px-2 py-2 bg-[#48c1cf]/[0.02] text-center">
                         <span className="text-[10px] font-bold text-gray-400">
                           {indicator.metadata?.targets?.[0]?.value || "—"}
                         </span>
                      </td>
                    )}
                    {columnSettings.showNotes && (
                      <td className="px-2 py-2 bg-[#48c1cf]/[0.02] text-center">
                         <div className="w-full h-0.5 bg-[#48c1cf]/10 rounded-full scale-x-50 opacity-0 group-hover:opacity-100 transition-all duration-300" />
                      </td>
                    )}

                    {/* Final Target */}
                    {columnSettings.showFinalTarget && (
                      <>
                        <td className="px-2 py-2 border-l border-gray-100 text-center">
                           <span className="text-[11px] font-black text-gray-700">{indicator.targetValue || "—"}</span>
                        </td>
                        <td className="px-2 py-2 text-center">
                          <div className={cn(
                            "inline-block px-3 py-1 text-[10px] font-bold rounded border",
                            indicator.targetValue ? "bg-gray-100 text-gray-500 border-gray-200" : "bg-gray-50 text-gray-300 border-gray-100"
                          )}>
                             {indicator.targetValue ? calculateRate(43, indicator.baselineValue || 0, indicator.targetValue) + "%" : "N/A"}
                          </div>
                        </td>
                      </>
                    )}

                    {/* Actions */}
                    <td className="px-4 py-2 border-l border-gray-100">
                      <div className="flex items-center gap-3 text-gray-300">
                        <button 
                          onClick={() => openIndicatorDetail(indicator.id, "notes")}
                          className="hover:text-[#48c1cf] transition-all transform hover:scale-110"
                        >
                          <MessageSquare size={14} />
                        </button>
                        <button 
                          onClick={() => openIndicatorDetail(indicator.id, "report")}
                          className="hover:text-[#48c1cf] transition-all transform hover:scale-110"
                        >
                          <BarChart2 size={14} />
                        </button>
                        <button 
                          onClick={() => openIndicatorDetail(indicator.id, "history")}
                          className="hover:text-[#48c1cf] transition-all transform hover:scale-110"
                        >
                          <HistoryIcon size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>

                  {/* Disaggregated Rows */}
                  {expandedRows[indicator.id] && (() => {
                    const lists = indicator.metadata?.selectedDisaggregationIds?.map((id: string) => systemLists?.find(l => l.id === id)).filter(Boolean);
                    if (!lists || lists.length === 0) return null;

                    // Compute combinations
                    const combinations = (lists.reduce((acc: string[][], list: any) => {
                      const names = (list.items as any[]).map(i => i.name);
                      if (acc.length === 0) return names.map(n => [n]);
                      return acc.flatMap(prefix => names.map(n => [...prefix, n]));
                    }, []) as string[][]);

                      return combinations.map((combo, cIdx) => {
                        const label = combo.join(" / ");
                        const key = label;
                        const periodResult = currentPeriod ? indicator.results?.find(r => 
                          r.periodStartDate === currentPeriod.startDate.toISOString().split('T')[0] &&
                          r.periodEndDate === currentPeriod.endDate.toISOString().split('T')[0]
                        ) : null;
                        const disaggValue = (periodResult as any)?.disaggregatedValues?.[key] || 0;

                        return (
                        <tr key={cIdx} className="bg-gray-50/20 text-[11px] h-10 border-b border-gray-50">
                          <td className="px-6 py-1 pl-14 sticky left-0 z-10 bg-inherit border-r border-gray-100">
                            <span className="text-gray-500 font-medium italic">{label}</span>
                          </td>
                          {columnSettings.showBaseline && <td colSpan={2} className="border-l border-gray-100"></td>}
                          {columnSettings.showProgress && (
                            <td className="text-center bg-[#48c1cf]/5">
                              <span className="font-bold text-gray-600">{disaggValue || "—"}</span>
                            </td>
                          )}
                          {columnSettings.showCumulative && <td className="bg-[#48c1cf]/[0.01] text-center"><span className="text-gray-400 italic">—</span></td>}
                          {columnSettings.showProgressTarget && <td className="bg-[#48c1cf]/[0.01]"></td>}
                          {columnSettings.showCumulativeTarget && <td className="bg-[#48c1cf]/[0.01]"></td>}
                          {columnSettings.showNotes && <td className="bg-[#48c1cf]/[0.01]"></td>}
                          {columnSettings.showFinalTarget && <td colSpan={2} className="border-l border-gray-100"></td>}
                          <td className="border-l border-gray-100"></td>
                        </tr>
                      );
                    });
                  })()}
                </React.Fragment>
               );
            })}
          </tbody>
        </table>
      </div>
      {activeIndicatorId && (
        <IndicatorDetailDrawer 
          isOpen={detailOpen}
          onClose={() => setDetailOpen(false)}
          indicatorId={activeIndicatorId}
        />
      )}
      {notesIndicatorId && (
        <IndicatorNotesDialog
          isOpen={notesOpen}
          onClose={() => setNotesOpen(false)}
          indicatorId={notesIndicatorId}
        />
      )}
      {reportIndicatorId && (
        <IndicatorReportDialog
          isOpen={reportOpen}
          onClose={() => setReportOpen(false)}
          indicatorId={reportIndicatorId}
        />
      )}
    </div>
  );
}
