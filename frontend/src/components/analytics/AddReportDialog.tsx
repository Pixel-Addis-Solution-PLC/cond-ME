import { useState } from "react";
import { X, ChevronDown, Check, AlertCircle } from "lucide-react";
import { cn } from "../../lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "../ui/select";
import { useCreateReport } from "../../hooks/useReports";
import type { Report } from "../../types/index";

interface AddReportDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function AddReportDialog({ isOpen, onOpenChange }: AddReportDialogProps) {
  const [title, setTitle] = useState("");
  const [dataset, setDataset] = useState("");
  const [outputType, setOutputType] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const createReport = useCreateReport();

  const handleSave = () => {
    const newErrors: Record<string, string> = {};
    if (!title.trim()) newErrors.title = "This field is required";
    if (!dataset) newErrors.dataset = "Required";
    if (!outputType) newErrors.outputType = "Required";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    createReport.mutate({
      title,
      dataset,
      outputType,
    }, {
      onSuccess: () => {
        onOpenChange(false);
        setTitle("");
        setDataset("");
        setOutputType("");
        setErrors({});
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] p-0 rounded-none border-none shadow-2xl overflow-hidden">
        <DialogHeader className="bg-[#00bcd4] text-white p-6 relative flex-row items-center gap-4 space-y-0">
          <button 
             onClick={() => onOpenChange(false)}
             className="w-10 h-10 -ml-2 hover:bg-black/10 flex items-center justify-center transition-colors shrink-0"
          >
             <X size={24} strokeWidth={2.5} />
          </button>
          <DialogTitle className="text-[22px] font-medium tracking-tight">Create a new report</DialogTitle>
        </DialogHeader>
        
        <div className="p-10 space-y-8">
          {/* Title Field */}
          <div className="space-y-2">
            <label className="text-[13px] font-bold text-gray-700 flex items-center gap-1">
               Title <span className="text-red-500">*</span>
            </label>
            <Input 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={cn(
                "h-10 rounded-sm border-gray-300 focus-visible:ring-0 focus:border-[#00bcd4] transition-all",
                errors.title && "border-red-500"
              )}
              placeholder=""
            />
            <div className="flex justify-between items-center px-0.5">
               <span className="text-[11px] text-gray-400 font-medium">{title.length} / 255 characters</span>
                {errors.title && (
                   <span className="text-[11px] text-red-500 font-bold flex items-center gap-1">
                      <AlertCircle size={12} /> {errors.title}
                   </span>
                )}
            </div>
          </div>

          {/* Dataset Field */}
          <div className="space-y-2">
            <label className="text-[13px] font-bold text-gray-700 flex items-center gap-1">
               Dataset <span className="text-red-500">*</span>
            </label>
            <Select value={dataset} onValueChange={(val) => setDataset(val || "")}>
              <SelectTrigger className={cn(
                "h-10 rounded-sm border-gray-300 focus:ring-0 focus:border-[#00bcd4]",
                errors.dataset && "border-red-500"
              )}>
                <SelectValue placeholder="" />
              </SelectTrigger>
              <SelectContent className="rounded-sm border-gray-200">
                <SelectGroup>
                  <SelectLabel className="px-4 py-2 text-[12px] font-bold text-black border-b border-gray-100 bg-gray-50/50">Custom Forms</SelectLabel>
                  <SelectItem value="trtrtrt" className="py-2.5 font-medium">trtrtrt</SelectItem>
                </SelectGroup>
                <SelectGroup>
                  <SelectLabel className="px-4 py-2 text-[12px] font-bold text-black border-b border-gray-100 bg-gray-50/50">Activities</SelectLabel>
                  <SelectItem value="Activity List" className="py-2.5 font-medium">Activity List</SelectItem>
                  <SelectItem value="Activity Milestones" className="py-2.5 font-medium">Activity Milestones</SelectItem>
                </SelectGroup>
                <SelectGroup>
                  <SelectLabel className="px-4 py-2 text-[12px] font-bold text-black border-b border-gray-100 bg-gray-50/50">Projects</SelectLabel>
                  <SelectItem value="Project List" className="py-2.5 font-medium">Project List</SelectItem>
                </SelectGroup>
                <SelectGroup>
                  <SelectLabel className="px-4 py-2 text-[12px] font-bold text-black border-b border-gray-100 bg-gray-50/50">Indicators</SelectLabel>
                  <SelectItem value="Indicator Values" className="py-2.5 font-medium">Indicator Values</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            {errors.dataset && (
              <span className="text-[11px] text-red-500 font-bold flex items-center gap-1">
                <AlertCircle size={12} /> {errors.dataset}
              </span>
            )}
          </div>

          {/* Output Type */}
          <div className="space-y-2">
            <label className="text-[13px] font-bold text-gray-700 flex items-center gap-1">
               Output type <span className="text-red-500">*</span>
            </label>
            <Select value={outputType} onValueChange={(val) => setOutputType(val || "")}>
              <SelectTrigger className={cn(
                "h-10 rounded-sm border-gray-300 focus:ring-0 focus:border-[#00bcd4]",
                errors.outputType && "border-red-500"
              )}>
                <SelectValue placeholder="" />
              </SelectTrigger>
              <SelectContent className="rounded-sm border-gray-200">
                <SelectItem value="Standard table" className="py-2.5 font-medium">Standard table</SelectItem>
                <SelectItem value="Pivot table" className="py-2.5 font-medium">Pivot table</SelectItem>
                <SelectItem value="Pie chart" className="py-2.5 font-medium">Pie chart</SelectItem>
                <SelectItem value="Vertical bar chart" className="py-2.5 font-medium">Vertical bar chart</SelectItem>
                <SelectItem value="Vertical stacked bar chart" className="py-2.5 font-medium">Vertical stacked bar chart</SelectItem>
                <SelectItem value="Horizontal bar chart" className="py-2.5 font-medium">Horizontal bar chart</SelectItem>
                <SelectItem value="Horizontal stacked bar chart" className="py-2.5 font-medium">Horizontal stacked bar chart</SelectItem>
                <SelectItem value="Line chart" className="py-2.5 font-medium">Line chart</SelectItem>
                <SelectItem value="Geographic distribution" className="py-2.5 font-medium">Geographic distribution</SelectItem>
                <SelectItem value="Geographic location" className="py-2.5 font-medium">Geographic location</SelectItem>
                <SelectItem value="Icon chart" className="py-2.5 font-medium">Icon chart</SelectItem>
              </SelectContent>
            </Select>
            {errors.outputType && (
              <span className="text-[11px] text-red-500 font-bold flex items-center gap-1">
                <AlertCircle size={12} /> {errors.outputType}
              </span>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-center pt-4">
              <Button 
                onClick={handleSave}
                disabled={createReport.isPending}
                className="rounded-full px-10 border-2 border-[#00bcd4] bg-white text-[#00bcd4] hover:bg-[#00bcd4]/5 font-bold uppercase tracking-widest text-[11px] transition-all"
              >
                {createReport.isPending ? "SAVING..." : "SAVE"}
              </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
