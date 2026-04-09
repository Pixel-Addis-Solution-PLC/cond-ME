import { BarChart3, Loader2 } from "lucide-react";
import { useIndicator } from "../../hooks/useIndicators";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface IndicatorReportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  indicatorId: string | null;
}

export default function IndicatorReportDialog({
  isOpen,
  onClose,
  indicatorId
}: IndicatorReportDialogProps) {
  const { data: indicator, isLoading } = useIndicator(indicatorId || "");

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BarChart3 size={20} className="text-[#48c1cf]" /> 
            Performance Report
          </DialogTitle>
          {indicator?.name && (
             <p className="text-sm text-gray-500 font-medium">{indicator.name}</p>
          )}
        </DialogHeader>

        <div className="py-4">
          {isLoading ? (
             <div className="flex justify-center p-8">
               <Loader2 className="animate-spin text-gray-400" size={24} />
             </div>
          ) : (
            <div className="h-[400px] flex items-center justify-center bg-gray-50 rounded-2xl border-2 border-dashed border-gray-100">
               <div className="text-center p-6">
                  <BarChart3 size={48} className="mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500 font-medium text-lg">Trend visualization and automated reports</p>
                  <p className="text-gray-400 text-sm mt-2">This module will be available in the next release.</p>
               </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
