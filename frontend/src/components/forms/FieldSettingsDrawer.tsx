import { useState, useEffect } from "react";
import { X, Plus, Trash2, Image as ImageIcon, HelpCircle, Check } from "lucide-react";
import { cn } from "../../lib/utils";
import type { FormField } from "../../types";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";
import { Checkbox } from "../../components/ui/checkbox";
import { Label } from "../../components/ui/label";

interface FieldSettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  field: FormField | null;
  onUpdate: (fieldId: string, updates: Partial<FormField>) => void;
}

export default function FieldSettingsDrawer({ isOpen, onClose, field, onUpdate }: FieldSettingsDrawerProps) {
  const [formData, setFormData] = useState<Partial<FormField>>({});
  const [newOption, setNewOption] = useState("");

  useEffect(() => {
    if (field) {
      setFormData({
        ...field,
        config: field.config || {},
        options: field.options || []
      });
    }
  }, [field]);

  if (!field) return null;

  const handleChange = (key: string, value: any) => {
    setFormData(prev => ({ ...prev, [key]: value }));
    onUpdate(field.id, { [key]: value });
  };

  const handleConfigChange = (key: string, value: any) => {
    const newConfig = { ...(formData.config || {}), [key]: value };
    setFormData(prev => ({ ...prev, config: newConfig }));
    onUpdate(field.id, { config: newConfig });
  };

  const handleAddOption = () => {
    if (!newOption.trim()) return;
    const currentOptions = formData.options || [];
    const newOptions = [...currentOptions, newOption.trim()];
    setFormData(prev => ({ ...prev, options: newOptions }));
    onUpdate(field.id, { options: newOptions });
    setNewOption("");
  };

  const handleRemoveOption = (index: number) => {
    const newOptions = (formData.options || []).filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, options: newOptions }));
    onUpdate(field.id, { options: newOptions });
  };

  const isNumeric = field.type.toLowerCase().includes("number");
  const hasOptions = ["Custom options", "System or project list", "Multiple choice grid"].includes(field.type);

  return (
    <div className={cn(
      "fixed inset-y-0 right-0 w-[650px] bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out border-l border-gray-200",
      isOpen ? "translate-x-0" : "translate-x-full"
    )}>
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 bg-gray-50/50 border-b border-gray-100">
        <h2 className="text-lg font-bold text-primary flex items-center gap-2">
          Edit options
        </h2>
        <Button 
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="h-9 w-9 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-xl transition-all"
        >
          <X size={18} />
        </Button>
      </div>

      <div className="h-[calc(100vh-140px)] overflow-y-auto px-8 py-5 pb-24 scrollbar-thin">
        <div className="space-y-4">
          {/* Label */}
          <div>
            <Label className="block text-[11px] font-bold text-gray-400 mb-1.5 flex items-center gap-1.5 focus:text-primary transition-colors">
               Name <span className="text-red-500">*</span>
            </Label>
            <Input 
              value={formData.label || ""}
              onChange={(e) => handleChange("label", e.target.value)}
              className="w-full h-10 px-4 bg-white border border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:border-primary/40 focus:ring-4 focus:ring-primary/5 transition-all"
            />
          </div>

          {/* Code */}
          <div>
            <Label className="block text-[11px] font-bold text-gray-400 mb-1 flex items-center gap-1.5">
               Code
            </Label>
            <p className="text-[10px] text-gray-400 mb-1.5 font-medium italic">Leave blank to have the code generated automatically.</p>
            <Input 
              value={formData.id || ""}
              readOnly
              className="w-full h-11 px-4 bg-gray-50 border border-gray-100 rounded-xl text-xs font-mono text-gray-500 cursor-not-allowed"
            />
          </div>

          {/* Description */}
          <div>
            <Label className="block text-[11px] font-bold text-gray-400 mb-1.5">
               Description
            </Label>
            <Textarea 
              rows={3}
              value={formData.config?.description || ""}
              onChange={(e) => handleConfigChange("description", e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-primary/40 focus:ring-4 focus:ring-primary/5 transition-all resize-none"
            />
          </div>

          {/* Image */}
          <div>
            <Label className="block text-[11px] font-bold text-gray-400 mb-1.5">
               Image
            </Label>
            <Button variant="outline" className="flex items-center justify-center gap-2 px-4 h-9 bg-white border border-primary/20 text-primary text-[11px] font-bold rounded-full hover:bg-primary/5 transition-all">
              <ImageIcon size={14} />
              Select image
            </Button>
          </div>

          <div className="h-px bg-gray-100 my-8" />

          {/* Type Specific Sections */}
          {isNumeric && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="block text-[11px] font-bold text-gray-400 mb-1.5">
                   Minimum value
                </Label>
                <Input 
                  type="number"
                  value={formData.config?.min || ""}
                  onChange={(e) => handleConfigChange("min", e.target.value)}
                  className="w-full h-11 px-4 bg-white border border-gray-200 rounded-xl text-sm font-bold focus:outline-none focus:border-primary/40"
                />
              </div>
              <div>
                <Label className="block text-[11px] font-bold text-gray-400 mb-1.5">
                   Maximum value
                </Label>
                <Input 
                  type="number"
                  value={formData.config?.max || ""}
                  onChange={(e) => handleConfigChange("max", e.target.value)}
                  className="w-full h-11 px-4 bg-white border border-gray-200 rounded-xl text-sm font-bold focus:outline-none focus:border-primary/40"
                />
              </div>
            </div>
          )}

          {hasOptions && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-gray-400 flex items-center gap-1.5">
                  Custom options <span className="text-red-500">*</span>
                </label>
              </div>
              
              <div className="space-y-2">
                {(formData.options || []).map((opt, i) => (
                  <div key={i} className="flex items-center gap-2 group">
                    <div className="flex-1 px-4 h-9 flex items-center bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold text-gray-600">
                      {opt}
                    </div>
                    <Button 
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveOption(i)}
                      className="h-9 w-9 text-gray-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-2">
                <Input 
                  placeholder="New value"
                  value={newOption}
                  onChange={(e) => setNewOption(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddOption()}
                  className="flex-1 h-11 px-4 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-primary/40"
                />
                <Button 
                  onClick={handleAddOption}
                  variant="brand-outline"
                  size="sm"
                  className="flex items-center gap-1.5 px-4 h-9 text-[11px] font-bold rounded-full transition-all shadow-sm shadow-primary/5"
                >
                  Add <Plus size={14} />
                </Button>
              </div>

              <div className="space-y-3 pt-4">
                <div className="flex items-center gap-3">
                  <Checkbox 
                    id="enableAbbreviations"
                    checked={formData.config?.enableAbbreviations}
                    onCheckedChange={(val) => handleConfigChange("enableAbbreviations", !!val)}
                  />
                  <Label htmlFor="enableAbbreviations" className="text-xs font-bold text-gray-600 tracking-wide cursor-pointer">Enable abbreviations</Label>
                </div>
                <div className="flex items-center gap-3">
                  <Checkbox 
                    id="assignNumericValue"
                    checked={formData.config?.assignNumericValue}
                    onCheckedChange={(val) => handleConfigChange("assignNumericValue", !!val)}
                  />
                  <Label htmlFor="assignNumericValue" className="text-xs font-bold text-gray-600 tracking-wide cursor-pointer">Assign a numeric value</Label>
                </div>
                <div className="flex items-center gap-3">
                  <Checkbox 
                    id="allowMultipleSelection"
                    checked={formData.config?.allowMultipleSelection}
                    onCheckedChange={(val) => handleConfigChange("allowMultipleSelection", !!val)}
                  />
                  <Label htmlFor="allowMultipleSelection" className="text-xs font-bold text-gray-600 tracking-wide cursor-pointer">Allow multiple selection</Label>
                </div>
              </div>
            </div>
          )}

          <div className="h-px bg-gray-100 my-8" />

          {/* Meta Checkboxes */}
          <div className="space-y-4 pt-2">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-3">
                <Checkbox 
                  id="mandatory"
                  checked={formData.required}
                  onCheckedChange={(val) => handleChange("required", !!val)}
                />
                <Label htmlFor="mandatory" className="text-xs font-bold text-gray-600 tracking-wide flex items-center gap-1.5 cursor-pointer">
                  Mandatory
                </Label>
              </div>
              <p className="text-[10px] text-gray-400 pl-7 leading-tight">Fields need to be completed to save a record</p>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-3">
                <Checkbox 
                  id="confidential"
                  checked={formData.config?.isConfidential}
                  onCheckedChange={(val) => handleConfigChange("isConfidential", !!val)}
                />
                <Label htmlFor="confidential" className="text-xs font-bold text-gray-600 tracking-wide flex items-center gap-1.5 cursor-pointer">
                  Confidential
                </Label>
              </div>
              <p className="text-[10px] text-gray-400 pl-7 leading-tight">Content of confidential fields can only be viewed by authorized users</p>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-3">
                <Checkbox 
                  id="displayField"
                  checked={formData.config?.isDisplayField}
                  onCheckedChange={(val) => handleConfigChange("isDisplayField", !!val)}
                />
                <Label htmlFor="displayField" className="text-xs font-bold text-gray-600 tracking-wide flex items-center gap-1.5 cursor-pointer">
                  Display field
                </Label>
              </div>
              <p className="text-[10px] text-gray-400 pl-7 leading-tight">Display Fields allow to manage record identification</p>
            </div>

            <div className="flex items-center gap-3">
              <Checkbox 
                id="allowNA"
                checked={formData.config?.allowNA}
                onCheckedChange={(val) => handleConfigChange("allowNA", !!val)}
              />
              <Label htmlFor="allowNA" className="text-xs font-bold text-gray-600 tracking-wide flex items-center gap-1.5 cursor-pointer">
                Not applicable permitted
              </Label>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 inset-x-0 p-5 bg-gray-50/80 border-t border-gray-100 flex gap-3 shadow-[0_-8px_32px_rgba(0,0,0,0.05)]">
        <Button 
          variant="outline"
          onClick={onClose}
          className="flex-1 h-10 rounded-xl border-2 border-gray-100 text-gray-400 font-semibold text-[11px] hover:bg-white hover:border-gray-200 transition-all active:scale-95 bg-transparent"
        >
          Cancel
        </Button>
        <Button 
          onClick={onClose}
          variant="brand"
          className="flex-[2] h-10 text-[11px] rounded-xl hover:shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2"
        >
          <Check size={14} strokeWidth={3} />
          Save & close
        </Button>
      </div>
    </div>
  );
}
