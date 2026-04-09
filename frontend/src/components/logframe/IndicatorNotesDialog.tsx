import { useState } from "react";
import { format } from "date-fns";
import { MessageSquare, Loader2 } from "lucide-react";

import { useIndicator } from "../../hooks/useIndicators";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface IndicatorNotesDialogProps {
  isOpen: boolean;
  onClose: () => void;
  indicatorId: string | null;
}

export default function IndicatorNotesDialog({
  isOpen,
  onClose,
  indicatorId
}: IndicatorNotesDialogProps) {
  const { data: indicator, isLoading } = useIndicator(indicatorId || "");

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare size={20} className="text-[#48c1cf]" /> 
            Notes & Comments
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
            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
              {indicator?.results?.filter(r => r.comment).map((res) => (
                <div key={res.id} className="p-4 bg-slate-50 rounded-lg border border-gray-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-[#48c1cf] uppercase">
                      {format(new Date(res.periodStartDate), "MMMM yyyy")}
                    </span>
                    <span className="text-[10px] text-gray-400">
                      {format(new Date(res.periodStartDate), "PPp")}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 leading-relaxed italic">"{res.comment}"</p>
                </div>
              ))}
              {(!indicator?.results || indicator.results.filter(r => r.comment).length === 0) && (
                <div className="py-12 text-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-100">
                  <MessageSquare size={40} className="mx-auto text-gray-200 mb-4" />
                  <p className="text-gray-400 font-bold text-sm">No notes have been added yet</p>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
