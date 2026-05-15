import { useState, useEffect } from "react";
import { Copy, Loader2, AlertTriangle } from "lucide-react";
import { useDuplicateLogframeNode } from "../../hooks/useLogframe";
import { getApiErrorMessage } from "../../lib/utils";
import { useToast } from "../../hooks/use-toast";

// Shadcn UI
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";

interface DuplicateActivityDialogProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  activity: {
    id: string;
    title: string;
    code?: string;
    metadata?: any;
  };
}

export default function DuplicateActivityDialog({
  isOpen,
  onClose,
  projectId,
  activity,
}: DuplicateActivityDialogProps) {
  const { toast } = useToast();
  const [title, setTitle] = useState(`${activity.title} (Copy)`);
  const [code, setCode] = useState(activity.code || "");
  const [description, setDescription] = useState(activity.metadata?.description || "");
  const [includeItems, setIncludeItems] = useState<string[]>([
    "Assignee",
    "Locations",
    "Coordinates",
    "Activity Types",
    "Cross-Cutting Issues",
    "Responsible(s)",
    "Planned workplan",
    "Status and statuses history",
    "Planned implementation tracking",
  ]);

  const duplicateNode = useDuplicateLogframeNode(projectId);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(`${activity.title} (Copy)`);
    setCode(activity.code || "");
    setDescription(activity.metadata?.description || "");
  }, [isOpen, activity.id, activity.title, activity.code, activity.metadata?.description]);

  const toggleItem = (item: string) => {
    setIncludeItems((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const handleDuplicate = () => {
    duplicateNode.mutate(
      {
        id: activity.id,
        title: title.trim(),
        code: code.trim() || undefined,
        includeItems,
      },
      {
        onSuccess: () => {
          toast({
            title: "Activity duplicated",
            description: `"${title.trim()}" was added to the logframe.`,
          });
          onClose();
        },
        onError: (err: unknown) => {
          toast({
            variant: "destructive",
            title: "Duplicate failed",
            description: getApiErrorMessage(err, "Could not duplicate this activity."),
          });
        },
      }
    );
  };

  const itemsToDuplicate = [
    "Assignee",
    "Locations",
    "Coordinates",
    "Activity Types",
    "Cross-Cutting Issues",
    "Responsible(s)",
    "Planned workplan",
    "Actual workplan",
    "Status and statuses history",
    "Planned implementation tracking",
    "Actual implementation tracking",
    "Files",
  ];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[600px] p-0 overflow-hidden border-none shadow-2xl rounded-[32px] bg-white">
        <DialogHeader className="px-10 pt-10 pb-6 bg-white shrink-0">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shadow-inner">
               <Copy size={24} strokeWidth={2.5} />
            </div>
            <div className="flex flex-col text-left">
              <DialogTitle className="text-2xl font-black text-gray-900 tracking-tight">Duplicate Activity</DialogTitle>
              <p className="text-[11px] text-gray-400 font-bold mt-1">Selective cloning of activity data</p>
            </div>
          </div>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh] px-10">
          <div className="space-y-8 pb-8">
            <div className="space-y-6 bg-gray-50/50 p-6 rounded-3xl border border-gray-100">
               <div className="space-y-2">
                  <Label className="text-[11px] font-bold text-gray-400">Target activity</Label>
                  <p className="text-sm font-black text-gray-700 leading-tight">{activity.title}</p>
               </div>

               <div className="grid grid-cols-3 gap-6">
                  <div className="col-span-1 space-y-3">
                     <Label className="text-[11px] font-bold text-gray-400 flex items-center gap-1.5">
                        New code <span className="text-gray-400 font-medium">(optional)</span>
                     </Label>
                     <Input 
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        className="h-12 border-2 border-white bg-white rounded-xl text-sm font-bold text-gray-700 shadow-sm focus:border-primary/30 transition-all"
                        placeholder="e.g. ACT-101"
                     />
                  </div>
                  <div className="col-span-2 space-y-3">
                     <Label className="text-[11px] font-bold text-gray-400 flex items-center gap-1.5">
                        New title <span className="text-red-400 font-bold">*</span>
                     </Label>
                     <Input 
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="h-12 border-2 border-white bg-white rounded-xl text-sm font-bold text-gray-700 shadow-sm focus:border-primary/30 transition-all"
                        placeholder="Enter new title..."
                     />
                  </div>
               </div>
               
               <div className="space-y-3">
                  <Label className="text-[11px] font-bold text-gray-400">New description</Label>
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="min-h-[100px] border-2 border-white bg-white rounded-2xl text-sm font-medium text-gray-600 focus:border-primary/30 transition-all resize-none shadow-sm"
                    placeholder="Enter description..."
                  />
               </div>
            </div>

            <div className="space-y-6">
               <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-gray-100" />
                  <h3 className="text-[11px] font-bold text-gray-400 whitespace-nowrap">
                    Clone configuration
                  </h3>
                  <div className="h-px flex-1 bg-gray-100" />
               </div>
               
               <div className="grid grid-cols-2 gap-x-10 gap-y-5 px-4">
                  {itemsToDuplicate.map((item) => (
                    <div key={item} className="flex items-center space-x-3 group cursor-pointer" onClick={() => toggleItem(item)}>
                      <Checkbox 
                        id={item} 
                        checked={includeItems.includes(item)}
                        className="border-2 border-gray-200 data-[state=checked]:bg-primary data-[state=checked]:border-primary w-5 h-5 rounded-lg transition-all"
                      />
                      <label
                        htmlFor={item}
                        className="text-xs font-bold text-gray-500 group-hover:text-gray-900 transition-colors cursor-pointer"
                      >
                        {item}
                      </label>
                    </div>
                  ))}
               </div>
            </div>

            <div className="p-5 bg-orange-50/50 rounded-2xl border border-orange-100 flex items-start gap-4 shadow-sm">
               <div className="w-8 h-8 rounded-xl bg-orange-100/50 flex items-center justify-center text-orange-500 shrink-0">
                  <AlertTriangle size={18} strokeWidth={2.5} />
               </div>
               <p className="text-[11px] text-orange-800 font-bold leading-relaxed pr-4">
                  Note: Indicators attached to this activity will <span className="underline decoration-orange-300 underline-offset-2">not</span> be duplicated. Each indicator must be managed separately.
               </p>
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="p-8 bg-gray-50/50 border-t border-gray-100 sm:justify-center">
            <Button
              onClick={handleDuplicate}
              disabled={!title.trim() || duplicateNode.isPending}
              className="w-full max-w-[300px] h-14 bg-primary text-white text-[12px] font-bold rounded-2xl shadow-xl shadow-primary/20 hover:bg-primary/90 hover:shadow-2xl transition-all disabled:opacity-50 active:scale-[0.98] flex items-center gap-3 overflow-hidden group"
            >
              {duplicateNode.isPending ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <Copy size={18} strokeWidth={3} className="group-hover:scale-125 transition-transform" />
              )}
              <span>Save duplicate</span>
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
