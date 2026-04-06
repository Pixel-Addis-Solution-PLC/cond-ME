import { useState, useEffect } from "react";
import { X, Check, Loader2, GitFork, Plus, Trash2, Calendar, Link as LinkIcon, Info, Settings, Database } from "lucide-react";
import { useCreateIndicator, useUpdateIndicator } from "../../hooks/useIndicators";
import { useForms } from "../../hooks/useForms";
import { cn } from "../../lib/utils";
import type { Indicator } from "../../types";
import { IndicatorDataType, IndicatorDirection } from "../../types";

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
import { Checkbox } from "@/components/ui/checkbox";

interface AddIndicatorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  nodeId: string;
  elementTitle: string;
  indicator?: Indicator; // Pass for edit mode
  onSave?: (indicator: Partial<Indicator>) => void;
}

export default function AddIndicatorDrawer({
  isOpen,
  onClose,
  nodeId,
  elementTitle,
  indicator,
  onSave
}: AddIndicatorDrawerProps) {
  // Identity
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [unit, setUnit] = useState("");
  
  // Configuration
  const [dataType, setDataType] = useState<string>(IndicatorDataType.NUMBER);
  const [frequency, setFrequency] = useState("Monthly");
  const [direction, setDirection] = useState<IndicatorDirection>(IndicatorDirection.INCREASING);
  const [dataEntryInput, setDataEntryInput] = useState("Enter progress only");
  const [progressCumulativeRelation, setProgressCumulativeRelation] = useState("Dependent");
  const [disaggregations, setDisaggregations] = useState(false);

  // Baseline & Targets
  const [baselineValue, setBaselineValue] = useState("");
  const [baselineDate, setBaselineDate] = useState("");
  const [targets, setTargets] = useState<Array<{ date: string; value: string; variation?: string }>>([]);

  // Collection Details
  const [assignee, setAssignee] = useState("");
  const [dataSources, setDataSources] = useState("");
  const [collectionMethods, setCollectionMethods] = useState("");
  const [risks, setRisks] = useState("");

  // Links
  const [linkCustomForm, setLinkCustomForm] = useState(false);
  const [selectedFormId, setSelectedFormId] = useState("");
  const [linkIndicators, setLinkIndicators] = useState(false);

  const createIndicator = useCreateIndicator();
  const updateIndicator = useUpdateIndicator();
  const { data: forms } = useForms();

  const isEdit = !!indicator;

  useEffect(() => {
    if (indicator) {
      setName(indicator.name || "");
      setDescription(indicator.description || "");
      setDataType(indicator.dataType || IndicatorDataType.NUMBER);
      setFrequency(indicator.frequency || "Monthly");
      setDirection(indicator.direction || IndicatorDirection.INCREASING);
      setBaselineValue(indicator.baselineValue?.toString() || "");
      setUnit(indicator.unit || "");
      
      // Metadata fields
      const meta = indicator.metadata || {};
      setBaselineDate(meta.baselineDate || "");
      setDataEntryInput(meta.dataEntryInput || "Enter progress only");
      setProgressCumulativeRelation(meta.progressCumulativeRelation || "Dependent");
      setDisaggregations(!!meta.disaggregations);
      setTargets(meta.targets?.map((t: any) => ({ ...t, value: t.value.toString() })) || []);
      setAssignee(meta.assignee || "");
      setDataSources(meta.dataSources || "");
      setCollectionMethods(meta.collectionMethods || "");
      setRisks(meta.risks || "");
      setLinkCustomForm(!!meta.linkCustomForm);
      setSelectedFormId(meta.selectedFormId || "");
      setLinkIndicators(!!meta.linkIndicators);
    } else {
      // Reset
      setName("");
      setDescription("");
      setDataType(IndicatorDataType.NUMBER);
      setFrequency("Monthly");
      setDirection(IndicatorDirection.INCREASING);
      setBaselineValue("");
      setUnit("");
      setBaselineDate("");
      setDataEntryInput("Enter progress only");
      setProgressCumulativeRelation("Dependent");
      setDisaggregations(false);
      setTargets([]);
      setAssignee("");
      setDataSources("");
      setCollectionMethods("");
      setRisks("");
      setLinkCustomForm(false);
      setSelectedFormId("");
      setLinkIndicators(false);
    }
  }, [indicator, isOpen]);

  const addTargetRow = () => {
    setTargets([...targets, { date: "", value: "" }]);
  };

  const removeTargetRow = (index: number) => {
    setTargets(targets.filter((_, i) => i !== index));
  };

  const updateTarget = (index: number, field: string, value: string) => {
    const newTargets = [...targets];
    newTargets[index] = { ...newTargets[index], [field]: value };
    setTargets(newTargets);
  };

  const handleSave = () => {
    if (!name.trim()) return;

    const data: Partial<Indicator> = {
      nodeId,
      name,
      description,
      dataType,
      frequency,
      direction,
      baselineValue: baselineValue ? parseFloat(baselineValue) : undefined,
      targetValue: targets.length > 0 ? parseFloat(targets[targets.length - 1].value) : undefined,
      unit,
      metadata: {
        baselineDate,
        dataEntryInput,
        progressCumulativeRelation,
        disaggregations,
        targets: targets.map(t => ({ ...t, value: t.value ? parseFloat(t.value) : 0 })),
        assignee,
        dataSources,
        collectionMethods,
        risks,
        linkCustomForm,
        selectedFormId,
        linkIndicators
      }
    };

    if (isEdit && indicator) {
      updateIndicator.mutate({ id: indicator.id, ...data }, {
        onSuccess: () => {
          onSave?.(data);
          onClose();
        }
      });
    } else {
      createIndicator.mutate(data, {
        onSuccess: () => {
          onSave?.(data);
          onClose();
        }
      });
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="p-0 sm:max-w-[850px] border-l border-gray-100 flex flex-col h-full bg-white shadow-2xl">
        <SheetHeader className="h-20 px-8 border-b border-gray-100 flex-row items-center gap-4 space-y-0 sticky top-0 bg-white z-10 shrink-0">
          <div className="w-12 h-12 rounded-2xl bg-[#FD7E14]/10 text-[#FD7E14] flex items-center justify-center shrink-0">
             <div className="w-3 h-3 rounded-full bg-[#FD7E14] animate-pulse" />
          </div>
          <div className="flex flex-col text-left">
            <SheetTitle className="text-xl font-bold text-gray-900 leading-none">
              {isEdit ? "Update Indicator" : "Add Indicator"}
            </SheetTitle>
            <p className="text-[12px] text-gray-400 font-bold mt-1.5">
               Context: <span className="text-gray-900 font-bold">{elementTitle}</span>
            </p>
          </div>
        </SheetHeader>

        {/* Content - High Density Matrix Style */}
        <div className="flex-1 overflow-y-auto px-8 py-6 space-y-8 scrollbar-thin">
          
          {/* 1. Identity Section */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-50">
               <Info size={16} className="text-blue-500" />
               <h3 className="text-[12px] font-bold text-gray-400">Identity</h3>
            </div>
            
            <div className="space-y-3">
              <div className="space-y-2">
                <Label className="text-[11px] font-bold text-gray-500 flex items-center justify-between">
                   Indicator Name <span className="text-red-400">*</span>
                </Label>
                <Textarea 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="min-h-[80px] border-gray-200 rounded-xl text-sm font-bold text-gray-700 focus:border-[#48c1cf] transition-all resize-none bg-gray-50/50"
                  placeholder="e.g. Percentage of households with access to clean water"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="text-[11px] font-bold text-gray-500">Unit of Measure</Label>
                  <Input 
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="h-10 border-gray-200 rounded-lg text-sm font-bold text-gray-700 bg-white focus:border-[#48c1cf]"
                    placeholder="e.g. %, USD, People"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-bold text-gray-500">Target Value (Summary)</Label>
                  <Input 
                    disabled
                    value={targets.length > 0 ? targets[targets.length - 1].value : "0"}
                    className="h-10 border-gray-200 rounded-lg text-sm font-bold text-gray-400 bg-gray-50"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 2. Configuration Section */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-50">
               <Settings size={16} className="text-[#FD7E14]" />
               <h3 className="text-[12px] font-bold text-gray-400">Configuration</h3>
            </div>

            <div className="grid grid-cols-2 gap-x-8 gap-y-6">
              <div className="space-y-2">
                <Label className="text-[11px] font-bold text-gray-500">Data Type</Label>
                <Select value={dataType} onValueChange={(val) => setDataType(val || IndicatorDataType.NUMBER)}>
                  <SelectTrigger className="h-10 border-gray-200 rounded-lg text-sm font-bold text-gray-700 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={IndicatorDataType.NUMBER}>Quantitative (Number)</SelectItem>
                    <SelectItem value={IndicatorDataType.PERCENTAGE}>Quantitative (Percentage)</SelectItem>
                    <SelectItem value={IndicatorDataType.CURRENCY}>Quantitative (Currency)</SelectItem>
                    <SelectItem value={IndicatorDataType.QUALITATIVE}>Qualitative (Text)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-[11px] font-bold text-gray-500">Frequency</Label>
                <Select value={frequency} onValueChange={(val) => setFrequency(val || "Monthly")}>
                  <SelectTrigger className="h-10 border-gray-200 rounded-lg text-sm font-bold text-gray-700 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["Monthly", "Quarterly", "Semi-Annually", "Annually"].map(opt => (
                       <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-[11px] font-bold text-gray-500">Data Entry Input</Label>
                <Select value={dataEntryInput} onValueChange={(val) => setDataEntryInput(val || "Enter progress only")}>
                  <SelectTrigger className="h-10 border-gray-200 rounded-lg text-sm font-bold text-gray-700 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Enter progress only">Enter progress only</SelectItem>
                    <SelectItem value="Enter progress and cumulative values">Enter progress and cumulative values</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-[11px] font-bold text-gray-500">Relation (Progress vs Cumulative)</Label>
                <Select value={progressCumulativeRelation} onValueChange={(val) => setProgressCumulativeRelation(val || "Dependent")}>
                  <SelectTrigger className="h-10 border-gray-200 rounded-lg text-sm font-bold text-gray-700 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Dependent">Dependent</SelectItem>
                    <SelectItem value="Independent">Independent</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-3 pt-2">
                 <Checkbox 
                  id="disagg" 
                  checked={disaggregations} 
                  onCheckedChange={(val) => setDisaggregations(!!val)}
                  className="rounded border-gray-300 data-[state=checked]:bg-[#48c1cf] data-[state=checked]:border-[#48c1cf]"
                 />
                 <Label htmlFor="disagg" className="text-[11px] font-bold text-gray-700 cursor-pointer">Enable Disaggregations</Label>
              </div>
            </div>
          </section>

          {/* 3. Baseline & Targets Section */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-50">
               <Calendar size={16} className="text-green-500" />
               <h3 className="text-[12px] font-bold text-gray-400">Baseline & targets</h3>
            </div>

            <div className="grid grid-cols-2 gap-8 p-6 bg-gray-50/50 rounded-2xl border border-gray-100">
               <div className="space-y-2">
                  <Label className="text-[11px] font-bold text-gray-400">Baseline value</Label>
                  <Input 
                    type="number"
                    value={baselineValue}
                    onChange={(e) => setBaselineValue(e.target.value)}
                    className="h-10 border-gray-200 rounded-lg text-sm font-bold text-gray-700 bg-white shadow-sm"
                    placeholder="0.00"
                  />
               </div>
               <div className="space-y-2">
                  <Label className="text-[11px] font-bold text-gray-400">Baseline date</Label>
                  <Input 
                    type="date"
                    value={baselineDate}
                    onChange={(e) => setBaselineDate(e.target.value)}
                    className="h-10 border-gray-200 rounded-lg text-sm font-bold text-gray-700 bg-white shadow-sm"
                  />
               </div>
            </div>

            <div className="space-y-4">
               <Label className="text-[11px] font-bold text-gray-700 flex items-center justify-between">
                  Targets Table
                  <Button variant="ghost" size="sm" onClick={addTargetRow} className="h-7 text-[10px] font-bold text-[#48c1cf] hover:bg-[#48c1cf]/5 gap-1">
                    <Plus size={12} /> Add Target
                  </Button>
               </Label>
               
               <div className="border border-gray-100 rounded-xl overflow-hidden shadow-sm bg-white">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50/80 border-b border-gray-100">
                        <th className="py-2.5 px-4 text-[11px] font-bold text-gray-400">Target date</th>
                        <th className="py-2.5 px-4 text-[11px] font-bold text-gray-400">Value</th>
                        <th className="py-2.5 px-4 w-10"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {targets.map((t, i) => (
                        <tr key={i} className="border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors">
                          <td className="p-2 px-4">
                            <Input 
                              type="date" 
                              value={t.date} 
                              onChange={(e) => updateTarget(i, 'date', e.target.value)}
                              className="h-8 border-transparent hover:border-gray-200 focus:border-[#48c1cf] bg-transparent font-bold text-xs"
                            />
                          </td>
                          <td className="p-2 px-4">
                            <Input 
                              type="number" 
                              value={t.value} 
                              onChange={(e) => updateTarget(i, 'value', e.target.value)}
                              className="h-8 border-transparent hover:border-gray-200 focus:border-[#48c1cf] bg-transparent font-bold text-xs"
                              placeholder="0.00"
                            />
                          </td>
                          <td className="p-2 px-4">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => removeTargetRow(i)} 
                              className="h-8 w-8 text-gray-300 hover:text-red-500 transition-colors p-0 hover:bg-transparent"
                            >
                              <Trash2 size={14} />
                            </Button>
                          </td>
                        </tr>
                      ))}
                      {targets.length === 0 && (
                        <tr>
                          <td colSpan={3} className="py-8 text-center text-[11px] text-gray-400 font-medium bg-gray-50/20">
                            No targets defined yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
               </div>
            </div>
          </section>

          {/* 4. Collection Details Section */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-50">
               <Database size={16} className="text-purple-500" />
               <h3 className="text-[12px] font-bold text-gray-400">Collection details</h3>
            </div>

            <div className="space-y-6">
               <div className="space-y-2">
                  <Label className="text-[11px] font-bold text-gray-500">Assignee / Responsible</Label>
                  <Select value={assignee} onValueChange={(val) => setAssignee(val || "")}>
                    <SelectTrigger className="h-10 border-gray-200 rounded-lg text-sm font-bold text-gray-700 bg-white">
                      <SelectValue placeholder="Select staff..." />
                    </SelectTrigger>
                    <SelectContent>
                      {["Wondwosen Gizachew", "Abenezer Sisay", "Dagim Getachew"].map(name => (
                        <SelectItem key={name} value={name}>{name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
               </div>

               <div className="grid grid-cols-1 gap-6">
                 <div className="space-y-2">
                    <Label className="text-[11px] font-bold text-gray-500">Data Sources</Label>
                    <Textarea 
                      value={dataSources} 
                      onChange={(e) => setDataSources(e.target.value)}
                      className="min-h-[60px] border-gray-200 rounded-lg text-sm font-medium text-gray-600 bg-white shadow-sm resize-none"
                    />
                 </div>
                 <div className="space-y-2">
                    <Label className="text-[11px] font-bold text-gray-500">Data Collection Methods</Label>
                    <Textarea 
                      value={collectionMethods} 
                      onChange={(e) => setCollectionMethods(e.target.value)}
                      className="min-h-[60px] border-gray-200 rounded-lg text-sm font-medium text-gray-600 bg-white shadow-sm resize-none"
                    />
                 </div>
                 <div className="space-y-2">
                    <Label className="text-[11px] font-bold text-gray-500">Risks and Assumptions</Label>
                    <Textarea 
                      value={risks} 
                      onChange={(e) => setRisks(e.target.value)}
                      className="min-h-[60px] border-gray-200 rounded-lg text-sm font-medium text-gray-600 bg-white shadow-sm resize-none"
                    />
                 </div>
               </div>
            </div>
          </section>

          {/* 5. Links & Integration Section */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-50">
               <LinkIcon size={16} className="text-pink-500" />
               <h3 className="text-[12px] font-bold text-gray-400">Form integration</h3>
            </div>

            <div className="p-6 bg-gray-50/50 rounded-2xl border border-gray-100 space-y-6">
              <div className="flex items-center gap-3">
                 <Checkbox 
                  id="linkForm" 
                  checked={linkCustomForm} 
                  onCheckedChange={(val) => setLinkCustomForm(!!val)}
                  className="rounded border-gray-300 data-[state=checked]:bg-[#e11d48] data-[state=checked]:border-[#e11d48]"
                 />
                 <Label htmlFor="linkForm" className="text-[11px] font-bold text-gray-700 cursor-pointer">Link to custom data entry form</Label>
              </div>

              {linkCustomForm && (
                <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                   <Label className="text-[11px] font-bold text-gray-400">Select custom form</Label>
                   <Select value={selectedFormId} onValueChange={(val) => setSelectedFormId(val || "")}>
                     <SelectTrigger className="h-10 border-gray-200 rounded-lg text-sm font-bold text-gray-700 bg-white shadow-sm">
                       <SelectValue placeholder="Choose a form..." />
                     </SelectTrigger>
                     <SelectContent>
                       {forms?.map(form => (
                         <SelectItem key={form.id} value={form.id}>{form.title}</SelectItem>
                       ))}
                       {(!forms || forms.length === 0) && (
                         <p className="p-4 text-center text-xs text-gray-400">No forms available</p>
                       )}
                     </SelectContent>
                   </Select>
                   <p className="text-[10px] text-gray-400 leading-relaxed italic">
                      Linking an indicator to a form allows data to be synced automatically whenever a form record is submitted.
                   </p>
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                 <Checkbox 
                  id="linkInd" 
                  checked={linkIndicators} 
                  onCheckedChange={(val) => setLinkIndicators(!!val)}
                  className="rounded border-gray-300"
                 />
                 <Label htmlFor="linkInd" className="text-[11px] font-bold text-gray-700 cursor-pointer">Link to other plan indicators</Label>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="p-8 bg-white border-t border-gray-100 flex justify-center sticky bottom-0 z-10 shrink-0">
          <Button
            onClick={handleSave}
            disabled={!name.trim() || createIndicator.isPending || updateIndicator.isPending}
            className="w-full h-11 bg-[#48c1cf] text-white text-sm font-bold rounded-xl shadow-lg shadow-[#48c1cf]/20 hover:bg-[#3db0be] transition-all disabled:opacity-50 active:scale-[0.98] flex items-center gap-2 overflow-hidden group"
          >
            {(createIndicator.isPending || updateIndicator.isPending) ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Check size={18} strokeWidth={2.5} className="group-hover:scale-110 transition-transform" />
            )}
            <span>{isEdit ? "Update indicator" : "Save indicator"}</span>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
