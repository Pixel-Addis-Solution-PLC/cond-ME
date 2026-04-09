import { useState } from "react";
import { X, Plus, Trash2, HelpCircle, Save, Loader2, Type, Palette, Hash, Image as ImageIcon } from "lucide-react";
import { useCreateSystemList } from "../../hooks/useSystemLists";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "../../lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { SystemList, SystemListItem } from "../../types";

interface CreateSystemListDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (newList: SystemList) => void;
}

export default function CreateSystemListDrawer({
  isOpen,
  onClose,
  onCreated
}: CreateSystemListDrawerProps) {
  const [name, setName] = useState("");
  const [isDisaggregation, setIsDisaggregation] = useState(true);
  
  // Settings
  const [hasIcon, setHasIcon] = useState(true);
  const [hasColor, setHasColor] = useState(true);
  const [hasNumericValue, setHasNumericValue] = useState(true);
  const [hasAbbreviation, setHasAbbreviation] = useState(true);

  // Items
  const [items, setItems] = useState<SystemListItem[]>([
    { name: "", abbreviation: "", numericValue: null, color: "#000000", icon: "Database" }
  ]);

  const [errors, setErrors] = useState<{ name?: string }>({});

  const createList = useCreateSystemList();

  const handleAddItem = () => {
    setItems([...items, { name: "", abbreviation: "", numericValue: null, color: "#000000", icon: "Database" }]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const updateItem = (index: number, field: keyof SystemListItem, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const handleSave = () => {
    if (!name.trim()) {
      setErrors({ name: "The title cannot be empty" });
      return;
    }

    const payload: Partial<SystemList> = {
      name,
      isDisaggregation,
      hasIcon,
      hasColor,
      hasNumericValue,
      hasAbbreviation,
      items: items.filter(item => item.name.trim() !== "")
    };

    createList.mutate(payload, {
      onSuccess: (data) => {
        onCreated?.(data);
        onClose();
        setName("");
        setItems([{ name: "", abbreviation: "", numericValue: null, color: "#000000", icon: "Database" }]);
      }
    });
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="p-0 sm:max-w-[600px] border-l border-gray-100 flex flex-col h-full bg-white shadow-2xl overflow-hidden">
        {/* Custom Square Cyan Close Button */}
        <div className="absolute left-[-50px] top-6 z-50">
           <Button 
            onClick={onClose}
            className="w-[50px] h-[50px] bg-[#48c1cf] hover:bg-[#3db0bd] rounded-none flex items-center justify-center p-0 shadow-lg"
           >
             <X size={24} className="text-white" />
           </Button>
        </div>

        <SheetHeader className="px-10 pt-10 pb-6 shrink-0">
          <SheetTitle className="text-[28px] font-normal text-[#48c1cf]">
            Create a list
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-10 pb-20 scrollbar-thin">
          <div className="space-y-8">
            {/* Title */}
            <div className="space-y-1.5">
              <Label className="text-[14px] font-bold text-gray-700">
                Title <span className="text-red-500">*</span>
              </Label>
              <Input 
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors({});
                }}
                className={cn(
                  "h-10 border-gray-200 rounded-md focus:ring-1 focus:ring-red-400 transition-all",
                  errors.name && "border-red-500 focus:ring-red-500"
                )}
                placeholder=""
              />
              <div className="flex justify-between items-start">
               {errors.name && (
                  <div className="text-red-500 text-[12px] space-y-0.5 mt-1">
                    <p className="flex items-center gap-1"><X size={12} /> Required</p>
                    <p>The title cannot be empty</p>
                    <p>This field is required</p>
                  </div>
                )}
                <span className="text-[10px] text-gray-400 font-medium ml-auto mt-1">{name.length} / 255 characters</span>
              </div>
            </div>

            {/* List Settings */}
            <div className="space-y-3">
              <h4 className="text-[15px] font-bold text-gray-700">List settings</h4>
              <div className="flex items-center gap-3">
                <Checkbox 
                  id="diag" 
                  checked={isDisaggregation} 
                  onCheckedChange={(val) => setIsDisaggregation(!!val)}
                  className="w-5 h-5 border-[#48c1cf] data-[state=checked]:bg-[#48c1cf]"
                />
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Label htmlFor="diag" className="text-[14px] font-medium text-gray-600 flex items-center gap-1.5 cursor-help">
                        Usable as a disaggregation in indicators <HelpCircle size={14} className="text-[#48c1cf]" />
                      </Label>
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 text-white border-none text-[11px] max-w-[250px] p-3 shadow-xl">
                      <p>If checked, this list will be available as a disaggregation category when configuring indicators, allowing you to split data (e.g., by Gender or Age Group).</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            </div>

            {/* Items Settings */}
            <div className="space-y-4">
              <h4 className="text-[15px] font-bold text-gray-700">Items settings</h4>
              <div className="grid grid-cols-1 gap-3">
                <TooltipProvider>
                  <div className="flex items-center gap-3">
                    <Checkbox id="hasIcon" checked={hasIcon} onCheckedChange={(val) => setHasIcon(!!val)} className="w-5 h-5 border-[#48c1cf] data-[state=checked]:bg-[#48c1cf]" />
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Label htmlFor="hasIcon" className="text-[14px] font-medium text-gray-600 flex items-center gap-1.5 cursor-help">Assign an icon <HelpCircle size={14} className="text-[#48c1cf]" /></Label>
                      </TooltipTrigger>
                      <TooltipContent className="bg-slate-800 text-white border-none text-[11px] p-2"><p>Allow each item to have a visual icon representative of its content.</p></TooltipContent>
                    </Tooltip>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Checkbox id="hasColor" checked={hasColor} onCheckedChange={(val) => setHasColor(!!val)} className="w-5 h-5 border-[#48c1cf] data-[state=checked]:bg-[#48c1cf]" />
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Label htmlFor="hasColor" className="text-[14px] font-medium text-gray-600 flex items-center gap-1.5 cursor-help">Assign a color <HelpCircle size={14} className="text-[#48c1cf]" /></Label>
                      </TooltipTrigger>
                      <TooltipContent className="bg-slate-800 text-white border-none text-[11px] p-2"><p>Enable color categorization for each list item.</p></TooltipContent>
                    </Tooltip>
                  </div>

                  <div className="flex items-center gap-3">
                    <Checkbox id="hasNum" checked={hasNumericValue} onCheckedChange={(val) => setHasNumericValue(!!val)} className="w-5 h-5 border-[#48c1cf] data-[state=checked]:bg-[#48c1cf]" />
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Label htmlFor="hasNum" className="text-[14px] font-medium text-gray-600 flex items-center gap-1.5 cursor-help">Assign a numeric value <HelpCircle size={14} className="text-[#48c1cf]" /></Label>
                      </TooltipTrigger>
                      <TooltipContent className="bg-slate-800 text-white border-none text-[11px] p-2"><p>Useful for weighted calculations or scores (e.g. Yes = 1, No = 0).</p></TooltipContent>
                    </Tooltip>
                  </div>

                  <div className="flex items-center gap-3">
                    <Checkbox id="hasAbbr" checked={hasAbbreviation} onCheckedChange={(val) => setHasAbbreviation(!!val)} className="w-5 h-5 border-[#48c1cf] data-[state=checked]:bg-[#48c1cf]" />
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Label htmlFor="hasAbbr" className="text-[14px] font-medium text-gray-600 flex items-center gap-1.5 cursor-help">Assign an abbreviation <HelpCircle size={14} className="text-[#48c1cf]" /></Label>
                      </TooltipTrigger>
                      <TooltipContent className="bg-slate-800 text-white border-none text-[11px] p-2"><p>A shorthand name for display in condensed views or exports.</p></TooltipContent>
                    </Tooltip>
                  </div>
                </TooltipProvider>
              </div>
            </div>

            {/* Items Table */}
            <div className="space-y-4">
              <h4 className="text-[15px] font-bold text-gray-700">Items</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-3 text-[12px] font-bold text-gray-700 pb-1 border-b border-gray-100">
                  {hasIcon && <div className="w-8 shrink-0 flex justify-center"><ImageIcon size={14} /></div>}
                  {hasColor && <div className="w-10 shrink-0 flex justify-center"><Palette size={14} /></div>}
                  <TooltipProvider>
                    {hasNumericValue && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="w-[80px] shrink-0 text-center cursor-help">No. <span className="text-red-500">*</span></div>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="bg-slate-800 text-white border-none text-[11px] p-2">
                           <p>Numeric value for this item (e.g. for scoring).</p>
                        </TooltipContent>
                      </Tooltip>
                    )}
                    {hasAbbreviation && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="w-[80px] shrink-0 text-center cursor-help">Abbr. <span className="text-red-500">*</span></div>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="bg-slate-800 text-white border-none text-[11px] p-2">
                           <p>Short name/abbreviation for this item.</p>
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </TooltipProvider>
                  <div className="flex-1 text-left">Name <span className="text-red-500">*</span></div>
                  <div className="w-8 shrink-0"></div>
                </div>

                {items.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3 py-1 group animate-in fade-in slide-in-from-top-1">
                    {hasIcon && (
                      <div className="w-8 shrink-0 flex justify-center">
                        <div className="w-6 h-6 bg-gray-50 rounded flex items-center justify-center border border-gray-200 cursor-pointer hover:bg-white">
                           <ImageIcon size={14} className="text-gray-400" />
                        </div>
                      </div>
                    )}
                    {hasColor && (
                      <div className="w-10 shrink-0 flex justify-center">
                         <input 
                           type="color" 
                           value={item.color || "#000000"} 
                           onChange={(e) => updateItem(idx, "color", e.target.value)}
                           className="w-6 h-6 rounded-sm border-0 p-0 overflow-hidden cursor-pointer" 
                         />
                      </div>
                    )}
                    {hasNumericValue && (
                      <div className="w-[80px] shrink-0">
                        <Input 
                          type="number"
                          value={item.numericValue || ""}
                          onChange={(e) => updateItem(idx, "numericValue", parseFloat(e.target.value) || null)}
                          className="h-8 border-[#48c1cf] rounded-none focus:ring-0 focus:border-[#48c1cf]"
                        />
                      </div>
                    )}
                    {hasAbbreviation && (
                      <div className="w-[80px] shrink-0">
                         <Input 
                          value={item.abbreviation || ""}
                          onChange={(e) => updateItem(idx, "abbreviation", e.target.value)}
                          className="h-8 border-b border-dotted border-gray-300 border-t-0 border-l-0 border-r-0 rounded-none shadow-none px-1 text-[13px] focus-visible:ring-0"
                          placeholder="..."
                        />
                      </div>
                    )}
                    <div className="flex-1">
                      <Input 
                        value={item.name}
                        onChange={(e) => updateItem(idx, "name", e.target.value)}
                        className="h-8 border-b border-dotted border-gray-300 border-t-0 border-l-0 border-r-0 rounded-none shadow-none px-1 text-[13px] focus-visible:ring-0"
                        placeholder="..."
                      />
                    </div>
                    <div className="w-8 shrink-0 flex justify-end">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => handleRemoveItem(idx)}
                        className="h-8 w-8 text-gray-300 hover:text-red-500"
                        disabled={items.length === 1}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </div>
                ))}

                <div className="pt-2">
                  <Button 
                    variant="outline" 
                    onClick={handleAddItem}
                    className="h-8 rounded-full border-[#48c1cf] text-[#48c1cf] font-bold text-[10px] gap-2 px-5 hover:bg-cyan-50"
                  >
                    ADD ITEM <Plus size={14} />
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex justify-center pt-8">
               <Button 
                onClick={handleSave}
                disabled={createList.isPending || !name.trim()}
                className="h-10 bg-white border-2 border-[#48c1cf] text-[#48c1cf] font-bold rounded-full px-16 hover:bg-cyan-50 transition-all uppercase tracking-wide"
               >
                 {createList.isPending ? <Loader2 size={16} className="animate-spin" /> : "Save"}
               </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
