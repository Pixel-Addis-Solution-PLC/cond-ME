import { useState, useEffect } from "react";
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

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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
                <Button variant="ghost" size="icon-sm" className="h-6 w-6 text-primary hover:bg-primary/5 rounded-full">
                  <Pencil size={14} />
                </Button>
              </div>
              {indicator?.description && (
                <p className="text-[11px] text-gray-500 italic line-clamp-1 max-w-[600px] mt-0.5 font-medium px-0.5">
                  {indicator.description}
                </p>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-8 text-[10px] font-bold border-gray-200 text-gray-500 hover:text-gray-900 gap-1.5 px-3 uppercase">
              VIEW CHANGE LOG
            </Button>
            <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 text-gray-400">
              <X size={18} />
            </Button>
          </div>
        </SheetHeader>

        <div className="flex-1 flex overflow-hidden">
          {/* Left Sidebar: Metadata */}
          <div className="w-[300px] bg-white border-r border-gray-100 overflow-y-auto p-6 space-y-8 shrink-0">
            {/* Performance Gauge Section */}
            <div className="flex flex-col items-center justify-center py-4 bg-slate-50/50 rounded-2xl border border-gray-100">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-4">Overall progress</span>
              <div className="relative w-28 h-28 flex items-center justify-center">
                 <svg className="w-full h-full transform -rotate-90">
                   <circle cx="56" cy="56" r="50" stroke="currentColor" strokeWidth="6" fill="transparent" className="text-gray-200" />
                   <circle
                     cx="56"
                     cy="56"
                     r="50"
                     stroke="currentColor"
                     strokeWidth="6"
                     strokeDasharray={314.15}
                     strokeDashoffset={314.15 - (parseFloat(getLatestRate()) || 0) / 100 * 314.15}
                     strokeLinecap="round"
                     fill="transparent"
                     className="text-primary transition-all duration-1000"
                   />
                 </svg>
                 <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-black text-gray-800">{getLatestRate()}</span>
                 </div>
              </div>
            </div>

            {/* Attributes List */}
            <div className="space-y-6">
               <div className="space-y-3">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase">INDICATOR TYPE</span>
                    <span className="text-[12px] font-bold text-gray-700">{indicator?.dataType || "Quantitative"}</span>
                  </div>
                  <div className="h-px bg-gray-50" />
                  
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase">MEASURING UNIT</span>
                    <span className="text-[12px] font-bold text-gray-700">{indicator?.unit || "Number"}</span>
                  </div>
                  <div className="h-px bg-gray-50" />

                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase">BASELINE</span>
                    <span className="text-[12px] font-bold text-gray-700">{indicator?.baselineValue ?? 0}</span>
                  </div>
                  <div className="h-px bg-gray-50" />

                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase">TOTAL TARGET</span>
                    <span className="text-[12px] font-bold text-primary">{indicator?.targetValue || "—"}</span>
                  </div>
                  <div className="h-px bg-gray-50" />

                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase">FREQUENCY</span>
                    <span className="text-[12px] font-bold text-gray-700 uppercase">{indicator?.frequency || "Quarterly"}</span>
                  </div>
               </div>
            </div>
          </div>

          {/* Right Section: Content */}
          <div className="flex-1 overflow-y-auto p-8 bg-white">
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="flex items-center justify-between">
                 <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                   <History size={20} className="text-primary" /> Values
                 </h2>
                 <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setIsAddResultOpen(true)}
                  className="h-8 rounded-full border-primary text-primary font-bold text-[10px] gap-2 px-4 uppercase shadow-sm hover:bg-primary/5"
                 >
                   <Plus size={14} /> Add Actual Value
                 </Button>
              </div>

              <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50/50 border-b border-gray-100 hover:bg-transparent">
                      <TableHead className="py-3 px-6 text-[11px] font-bold text-gray-400 uppercase">Date</TableHead>
                      <TableHead className="py-3 px-6 text-[11px] font-bold text-gray-400 uppercase text-right">Progress</TableHead>
                      <TableHead className="py-3 px-6 text-[11px] font-bold text-gray-400 uppercase text-right">Cumulative</TableHead>
                      <TableHead className="py-3 px-6 text-[11px] font-bold text-gray-400 uppercase text-center">Rate</TableHead>
                      <TableHead className="py-3 px-6 text-[11px] font-bold text-gray-400 uppercase">Notes</TableHead>
                      <TableHead className="py-3 px-6 w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {results.map((res, i) => {
                      const rate = calculateRate(res.actualValue, indicator?.targetValue || 0);
                      return (
                        <TableRow key={res.id} className={cn(
                          "group border-b border-gray-50 hover:bg-slate-50/50 transition-colors",
                          i === 0 && "bg-primary/5/10"
                        )}>
                          <TableCell className="py-4 px-6 text-sm font-bold text-gray-700">
                            {format(new Date(res.periodStartDate), "yyyy 'Q'q")}
                          </TableCell>
                          <TableCell className="py-4 px-6 text-sm font-bold text-primary text-right">
                            {res.actualValue}
                          </TableCell>
                          <TableCell className="py-4 px-6 text-sm font-bold text-gray-800 text-right">
                            {res.actualValue}
                          </TableCell>
                          <TableCell className="py-4 px-6 text-center">
                            <span className={cn(
                              "px-2 py-1 rounded text-[10px] font-bold",
                              rate === "N/A" ? "bg-gray-100 text-gray-400" : "bg-gray-100 text-primary"
                            )}>
                              {rate}
                            </span>
                          </TableCell>
                          <TableCell className="py-4 px-6 text-xs text-gray-500 italic max-w-xs truncate">
                            {res.comment || "—"}
                          </TableCell>
                          <TableCell className="py-4 px-6">
                             <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => deleteResult.mutate(res.id)}
                              className="h-8 w-8 text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all p-0"
                             >
                                <Trash2 size={14} />
                             </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {results.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="py-20 text-center">
                          <History size={40} className="mx-auto text-gray-200 mb-4" />
                          <p className="text-gray-400 font-bold text-sm">No historical data found</p>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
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
            <Button onClick={handleAddResult} className="bg-primary/50 hover:bg-cyan-600">Save Value</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Sheet>
  );
}
