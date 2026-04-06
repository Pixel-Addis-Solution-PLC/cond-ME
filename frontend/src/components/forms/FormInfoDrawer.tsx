import { useState } from "react";
import { X, Check, Loader2, Info } from "lucide-react";
import { cn } from "../../lib/utils";
import type { FormDefinition } from "../../types";
import { useUpdateForm } from "../../hooks/useForms";

// Shadcn UI Imports
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "../../components/ui/switch";

interface FormInfoDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  formInfo: FormDefinition;
}

export default function FormInfoDrawer({ isOpen, onClose, formInfo }: FormInfoDrawerProps) {
  const updateForm = useUpdateForm();
  const [formData, setFormData] = useState({
    title: formInfo.title || "",
    description: formInfo.description || "",
    tags: (formInfo.tags || []).join(", "),
    singular: formInfo.labels?.singular || "Record",
    plural: formInfo.labels?.plural || "Records",
    assignQr: formInfo.assignQrCode || false,
    showMenu: formInfo.showInMainMenu || false,
  });

  const handleSave = () => {
    updateForm.mutate({
      id: formInfo.id,
      title: formData.title,
      description: formData.description,
      metadata: {
        ...formInfo.metadata,
        labels: {
          singular: formData.singular,
          plural: formData.plural
        },
        assignQrCode: formData.assignQr,
        showInMainMenu: formData.showMenu
      }
    }, {
      onSuccess: () => {
        onClose();
      }
    });
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="p-0 sm:max-w-[700px] border-l border-gray-100 flex flex-col h-full bg-white">
        <SheetHeader className="h-16 px-8 border-b border-gray-100 flex-row items-center gap-4 space-y-0 sticky top-0 bg-white z-10 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
             <Info size={20} strokeWidth={2.5} />
          </div>
          <div className="flex flex-col text-left">
            <SheetTitle className="text-xl font-bold text-gray-900 leading-none">
              Edit form settings
            </SheetTitle>
            <p className="text-[10px] text-gray-400 font-bold mt-1">
               Update metadata and visibility
            </p>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-10 py-6 space-y-6 scrollbar-thin">
          <section className="space-y-3">
            <Label className="text-[11px] font-bold text-gray-400">
               Title <span className="text-red-400">*</span>
            </Label>
            <Input 
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="h-12 border-2 border-gray-100 rounded-xl text-sm font-bold text-gray-700 focus:border-primary/30 transition-all"
            />
          </section>

          <section className="space-y-3">
            <Label className="text-[11px] font-bold text-gray-400">Description</Label>
            <Textarea 
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="min-h-[100px] border-2 border-gray-100 rounded-xl text-sm font-medium text-gray-600 bg-gray-50/10 focus:border-primary/30 transition-all resize-none shadow-sm"
            />
          </section>

          <div className="space-y-6 pt-4 border-t border-gray-50">
            <Label className="text-[11px] font-bold text-gray-700 block">
               Record labels
            </Label>
            
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-3">
                <Label className="text-[11px] font-bold text-gray-400">Singular</Label>
                <Input
                  value={formData.singular}
                  onChange={(e) => setFormData({ ...formData, singular: e.target.value })}
                  className="h-11 border-2 border-gray-100 rounded-xl text-sm font-bold text-gray-700"
                />
              </div>

              <div className="space-y-3">
                <Label className="text-[11px] font-bold text-gray-400">Plural</Label>
                <Input
                  value={formData.plural}
                  onChange={(e) => setFormData({ ...formData, plural: e.target.value })}
                  className="h-11 border-2 border-gray-100 rounded-xl text-sm font-bold text-gray-700"
                />
              </div>
            </div>
          </div>

          <div className="space-y-6 pt-4 border-t border-gray-50">
            <div className="flex items-center justify-between group cursor-pointer" onClick={() => setFormData({ ...formData, assignQr: !formData.assignQr })}>
              <div className="space-y-1">
                <Label className="text-[11px] font-bold text-gray-700 cursor-pointer">Assign QR code</Label>
                <p className="text-[10px] text-gray-400 font-bold">In individual records</p>
              </div>
              <Switch checked={formData.assignQr} onCheckedChange={(val: boolean) => setFormData({ ...formData, assignQr: val })} />
            </div>

            <div className="flex items-center justify-between group cursor-pointer" onClick={() => setFormData({ ...formData, showMenu: !formData.showMenu })}>
              <div className="space-y-1">
                <Label className="text-[11px] font-bold text-gray-700 cursor-pointer">Main menu visibility</Label>
                <p className="text-[10px] text-gray-400 font-bold">Show in the side navigation</p>
              </div>
              <Switch checked={formData.showMenu} onCheckedChange={(val: boolean) => setFormData({ ...formData, showMenu: val })} />
            </div>
          </div>
        </div>

        <div className="p-8 bg-gray-50/50 border-t border-gray-100 flex justify-center sticky bottom-0 z-10 shrink-0">
          <Button
            variant="brand"
            size="lg"
            className="w-full h-11 rounded-xl shadow-md font-bold"
            onClick={handleSave}
            disabled={updateForm.isPending || !formData.title.trim()}
          >
            {updateForm.isPending ? (
              <Loader2 className="animate-spin" size={18} />
            ) : (
              <Check size={18} />
            )}
            <span>{updateForm.isPending ? "Saving..." : "Save updated information"}</span>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
