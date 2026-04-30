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
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "../../components/ui/table";
import { 
  Tooltip, 
  TooltipContent, 
  TooltipTrigger, 
  TooltipProvider 
} from "../../components/ui/tooltip";
import { Button } from "../../components/ui/button";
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
        <Table className="w-full border-collapse min-w-[1000px]">
          <TableHeader>
            {/* Main Group Headers */}
            <TableRow className="bg-gray-50/50 hover:bg-gray-50/50">
               <TableHead className="px-6 py-4 text-left w-[350px]">
                  <span className="text-[11px] font-bold text-gray-400">Indicator</span>
               </TableHead>
               <TableHead colSpan={2} className="px-4 py-4 text-center">
                  <span className="text-[11px] font-bold text-gray-400">Baseline</span>
               </TableHead>
               <TableHead colSpan={5} className="px-4 py-4 bg-primary/5 text-center">
                     <div className="flex items-center justify-center gap-2">
                        <span className="text-[11px] font-bold text-primary">Current</span>
                        <span className="px-2 py-0.5 bg-primary text-white text-[10px] font-bold rounded">{periodLabel}</span>
                     </div>
               </TableHead>
               <TableHead colSpan={2} className="px-4 py-4 text-center">
                  <span className="text-[11px] font-bold text-gray-400">Final target</span>
               </TableHead>
              <TableHead className="px-4 py-4"></TableHead>
            </TableRow>
            
            {/* Detail Subheaders */}
             <TableRow className="text-[10px] font-bold text-gray-400 bg-white hover:bg-white border-b border-gray-100">
              <TableHead className="px-6 py-2 sticky left-0 z-20 bg-white"></TableHead>
              {columnSettings.showBaseline && (
                <>
                  <TableHead className="px-2 py-2 text-center w-24">Date</TableHead>
                  <TableHead className="px-2 py-2 text-center w-16">Value</TableHead>
                </>
              )}
              
              {columnSettings.showProgress && <TableHead className="px-2 py-2 bg-primary/5 text-center w-20">Progress</TableHead>}
              {columnSettings.showCumulative && <TableHead className="px-2 py-2 bg-primary/5 text-center w-20">Cumulative</TableHead>}
              {columnSettings.showProgressTarget && <TableHead className="px-2 py-2 bg-primary/5 text-center w-20">P. Target</TableHead>}
              {columnSettings.showCumulativeTarget && <TableHead className="px-2 py-2 bg-primary/5 text-center w-20">C. Target</TableHead>}
              {columnSettings.showNotes && <TableHead className="px-2 py-2 bg-primary/5 text-center w-32">Notes</TableHead>}

              {columnSettings.showFinalTarget && (
                <>
                  <TableHead className="px-2 py-2 text-center w-20">Cumulative</TableHead>
                  <TableHead className="px-2 py-2 text-center w-16">Rate</TableHead>
                </>
              )}
              <TableHead className="px-4 py-2"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-gray-50">
            {indicators.map((indicator, idx) => {
               const code = indicator.metadata?.code || (idx === 0 ? "1" : idx === 1 ? "1.1" : idx === 2 ? "1.1.1.1" : `1.${idx}`);
               const depth = code.split('.').length;
               const level = indicator.metadata?.level || (idx === 0 ? "GOAL" : idx === 3 ? "ACTIVITY" : idx === 6 ? "OUTPUT" : null);

               return (
                <React.Fragment key={indicator.id}>
                  {isGroupByEnabled && level && (
                    <TableRow className={cn(
                      "border-y border-gray-200/50 transition-colors hover:bg-inherit",
                      level === "GOAL" && "bg-gray-100/90",
                      level === "ACTIVITY" && "bg-purple-50/70",
                      level === "OUTPUT" && "bg-primary/5/70"
                    )}>
                      <TableCell colSpan={15} className="px-4 py-1.5 overflow-hidden sticky left-0 z-30 bg-inherit border-none">
                        <div className="flex items-center gap-2">
                           <Badge 
                             className={cn(
                               "text-[9px] font-black px-2 py-0.5 rounded-sm tracking-tighter border-none shadow-sm",
                               level === "GOAL" && "bg-[#333333] text-white",
                               level === "ACTIVITY" && "bg-[#9b59b6] text-white",
                               level === "OUTPUT" && "bg-primary text-white"
                             )}
                           >
                             {level}
                           </Badge>
                           <span className="text-[11px] font-bold text-gray-700 uppercase tracking-tight">{code} — {level === "GOAL" ? "Goal 1" : level === "ACTIVITY" ? "activity 1" : "Output 1"}</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                  <TableRow className="group hover:bg-gray-50/30 transition-colors h-16">
                    <TableCell className="px-6 py-2 sticky left-0 z-10 bg-white group-hover:bg-gray-50/30 border-r border-gray-100 shadow-[2px_0_5px_rgba(0,0,0,0.02)]">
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
                          {expandedRows[indicator.id] ? <ChevronDown size={14} className="text-primary" /> : <ChevronRight size={14} className="text-gray-300" />}
                        </button>
                        {depth > 1 && <GitFork size={12} className="rotate-90 text-gray-300 shrink-0" />}
                        <TooltipProvider delayDuration={300}>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="flex items-center gap-2 cursor-help group/name">
                                <span className="text-primary/60 shrink-0 group-hover/name:text-primary transition-colors">{code}</span>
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
                    </TableCell>
                    
                    {/* Baseline */}
                    {columnSettings.showBaseline && (
                      <>
                        <TableCell className="px-2 py-2 text-center">
                           <span className="text-[10px] font-bold text-gray-400">{indicator.metadata?.baselineDate || "2026-01-01"}</span>
                        </TableCell>
                        <TableCell className="px-4 py-2 text-center min-w-[80px]">
                           <span className="text-[11px] font-black text-gray-700">{indicator.baselineValue || 0}</span>
                        </TableCell>
                      </>
                    )}

                    {/* Current Section (Simplified) */}
                    {columnSettings.showProgress && (
                      <TableCell className="px-4 py-2 bg-primary/10 text-center min-w-[120px]">
                        <div className="flex items-center justify-center gap-1">
                          <span className="text-primary text-[10px] font-bold">↑</span>
                          <DataEntryCell 
                            indicator={indicator}
                            currentPeriod={currentPeriod}
                            onSave={handleSaveResult}
                          />
                        </div>
                      </TableCell>
                    )}
                    {columnSettings.showCumulative && (
                      <TableCell className="px-4 py-2 bg-primary/[0.02] text-center min-w-[100px]">
                        <span className="text-[11px] font-black text-gray-700 border-b border-dotted border-gray-300">
                          {currentPeriod ? (calculateCumulative(indicator.results || [], currentPeriod.endDate, indicator) || "—") : "—"}
                        </span>
                      </TableCell>
                    )}
                    {columnSettings.showProgressTarget && (
                      <TableCell className="px-2 py-2 bg-primary/[0.02] text-center">
                         <span className="text-[10px] font-bold text-gray-400">—</span>
                      </TableCell>
                    )}
                    {columnSettings.showCumulativeTarget && (
                      <TableCell className="px-2 py-2 bg-primary/[0.02] text-center">
                         <span className="text-[10px] font-bold text-gray-400">
                           {indicator.metadata?.targets?.[0]?.value || "—"}
                         </span>
                      </TableCell>
                    )}
                    {columnSettings.showNotes && (
                      <TableCell className="px-2 py-2 bg-primary/[0.02] text-center">
                         <div className="w-full h-0.5 bg-primary/10 rounded-full scale-x-50 transition-all duration-300" />
                      </TableCell>
                    )}

                    {/* Final Target */}
                    {columnSettings.showFinalTarget && (
                      <>
                        <TableCell className="px-2 py-2 text-center">
                           <span className="text-[11px] font-black text-gray-700">{indicator.targetValue || "—"}</span>
                        </TableCell>
                        <TableCell className="px-2 py-2 text-center">
                          <div className={cn(
                            "inline-block px-3 py-1 text-[10px] font-bold rounded border",
                            indicator.targetValue ? "bg-gray-100 text-gray-500 border-gray-200" : "bg-gray-50 text-gray-300 border-gray-100"
                          )}>
                             {indicator.targetValue ? calculateRate(43, indicator.baselineValue || 0, indicator.targetValue) + "%" : "N/A"}
                          </div>
                        </TableCell>
                      </>
                    )}

                    {/* Actions */}
                    <TableCell className="px-4 py-2">
                      <div className="flex items-center gap-1 justify-end">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openIndicatorDetail(indicator.id, "notes")}
                          className="h-8 w-8 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-lg"
                        >
                          <MessageSquare size={14} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openIndicatorDetail(indicator.id, "report")}
                          className="h-8 w-8 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-lg"
                        >
                          <BarChart2 size={14} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openIndicatorDetail(indicator.id, "history")}
                          className="h-8 w-8 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-lg"
                        >
                          <HistoryIcon size={14} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>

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
                        <TableRow key={cIdx} className="bg-gray-50/20 text-[11px] h-10 border-b border-gray-50 hover:bg-gray-50/40">
                          <TableCell className="px-6 py-1 pl-14 sticky left-0 z-10 bg-inherit border-r border-gray-100">
                            <span className="text-gray-500 font-medium italic">{label}</span>
                          </TableCell>
                          {columnSettings.showBaseline && <TableCell colSpan={2}></TableCell>}
                          {columnSettings.showProgress && (
                            <TableCell className="text-center bg-primary/5">
                              <span className="font-bold text-gray-600">{disaggValue || "—"}</span>
                            </TableCell>
                          )}
                          {columnSettings.showCumulative && <TableCell className="bg-primary/[0.01] text-center"><span className="text-gray-400 italic">—</span></TableCell>}
                          {columnSettings.showProgressTarget && <TableCell className="bg-primary/[0.01]"></TableCell>}
                          {columnSettings.showCumulativeTarget && <TableCell className="bg-primary/[0.01]"></TableCell>}
                          {columnSettings.showNotes && <TableCell className="bg-primary/[0.01]"></TableCell>}
                          {columnSettings.showFinalTarget && <TableCell colSpan={2}></TableCell>}
                          <TableCell></TableCell>
                        </TableRow>
                      );
                    });
                  })()}
                </React.Fragment>
               );
            })}
          </TableBody>
        </Table>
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
