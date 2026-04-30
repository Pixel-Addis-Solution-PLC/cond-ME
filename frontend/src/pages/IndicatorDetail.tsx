import { useState, useRef, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  X, 
  Plus, 
  Trash2, 
  MessageSquare, 
  History, 
  Settings,
  Calendar, 
  Target, 
  Pencil,
  ChevronLeft,
  LayoutGrid,
  Search,
  Check,
  ChevronDown,
  ArrowUpRight
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "../lib/utils";
import type { Indicator, IndicatorResult } from "../types";
import { IndicatorDataType } from "../types";
import { useIndicator, useDeleteIndicatorResult, useAddIndicatorResult, useUpdateIndicatorResult } from "../hooks/useIndicators";

// Shadcn UI
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Table, 
  TableHeader, 
  TableBody, 
  TableHead, 
  TableRow, 
  TableCell 
} from "@/components/ui/table";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter 
} from "@/components/ui/dialog";
import PermissionGate from "../components/auth/PermissionGate";

/**
 * InlineEdit Component
 * Designed to look like the dashed underline in the user's reference.
 */
function InlineEdit({ 
  value, 
  onSave, 
  className 
}: { 
  value: string | number, 
  onSave: (val: string) => void,
  className?: string
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [currentValue, setCurrentValue] = useState(value.toString());
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  const handleBlur = () => {
    setIsEditing(false);
    if (currentValue !== value.toString()) {
      onSave(currentValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleBlur();
    } else if (e.key === "Escape") {
      setCurrentValue(value.toString());
      setIsEditing(false);
    }
  };

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        value={currentValue}
        onChange={(e) => setCurrentValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className={cn(
          "w-full bg-transparent border-none focus:ring-0 font-bold p-0 text-right outline-none text-primary",
          className
        )}
      />
    );
  }

  return (
    <div 
      onClick={() => setIsEditing(true)}
      className={cn(
        "cursor-pointer border-b border-dashed border-primary/30/50 hover:border-primary transition-all font-bold text-right py-0.5",
        className
      )}
    >
      {value}
    </div>
  );
}

export default function IndicatorDetail() {
  const { id: projectId, indicatorId } = useParams();
  const navigate = useNavigate();
  
  const { data: indicator, isLoading } = useIndicator(indicatorId);
  const deleteResult = useDeleteIndicatorResult();
  const addResult = useAddIndicatorResult();
  const updateResult = useUpdateIndicatorResult();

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
      indicatorId: indicatorId!,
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

  const calculateRate = (actual: number, target: number) => {
    if (!target || target === 0) return "N/A";
    const rate = (actual / target) * 100;
    return `${rate.toFixed(0)}%`;
  };

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Loading dashboard...</div>;
  }

  if (!indicator) return <div>Indicator not found.</div>;

  const results = [...(indicator.results || [])].sort((a, b) => 
    new Date(b.periodStartDate).getTime() - new Date(a.periodStartDate).getTime()
  );

  const getLatestRate = () => {
    if (!results.length || !indicator.targetValue) return "N/A";
    const actual = results[0].actualValue;
    return calculateRate(actual, indicator.targetValue);
  };

  return (
    <div className="flex flex-col h-screen bg-white">
      {/* 1. Header Bar */}
      <header className="h-[70px] border-b border-gray-100 flex items-center justify-between px-8 shrink-0 bg-[#F8F9FA]/50">
        <div className="flex items-center gap-6">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate(`/projects/${projectId}/logframe`)}
            className="text-gray-400 hover:text-gray-800 -ml-2 gap-1 font-bold text-xs"
          >
            <ChevronLeft size={16} /> Back
          </Button>
          
          <div className="h-6 w-px bg-gray-200" />
          
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Indicator dashboard</span>
            <div className="flex items-center gap-3">
              <span className="text-gray-400 font-bold">1.1.1.1</span>
              <h1 className="text-xl font-bold text-gray-800 tracking-tight">{indicator.name}</h1>
              <Button variant="ghost" size="icon-sm" className="h-7 w-7 text-primary bg-primary/5 rounded-full hover:bg-primary/10 p-0">
                <Pencil size={14} />
              </Button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-gray-100/50 rounded-lg p-1 mr-4">
             <Button variant="ghost" size="sm" className="h-8 text-[11px] font-bold text-gray-400 px-4">Logframe design</Button>
             <Button variant="ghost" size="sm" className="h-8 text-[11px] font-bold text-gray-400 px-4">Data entry</Button>
             <Button variant="outline" size="sm" className="h-8 text-[11px] font-bold text-primary px-4 shadow-sm border border-gray-100 rounded-md bg-white">Indicator dashboard</Button>
          </div>
          
          <PermissionGate permission="indicators.view">
            <Button variant="outline" size="sm" className="h-9 rounded-lg border-gray-200 text-gray-400 font-bold text-xs px-5 hover:bg-white hover:text-gray-900 border-2">
              VIEW CHANGE LOG
            </Button>
          </PermissionGate>
          
          <PermissionGate permission="logframe.view">
            <Button variant="ghost" size="icon" className="h-10 w-10 text-primary bg-primary/5 rounded-lg shrink-0">
              <MessageSquare size={18} />
            </Button>
          </PermissionGate>
        </div>
      </header>

      {/* 2. Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Sidebar: Settings/Metadata */}
        <aside className="w-[380px] border-r border-gray-100 overflow-y-auto bg-white p-8">
          <div className="space-y-10">
            
            {/* PERFORMANCE GAUGE */}
            <div className="flex flex-col items-center py-6 bg-slate-50/50 rounded-3xl border border-gray-50">
               <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-6">Achievement Rate</span>
               <div className="relative w-36 h-36">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="72" cy="72" r="66" stroke="currentColor" strokeWidth="10" fill="transparent" className="text-gray-100" />
                    <circle
                      cx="72"
                      cy="72"
                      r="66"
                      stroke="currentColor"
                      strokeWidth="10"
                      strokeDasharray={414.7}
                      strokeDashoffset={414.7 - (parseFloat(getLatestRate()) || 0) / 100 * 414.7}
                      strokeLinecap="round"
                      fill="transparent"
                      className="text-primary transition-all duration-1000 shadow-lg"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-black text-gray-800 tracking-tighter">{getLatestRate()}</span>
                  </div>
               </div>
            </div>

            {/* METADATA LIST */}
            <div className="space-y-5">
               {[
                 { label: "Type", value: indicator.dataType === IndicatorDataType.RATIO ? "Numerator / Denominator" : (indicator.dataType === IndicatorDataType.NUMBER ? "Quantitative" : (indicator.dataType === IndicatorDataType.PERCENTAGE ? "Percentage" : (indicator.dataType === IndicatorDataType.QUALITATIVE ? "Qualitative" : indicator.dataType || "Quantitative"))) },
                 { label: "Data entry input", value: indicator.metadata?.dataEntryInput || "Enter progress only" },
                 { label: "Relationship between Progress and Cumulative values", value: indicator.metadata?.progressCumulativeRelation || "Dependent" },
                 { label: "Baseline value", value: indicator.baselineValue ?? 0 },
                 { label: "Baseline date", value: indicator.metadata?.baselineDate || "N/A" },
                 { label: "Measuring unit", value: indicator.unit || "Number" },
                 { label: "Frequency", value: indicator.frequency || "Quarterly" },
               ].map((item, idx) => (
                 <div key={idx} className="flex flex-col gap-1.5 py-1 border-b border-gray-50 last:border-0 group cursor-default">
                   <span className="text-[10px] font-bold text-gray-400 uppercase group-hover:text-primary transition-colors">{item.label}</span>
                   <span className="text-[13px] font-bold text-gray-700 leading-tight">{item.value}</span>
                 </div>
               ))}
            </div>
          </div>
        </aside>

        {/* Main Section: History & Results */}
        <main className="flex-1 bg-slate-50/30 overflow-y-auto p-12">
           <div className="max-w-6xl mx-auto space-y-10">
              
              <div className="flex items-center justify-between">
                 <div className="flex flex-col">
                    <h2 className="text-3xl font-light text-primary tracking-tight">History</h2>
                    <p className="text-xs font-bold text-gray-400 mt-1">Timeline of historical actual values and performance rates.</p>
                 </div>
                 <div className="flex items-center gap-3">
                    <PermissionGate permission="indicators.edit">
                      <Button 
                        variant="outline" 
                        onClick={() => setIsAddResultOpen(true)}
                        className="h-10 rounded-full bg-white border-gray-200 text-primary font-bold text-[11px] gap-2 px-6 uppercase shadow-sm border-2"
                      >
                        <Plus size={16} /> Add Actual Value
                        <ChevronDown size={14} />
                      </Button>
                    </PermissionGate>
                 </div>
              </div>

              {/* SAVED NOTIFICATION (Matches UI) */}
              <div className="flex items-center gap-2 text-green-500 font-bold text-[13px] animate-in fade-in duration-500">
                 <Check size={16} strokeWidth={3} /> Saved!
              </div>

              {/* TABLE */}
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                 <Table className="w-full text-left border-collapse">
                    <TableHeader>
                      <TableRow className="bg-gray-50/50 border-b border-gray-100 hover:bg-transparent">
                        <TableHead className="py-3 px-8 text-[10px] font-bold text-gray-400 uppercase">Date</TableHead>
                        <TableHead className="py-3 px-6 text-[10px] font-bold text-gray-400 uppercase text-right">Progress</TableHead>
                        <TableHead className="py-3 px-6 text-[10px] font-bold text-gray-400 uppercase text-right">Cumulative</TableHead>
                        <TableHead className="py-3 px-6 text-[10px] font-bold text-gray-400 uppercase text-center">Rate</TableHead>
                        <TableHead className="py-3 px-8 text-[10px] font-bold text-gray-400 uppercase">Notes</TableHead>
                        <TableHead className="py-3 px-8 w-20 text-[10px] font-bold text-gray-400 uppercase text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="divide-y divide-gray-50">
                      {results.map((res, i) => {
                        const rate = calculateRate(res.actualValue, indicator.targetValue || 0);

                        return (
                          <TableRow key={res.id} className={cn(
                            "group transition-colors hover:bg-gray-50/30",
                            i === 0 && "bg-primary/5"
                          )}>
                            <TableCell className="py-4 px-8">
                               <div className="flex flex-col">
                                  <span className="text-[13px] font-bold text-gray-700">
                                    {format(new Date(res.periodStartDate), "yyyy 'Q'q")}
                                  </span>
                                  <span className="text-[10px] text-gray-400 font-bold uppercase">{format(new Date(res.periodStartDate), "MMM d, yyyy")}</span>
                               </div>
                            </TableCell>
                            <TableCell className="py-4 px-6">
                               <div className="w-full flex flex-col items-end">
                                  <InlineEdit 
                                    value={res.actualValue} 
                                    className="text-primary text-[13px] min-w-[60px]"
                                    onSave={(val) => updateResult.mutate({ id: res.id, actualValue: parseFloat(val) })}
                                  />
                                  <div className="flex items-center gap-1 text-[9px] font-bold text-gray-300 mt-1 uppercase">
                                     <ArrowUpRight size={10} /> Trend
                                  </div>
                               </div>
                            </TableCell>
                            <TableCell className="py-4 px-6 text-right">
                               <span className="text-[13px] font-bold text-gray-600">
                                 {res.actualValue}
                               </span>
                            </TableCell>
                            <TableCell className="py-4 px-6 text-center">
                               <span className={cn(
                                 "inline-flex items-center justify-center min-w-[50px] px-2 py-1 rounded-md text-[10px] font-bold",
                                 rate === "N/A" ? "bg-gray-100 text-gray-400" : "bg-primary/10 text-primary"
                               )}>
                                 {rate}
                               </span>
                            </TableCell>
                            <TableCell className="py-4 px-8">
                               <InlineEdit 
                                 value={res.comment || "Click to add note"} 
                                 className="text-xs text-gray-500 italic font-medium min-w-[150px]"
                                 onSave={(val) => updateResult.mutate({ id: res.id, comment: val })}
                               />
                            </TableCell>
                            <TableCell className="py-4 px-8">
                              <PermissionGate permission="indicators.delete">
                               <div className="flex items-center justify-end">
                                  <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    onClick={() => deleteResult.mutate(res.id)}
                                    className="h-8 w-8 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                  >
                                    <Trash2 size={14} />
                                  </Button>
                               </div>
                              </PermissionGate>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                      
                      {/* FIXED ROW: Baseline */}
                      <TableRow className="bg-gray-50/30 hover:bg-gray-50/30">
                        <TableCell className="py-4 px-8 text-[13px] font-bold text-gray-500">Baseline</TableCell>
                        <TableCell className="py-4 px-6 text-right font-bold text-gray-400">-</TableCell>
                        <TableCell className="py-4 px-6 text-right font-bold text-primary">
                           <span className="border-b border-dashed border-primary/30">{indicator.baselineValue ?? 0}</span>
                        </TableCell>
                        <TableCell className="py-4 px-6 text-center font-bold text-[10px] text-gray-300">N/A</TableCell>
                        <TableCell className="py-4 px-8 text-xs text-gray-400 italic font-medium">Initial state</TableCell>
                        <TableCell className="py-4 px-8"></TableCell>
                      </TableRow>
                    </TableBody>
                 </Table>
              </div>
           </div>
        </main>
      </div>

      {/* Add Result Dialog */}
      <Dialog open={isAddResultOpen} onOpenChange={setIsAddResultOpen}>
        <DialogContent className="sm:max-w-[450px] rounded-[24px] border-none shadow-2xl p-0 overflow-hidden">
          <div className="bg-primary p-6 text-white">
             <DialogTitle className="text-xl font-bold flex items-center gap-2">
                <Plus size={20} strokeWidth={3} /> Add Actual Value
             </DialogTitle>
             <p className="text-white/70 text-xs font-medium mt-1">Submit current period results for this indicator.</p>
          </div>
          <div className="p-8 space-y-6">
            <div className="space-y-2">
              <Label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Value</Label>
              <Input
                type="number"
                value={newResult.actualValue}
                onChange={(e) => setNewResult({...newResult, actualValue: e.target.value})}
                className="h-11 border-gray-100 rounded-xl focus:ring-primary transition-all bg-slate-50 border-2"
                placeholder="0.00"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Period Start</Label>
                <Input
                  type="date"
                  value={newResult.periodStartDate}
                  onChange={(e) => setNewResult({...newResult, periodStartDate: e.target.value})}
                  className="h-11 border-gray-100 rounded-xl bg-slate-50 border-2"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Period End</Label>
                <Input
                  type="date"
                  value={newResult.periodEndDate}
                  onChange={(e) => setNewResult({...newResult, periodEndDate: e.target.value})}
                  className="h-11 border-gray-100 rounded-xl bg-slate-50 border-2"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Notes</Label>
              <Textarea
                value={newResult.comment}
                onChange={(e) => setNewResult({...newResult, comment: e.target.value})}
                placeholder="Add any context or notes..."
                className="min-h-[100px] border-gray-100 rounded-xl bg-slate-50 border-2 resize-none p-4"
              />
            </div>
          </div>
          <div className="p-6 bg-slate-50 border-t border-gray-100 flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setIsAddResultOpen(false)} className="font-bold text-gray-500 px-6 uppercase text-[10px]">Cancel</Button>
            <Button onClick={handleAddResult} className="bg-primary hover:bg-primary/90 rounded-xl px-8 font-bold uppercase text-[10px] h-10 shadow-lg shadow-primary/20">Save Data Entry</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
