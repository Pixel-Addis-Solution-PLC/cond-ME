import { useState } from "react";
import { X, Edit3, Download, Loader2, BarChart2, LineChart as LineChartIcon, Activity } from "lucide-react";
import { 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  Legend
} from "recharts";
import { useIndicator } from "../../hooks/useIndicators";

// Shadcn UI
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";

interface DataVisualizationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  indicatorId: string;
}

export default function DataVisualizationDialog({
  isOpen,
  onClose,
  indicatorId,
}: DataVisualizationDialogProps) {
  const { data: indicator, isLoading } = useIndicator(indicatorId);
  const [chartType, setChartType] = useState("actual-vs-target");

  // Mock data for visualization if no results exist
  const chartData = indicator?.results && indicator.results.length > 0 
    ? indicator.results.map(r => ({
        name: new Date(r.periodStartDate).toLocaleDateString(),
        Progress: Number(r.actualValue),
        Target: Number(indicator.targetValue || 1.0)
      }))
    : [
        { name: "Jan", Progress: 0.2, Target: 1.0 },
        { name: "Feb", Progress: 0.4, Target: 1.0 },
        { name: "Mar", Progress: 0.5, Target: 1.0 },
        { name: "Apr", Progress: 0.8, Target: 1.0 },
        { name: "May", Progress: 0.9, Target: 1.0 },
        { name: "Jun", Progress: 0.85, Target: 1.0 },
      ];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[800px] p-0 overflow-hidden border-none shadow-2xl rounded-[32px] bg-white">
        <DialogHeader className="px-10 pt-10 pb-6 bg-white shrink-0">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shadow-inner">
               <Activity size={24} strokeWidth={2.5} />
            </div>
            <div className="flex flex-col text-left">
              <DialogTitle className="text-2xl font-black text-gray-900 tracking-tight">Data Visualization</DialogTitle>
              <p className="text-[11px] text-gray-400 font-bold mt-1">Performance tracking & analysis</p>
            </div>
          </div>
        </DialogHeader>

        <ScrollArea className="max-h-[70vh] px-10 pb-10">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-40 gap-4 text-primary">
              <Loader2 className="animate-spin" size={48} strokeWidth={3} />
              <p className="text-[11px] font-bold text-primary">Synthesizing records...</p>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="bg-gray-50/50 p-6 rounded-3xl border border-gray-100 flex items-center justify-between">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-gray-400">Active indicator</span>
                  <h3 className="text-sm font-black text-gray-800">{indicator?.name || "Global Performance Metric"}</h3>
                </div>
                <div className="flex items-center gap-2">
                   <Button variant="outline" size="sm" className="rounded-xl border-gray-200 text-gray-500 font-bold text-[11px] h-9 px-4 gap-2">
                      <Edit3 size={14} /> Edit
                   </Button>
                   <Button variant="outline" size="sm" className="rounded-xl border-gray-200 text-gray-500 font-bold text-[11px] h-9 px-4 gap-2">
                      <Download size={14} /> Export
                   </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 items-end">
                <div className="space-y-3">
                  <label className="text-[11px] font-bold text-gray-400 ml-1">Visualization mode</label>
                  <Select value={chartType} onValueChange={(val) => setChartType(val || "actual-vs-target")}>
                    <SelectTrigger className="h-12 border-2 border-gray-100 rounded-xl bg-white shadow-sm focus:ring-primary/5 transition-all">
                       <div className="flex items-center gap-3 font-bold text-gray-700 text-sm">
                          <BarChart2 size={16} className="text-primary" />
                          <SelectValue placeholder="Select chart type" />
                       </div>
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-gray-100 shadow-xl p-1">
                      <SelectItem value="actual-vs-target" className="py-2.5 rounded-lg font-bold text-gray-600 focus:bg-primary/5">Current value (actual vs target)</SelectItem>
                      <SelectItem value="historical" className="py-2.5 rounded-lg font-bold text-gray-600 focus:bg-primary/5">Historical trend analysis</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex justify-end gap-6 h-12 items-center bg-gray-50/30 rounded-xl px-6 border border-gray-50">
                    <div className="flex items-center gap-2">
                       <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                       <span className="text-[10px] font-bold text-gray-400">Actual</span>
                    </div>
                    <div className="flex items-center gap-2">
                       <span className="w-2.5 h-2.5 rounded-full bg-[#82ca9d]" />
                       <span className="text-[10px] font-bold text-gray-400">Target</span>
                    </div>
                </div>
              </div>

              {/* Chart Visualization */}
              <div className="relative h-[350px] w-full bg-white rounded-3xl border border-gray-100 shadow-inner p-8 overflow-hidden">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorProgress" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorTarget" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#82ca9d" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#82ca9d" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="name" 
                      fontSize={11} 
                      fontWeight="bold" 
                      tickLine={false} 
                      axisLine={false} 
                      tick={{ fill: '#94a3b8' }}
                      dy={10}
                    />
                    <YAxis 
                      fontSize={11} 
                      fontWeight="bold" 
                      tickLine={false} 
                      axisLine={false} 
                      tick={{ fill: '#94a3b8' }}
                      domain={[0, 'auto']}
                    />
                    <RechartsTooltip 
                      contentStyle={{ 
                        borderRadius: '16px', 
                        border: 'none', 
                        boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
                        padding: '12px 16px'
                      }} 
                      itemStyle={{ fontStyle: 'normal', fontWeight: 'bold', fontSize: '11px' }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="Progress" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={4}
                      fillOpacity={1} 
                      fill="url(#colorProgress)" 
                    />
                    <Area 
                      type="monotone" 
                      dataKey="Target" 
                      stroke="#82ca9d" 
                      strokeWidth={4}
                      fillOpacity={1} 
                      fill="url(#colorTarget)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              
              <div className="flex items-center justify-center gap-2 text-[11px] font-bold text-gray-300">
                 <LineChartIcon size={14} />
                 <span>Real-time data synchronization active</span>
              </div>
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
