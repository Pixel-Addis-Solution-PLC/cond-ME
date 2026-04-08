import { useState } from "react";
import { 
  X, 
  Plus, 
  Trash2, 
  MessageSquare, 
  History, 
  BarChart3, 
  ArrowUpRight, 
  Calendar, 
  Target, 
  Gauge, 
  FileText,
  Clock,
  Pencil
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "../../lib/utils";
import type { Indicator, IndicatorResult } from "../../types";
import { useIndicator, useDeleteIndicatorResult, useAddIndicatorResult } from "../../hooks/useIndicators";

// Shadcn UI
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface IndicatorDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  indicatorId: string;
}

export default function IndicatorDetailDrawer({
  isOpen,
  onClose,
  indicatorId
}: IndicatorDetailDrawerProps) {
  const { data: indicator, isLoading } = useIndicator(indicatorId);
  const deleteResult = useDeleteIndicatorResult();
  const addResult = useAddIndicatorResult();

  const [isAddResultOpen, setIsAddResultOpen] = useState(false);
  const [newResult, setNewResult] = useState({
    actualValue: "",
    periodStartDate: "",
    periodEndDate: "",
    comment: ""
  });

  const handleAddResult = () => {
    if (!newResult.actualValue || !newResult.periodStartDate || !newResult.periodEndDate) return;
    
    addResult.mutate({
      indicatorId,
      actualValue: parseFloat(newResult.actualValue),
      periodStartDate: new Date(newResult.periodStartDate).toISOString() as any,
      periodEndDate: new Date(newResult.periodEndDate).toISOString() as any,
      comment: newResult.comment
    }, {
      onSuccess: () => {
        setIsAddResultOpen(false);
        setNewResult({ actualValue: "", periodStartDate: "", periodEndDate: "", comment: "" });
      }
    });
  };

  if (!indicator && !isLoading) return null;

  const results = [...(indicator?.results || [])].sort((a, b) => 
    new Date(b.periodStartDate).getTime() - new Date(a.periodStartDate).getTime()
  );

  // Performance calculation helpers
  const calculateRate = (actual: number, target: number) => {
    if (!target || target === 0) return "N/A";
    const rate = (actual / target) * 100;
    return `${rate.toFixed(0)}%`;
  };

  const getLatestRate = () => {
    if (!results.length || !indicator?.targetValue) return "N/A";
    const actual = results[0].actualValue;
    return calculateRate(actual, indicator.targetValue);
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="p-0 sm:max-w-[1100px] border-l border-gray-100 flex flex-col h-full bg-slate-50 shadow-2xl">
        <SheetHeader className="h-16 px-6 border-b border-gray-200 flex-row items-center justify-between space-y-0 sticky top-0 bg-white z-10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex flex-col text-left">
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-bold text-gray-400">1.1.1.1</span>
                <SheetTitle className="text-lg font-bold text-gray-800">
                  {indicator?.name}
                </SheetTitle>
                <Button variant="ghost" size="icon-sm" className="h-6 w-6 text-cyan-500 hover:bg-cyan-50 rounded-full">
                  <Pencil size={14} />
                </Button>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-8 text-[10px] font-bold border-gray-200 text-gray-500 hover:text-gray-900 gap-1.5 px-3">
              VIEW CHANGE LOG
            </Button>
            <Button variant="ghost" size="icon" className="h-10 w-10 text-cyan-500 bg-cyan-50 rounded-lg">
              <MessageSquare size={18} />
            </Button>
            <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 text-gray-400">
              <X size={18} />
            </Button>
          </div>
        </SheetHeader>

        <div className="flex-1 flex overflow-hidden">
          {/* Left Sidebar: Metadata */}
          <div className="w-[350px] bg-white border-r border-gray-200 overflow-y-auto p-6 space-y-8">
            {/* Performance Gauge Section */}
            <div className="flex flex-col items-center justify-center py-4 bg-slate-50 rounded-2xl border border-gray-100">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-4">Current Rate</span>
              <div className="relative w-32 h-32 flex items-center justify-center">
                 <svg className="w-full h-full transform -rotate-90">
                   <circle
                     cx="64"
                     cy="64"
                     r="58"
                     stroke="currentColor"
                     strokeWidth="8"
                     fill="transparent"
                     className="text-gray-200"
                   />
                   <circle
                     cx="64"
                     cy="64"
                     r="58"
                     stroke="currentColor"
                     strokeWidth="8"
                     strokeDasharray={364.4}
                     strokeDashoffset={364.4 - (parseFloat(getLatestRate()) || 0) / 100 * 364.4}
                     strokeLinecap="round"
                     fill="transparent"
                     className="text-cyan-500 transition-all duration-1000"
                   />
                 </svg>
                 <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-black text-gray-800">{getLatestRate()}</span>
                 </div>
              </div>
            </div>

            {/* Attributes List */}
            <div className="space-y-6">
               <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <span className="text-[11px] font-bold text-gray-500 uppercase">Type</span>
                    <span className="text-[12px] font-bold text-gray-800">{indicator?.dataType || "Quantitative"}</span>
                  </div>
                  <div className="h-px bg-gray-50" />
                  
                  <div className="flex items-start justify-between">
                    <span className="text-[11px] font-bold text-gray-500 uppercase">Data entry input</span>
                    <span className="text-[12px] font-bold text-gray-800 text-right max-w-[180px]">
                      {indicator?.metadata?.dataEntryInput || "Enter progress only"}
                    </span>
                  </div>
                  <div className="h-px bg-gray-50" />

                  <div className="flex items-start justify-between">
                    <span className="text-[11px] font-bold text-gray-500 uppercase">Relationship between Progress and Cumulative values</span>
                    <span className="text-[12px] font-bold text-gray-800 text-right max-w-[150px]">
                      {indicator?.metadata?.progressCumulativeRelation || "Dependent"}
                    </span>
                  </div>
                  <div className="h-px bg-gray-50" />

                  <div className="flex items-start justify-between">
                    <span className="text-[11px] font-bold text-gray-500 uppercase">Baseline value</span>
                    <span className="text-[12px] font-bold text-gray-800">{indicator?.baselineValue ?? 0}</span>
                  </div>
                  <div className="h-px bg-gray-50" />

                  <div className="flex items-start justify-between">
                    <span className="text-[11px] font-bold text-gray-500 uppercase">Baseline date</span>
                    <span className="text-[12px] font-bold text-gray-800">{indicator?.metadata?.baselineDate || "N/A"}</span>
                  </div>
                  <div className="h-px bg-gray-50" />

                  <div className="flex items-start justify-between">
                    <span className="text-[11px] font-bold text-gray-500 uppercase">Measuring unit</span>
                    <span className="text-[12px] font-bold text-gray-800">{indicator?.unit || "Number"}</span>
                  </div>
                  <div className="h-px bg-gray-50" />

                  <div className="flex items-start justify-between">
                    <span className="text-[11px] font-bold text-gray-500 uppercase">Frequency</span>
                    <span className="text-[12px] font-bold text-gray-800 uppercase">{indicator?.frequency || "Quarterly"}</span>
                  </div>
               </div>
            </div>
          </div>

          {/* Right Section: History */}
          <div className="flex-1 overflow-y-auto p-8">
            <div className="flex items-center justify-between mb-8">
               <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-light text-cyan-400 tracking-tight">History</h2>
               </div>
               <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setIsAddResultOpen(true)}
                className="h-9 rounded-full border-gray-200 text-[#48c1cf] font-bold text-[10px] gap-2 px-4 uppercase shadow-sm"
               >
                 <Plus size={14} className="text-[#48c1cf]" /> Add Actual Value
               </Button>
            </div>

            {/* History Table */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/50 border-b border-gray-100">
                    <th className="py-3 px-6 text-[11px] font-bold text-gray-400 uppercase">Date</th>
                    <th className="py-3 px-6 text-[11px] font-bold text-gray-400 uppercase text-right">Progress</th>
                    <th className="py-3 px-6 text-[11px] font-bold text-gray-400 uppercase text-right">Cumulative</th>
                    <th className="py-3 px-6 text-[11px] font-bold text-gray-400 uppercase text-center">Rate</th>
                    <th className="py-3 px-6 text-[11px] font-bold text-gray-400 uppercase">Notes</th>
                    <th className="py-3 px-6 w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((res, i) => {
                    // Cumulative calculation (mock logic: sum previous for now if not provided)
                    const cumulative = res.actualValue; // Simplified
                    const rate = calculateRate(cumulative, indicator?.targetValue || 0);

                    return (
                      <tr key={res.id} className={cn(
                        "group border-b border-gray-50 hover:bg-slate-50/50 transition-colors",
                        i === 0 && "bg-cyan-50/10"
                      )}>
                        <td className="py-4 px-6 text-sm font-bold text-gray-700">
                          {format(new Date(res.periodStartDate), "yyyy 'Q'q")}
                        </td>
                        <td className="py-4 px-6 text-sm font-bold text-cyan-600 text-right">
                          {res.actualValue}
                        </td>
                        <td className="py-4 px-6 text-sm font-bold text-gray-800 text-right">
                          {cumulative}
                        </td>
                        <td className="py-4 px-6 text-center">
                          <span className={cn(
                            "px-2 py-1 rounded text-[10px] font-bold",
                            rate === "N/A" ? "bg-gray-100 text-gray-400" : "bg-gray-200 text-gray-600"
                          )}>
                            {rate}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-xs text-gray-500 italic max-w-xs truncate">
                          {res.comment || "-"}
                        </td>
                        <td className="py-4 px-6">
                           <Button 
                            variant="ghost" 
                            size="icon-sm" 
                            onClick={() => deleteResult.mutate(res.id)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-500"
                           >
                              <Trash2 size={14} />
                           </Button>
                        </td>
                      </tr>
                    );
                  })}
                  {results.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-20 text-center">
                        <History size={40} className="mx-auto text-gray-200 mb-4" />
                        <p className="text-gray-400 font-bold text-sm">No historical data found</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </SheetContent>

      {/* Add Result Dialog */}
      <Dialog open={isAddResultOpen} onOpenChange={setIsAddResultOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Add Actual Value</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="value" className="text-right">Value</Label>
              <Input
                id="value"
                type="number"
                value={newResult.actualValue}
                onChange={(e) => setNewResult({...newResult, actualValue: e.target.value})}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="start" className="text-right">Start Date</Label>
              <Input
                id="start"
                type="date"
                value={newResult.periodStartDate}
                onChange={(e) => setNewResult({...newResult, periodStartDate: e.target.value})}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="end" className="text-right">End Date</Label>
              <Input
                id="end"
                type="date"
                value={newResult.periodEndDate}
                onChange={(e) => setNewResult({...newResult, periodEndDate: e.target.value})}
                className="col-span-3"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="note">Notes</Label>
              <Textarea
                id="note"
                value={newResult.comment}
                onChange={(e) => setNewResult({...newResult, comment: e.target.value})}
                placeholder="Add any context or notes..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddResultOpen(false)}>Cancel</Button>
            <Button onClick={handleAddResult} className="bg-cyan-500 hover:bg-cyan-600">Save Value</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Sheet>
  );
}
