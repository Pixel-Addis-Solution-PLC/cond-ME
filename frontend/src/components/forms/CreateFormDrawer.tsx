import { useState } from "react";
import { X, AlertTriangle, Loader2, Check, Plus, FilePlus2 } from "lucide-react";
import { cn } from "../../lib/utils";
import { useCreateForm } from "../../hooks/useForms";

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

interface CreateFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CreateFormDrawer({ isOpen, onClose }: CreateFormDrawerProps) {
  const createForm = useCreateForm();
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    tags: "",
    singular: "record",
    plural: "records",
    assignQr: false,
    showMenu: false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSave = () => {
    if (!formData.title.trim()) {
      setErrors({ title: "Title is required" });
      return;
    }

    createForm.mutate({
      title: formData.title,
      description: formData.description,
      status: "DRAFT" as any,
      metadata: {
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
        setFormData({
          title: "",
          description: "",
          tags: "",
          singular: "record",
          plural: "records",
          assignQr: false,
          showMenu: false,
        });
      }
    });
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="p-0 sm:max-w-[700px] border-l border-gray-100 flex flex-col h-full bg-white">
        <SheetHeader className="h-16 px-8 border-b border-gray-100 flex-row items-center gap-4 space-y-0 sticky top-0 bg-white z-10 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-[#48c1cf]/10 text-[#48c1cf] flex items-center justify-center shrink-0">
             <FilePlus2 size={20} strokeWidth={2.5} />
          </div>
          <div className="flex flex-col text-left">
            <SheetTitle className="text-xl font-black text-gray-900 leading-none">
              Create Form
            </SheetTitle>
            <SheetTitle className="text-[11px] text-gray-400 font-bold mt-1">
               Build a new data collection tool
            </SheetTitle>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-10 py-8 space-y-8 scrollbar-thin">
          <section className="space-y-3">
            <Label className="text-[11px] font-bold text-gray-400">
               Title <span className="text-red-400">*</span>
            </Label>
            <Input 
              value={formData.title}
              onChange={(e) => {
                setFormData({ ...formData, title: e.target.value });
                if (e.target.value) setErrors({});
              }}
              className={cn("h-12 border-2 border-gray-100 rounded-xl text-sm font-bold text-gray-700 focus:border-[#48c1cf]/30 transition-all", errors.title && "border-red-200 bg-red-50/10")}
              placeholder="Enter form title..."
              autoFocus
            />
            {errors.title && (
              <div className="flex items-center gap-1 text-red-500 text-[10px] mt-1 font-bold">
                <AlertTriangle size={10} />
                {errors.title}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <Label className="text-[11px] font-bold text-gray-400">Description</Label>
            <Textarea 
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="min-h-[100px] border-2 border-gray-100 rounded-2xl text-sm font-medium text-gray-600 bg-gray-50/30 focus:border-[#48c1cf]/30 transition-all resize-none shadow-inner"
              placeholder="What is this form for?"
            />
          </section>

          <div className="space-y-6 pt-4 border-t border-gray-50">
            <Label className="text-[11px] font-bold text-gray-800 flex items-center gap-2">
               Record labels
            </Label>
            
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-3">
                <Label className="text-[11px] font-bold text-gray-400">Singular</Label>
                <Input
                  value={formData.singular}
                  onChange={(e) => setFormData({ ...formData, singular: e.target.value })}
                  className="h-12 border-2 border-gray-100 rounded-xl text-sm font-bold text-gray-700"
                />
              </div>

              <div className="space-y-3">
                <Label className="text-[11px] font-bold text-gray-400">Plural</Label>
                <Input
                  value={formData.plural}
                  onChange={(e) => setFormData({ ...formData, plural: e.target.value })}
                  className="h-12 border-2 border-gray-100 rounded-xl text-sm font-bold text-gray-700"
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

        <div className="p-8 bg-white border-t border-gray-100 flex justify-center sticky bottom-0 z-10 shrink-0">
          <Button
            variant="brand"
            size="xl"
            className="w-full"
            onClick={handleSave}
            disabled={createForm.isPending || !formData.title.trim()}
          >
            {createForm.isPending ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Check strokeWidth={4} />
            )}
            <span>Save form information</span>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
