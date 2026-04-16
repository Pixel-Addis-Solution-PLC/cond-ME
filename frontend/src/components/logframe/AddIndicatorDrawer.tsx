import { useState, useEffect } from "react";
import { X, Check, Loader2, GitFork, Plus, Trash2, Calendar, Link as LinkIcon, Info, Settings, Database, ChevronDown, ChevronUp, Trash, HelpCircle, Pencil } from "lucide-react";
import CreateSystemListDrawer from "./CreateSystemListDrawer";
import { useCreateIndicator, useUpdateIndicator, useIndicators } from "../../hooks/useIndicators";
import { useForms } from "../../hooks/useForms";
import { useUsers } from "../../hooks/useUsers";
import { useLogframeNode } from "../../hooks/useLogframe";
import { useSystemLists, useSystemList } from "../../hooks/useSystemLists";
import { Badge } from "@/components/ui/badge";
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
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from "@/components/ui/command";

const PercentageHelpTooltip = () => (
  <TooltipProvider delayDuration={0}>
    <Tooltip>
      <TooltipTrigger asChild>
        <HelpCircle size={15} className="cursor-help text-[#48c1cf]" />
      </TooltipTrigger>
      <TooltipContent 
        className="w-[450px] bg-[#3a3a3a] text-[#f2f2f2] text-[13px] p-4 font-normal shadow-xl border-0 z-[100]"
        side="right"
        align="start"
      >
        <div className="space-y-4 leading-relaxed">
          <p>
            If you want to get the % of items that fits a condition, then the calculation is 100 x
            A/B (or 100 x Numerator/Denominator).
          </p>
          <ul className="list-disc pl-5 space-y-1 marker:text-gray-400">
            <li>A is the Numerator (smaller group = the ones that fit the conditions)</li>
            <li>B is the Denominator (larger group = all the items)</li>
          </ul>
          <p>
            For instance, if the indicator is % of female beneficiaries that make over 200 USD per year
          </p>
          <ul className="list-disc pl-5 space-y-1 marker:text-gray-400">
            <li>Calculation = 100 X Numerator/Denominator</li>
            <li>Numerator = Female beneficiaries where annual income over 200 = example 60</li>
            <li>Denominator = Female beneficiaries = example 300</li>
            <li>Value of indicator is 100x(60/300) = example 20%</li>
          </ul>
        </div>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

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
  const [name, setName] = useState("Indicator");
  const [description, setDescription] = useState("");
  const [unit, setUnit] = useState("Number");
  
  // Configuration
  const [dataType, setDataType] = useState<string>(IndicatorDataType.NUMBER);
  const [frequency, setFrequency] = useState("Once");
  const [direction, setDirection] = useState<IndicatorDirection>(IndicatorDirection.INCREASING);
  const [dataEntryInput, setDataEntryInput] = useState("Enter progress only");
  const [progressCumulativeRelation, setProgressCumulativeRelation] = useState("Dependent");
  const [disaggregations, setDisaggregations] = useState(false);
  const [selectedDisaggregationIds, setSelectedDisaggregationIds] = useState<string[]>([]);
  const [isCombinedCategories, setIsCombinedCategories] = useState(false);
  const [disaggCalculationMethod, setDisaggCalculationMethod] = useState<"Sum" | "Average">("Sum");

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
  const [calculationMethod, setCalculationMethod] = useState("Count");
  const [unicityField, setUnicityField] = useState("");
  const [linkIndicators, setLinkIndicators] = useState(false);
  const [linkedIndicatorIds, setLinkedIndicatorIds] = useState<string[]>([]);
  const [indicatorCalcMethod, setIndicatorCalcMethod] = useState("Sum");
  
  // Disaggregations Mapping
  const [disaggregationFieldMappings, setDisaggregationFieldMappings] = useState<Record<string, string>>({});
  const [categoryMappings, setCategoryMappings] = useState<Record<string, any>>({});
  
  const [createListOpen, setCreateListOpen] = useState(false);
  const [rateFormula, setRateFormula] = useState("Relative to baseline (standard M&E)");


  const [calculationField, setCalculationField] = useState("");
  const [formFilters, setFormFilters] = useState<Array<{ id: string, fieldId: string, operator: string, value: string }>>([]);

  const [numeratorCalcMethod, setNumeratorCalcMethod] = useState("Count");
  const [numeratorValueField, setNumeratorValueField] = useState("");
  const [numeratorFilters, setNumeratorFilters] = useState<Array<{ id: string, fieldId: string, operator: string, value: string }>>([]);
  
  const [denominatorCalcMethod, setDenominatorCalcMethod] = useState("Count");
  const [denominatorValueField, setDenominatorValueField] = useState("");
  const [denominatorFilters, setDenominatorFilters] = useState<Array<{ id: string, fieldId: string, operator: string, value: string }>>([]);

  const createIndicator = useCreateIndicator();
  const updateIndicator = useUpdateIndicator();
  const { data: node } = useLogframeNode(nodeId);
  const projectId = node?.projectId;
  const { data: forms } = useForms();
  const { data: allIndicators } = useIndicators(projectId);
  const { data: users } = useUsers();
  const { data: systemLists } = useSystemLists();
  const disaggregationLists = systemLists?.filter(l => l.isDisaggregation) || [];

  const isEdit = !!indicator;

  const selectedForm = forms?.find(f => f.id === selectedFormId);
  const formFields = selectedForm?.sections?.flatMap(s => s.fields) || [];

  useEffect(() => {
    if (indicator) {
      setName(indicator.name || "");
      setDescription(indicator.description || "");
      setDataType(indicator.dataType || IndicatorDataType.NUMBER);
      setFrequency(indicator.frequency || "Once");
      setDirection(indicator.direction || IndicatorDirection.INCREASING);
      setBaselineValue(indicator.baselineValue?.toString() || "");
      setUnit(indicator.unit || "Number");
      
      const meta = indicator.metadata || {};
      setBaselineDate(meta.baselineDate || "");
      setDataEntryInput(meta.dataEntryInput || "Enter progress only");
      setProgressCumulativeRelation(meta.progressCumulativeRelation || "Dependent");
      setDisaggregations(!!meta.disaggregations);
      setSelectedDisaggregationIds(meta.selectedDisaggregationIds || (meta.disaggregationListId ? [meta.disaggregationListId] : []));
      setIsCombinedCategories(!!meta.isCombinedCategories);
      setDisaggCalculationMethod(meta.disaggCalculationMethod || "Sum");
      
      setTargets(meta.targets?.map((t: any) => ({ ...t, value: t.value.toString() })) || []);
      setAssignee(meta.assignee || "");
      setDataSources(meta.dataSources || "");
      setCollectionMethods(meta.collectionMethods || "");
      setRisks(meta.risks || "");
      setLinkCustomForm(!!meta.linkCustomForm);
      setSelectedFormId(meta.selectedFormId || "");
      setCalculationMethod(meta.calculationMethod || "Count");
      setUnicityField(meta.unicityField || "");
      setLinkIndicators(!!meta.linkIndicators);
      setLinkedIndicatorIds(meta.linkedIndicatorIds || []);
      setIndicatorCalcMethod(meta.indicatorCalcMethod || "Sum");
      setCalculationField(meta.calculationField || "");
      setFormFilters(meta.formFilters || []);
      setNumeratorCalcMethod(meta.numeratorCalcMethod || "Count");
      setNumeratorValueField(meta.numeratorValueField || "");
      setNumeratorFilters(meta.numeratorFilters || []);
      setDenominatorCalcMethod(meta.denominatorCalcMethod || "Count");
      setDenominatorValueField(meta.denominatorValueField || "");
      setDenominatorFilters(meta.denominatorFilters || []);
      setRateFormula(meta.rateFormula || "Relative to baseline (standard M&E)");
      
      setDisaggregationFieldMappings(meta.disaggregationFieldMappings || {});
      setCategoryMappings(meta.categoryMappings || {});
    } else {
      setName("Indicator");
      setDescription("");
      setDataType(IndicatorDataType.NUMBER);
      setFrequency("Once");
      setDirection(IndicatorDirection.INCREASING);
      setBaselineValue("");
      setUnit("Number");
      setBaselineDate("");
      setDataEntryInput("Enter progress only");
      setProgressCumulativeRelation("Dependent");
      setDisaggregations(false);
      setSelectedDisaggregationIds([]);
      setIsCombinedCategories(false);
      setDisaggCalculationMethod("Sum");
      setTargets([]);
      setAssignee("");
      setDataSources("");
      setCollectionMethods("");
      setRisks("");
      setLinkCustomForm(false);
      setSelectedFormId("");
      setCalculationMethod("Count");
      setUnicityField("");
      setLinkIndicators(false);
      setLinkedIndicatorIds([]);
      setIndicatorCalcMethod("Sum");
      setCalculationField("");
      setFormFilters([]);
      setNumeratorCalcMethod("Count");
      setNumeratorValueField("");
      setNumeratorFilters([]);
      setDenominatorCalcMethod("Count");
      setDenominatorValueField("");
      setDenominatorFilters([]);
      setRateFormula("Relative to baseline (standard M&E)");
      setDisaggregationFieldMappings({});
      setCategoryMappings({});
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
      targetValue: targets.length > 0 && targets[targets.length - 1].value ? parseFloat(targets[targets.length - 1].value) : undefined,
      unit,
      metadata: {
        baselineDate,
        dataEntryInput,
        progressCumulativeRelation,
        disaggregations,
        selectedDisaggregationIds,
        isCombinedCategories,
        disaggCalculationMethod,
        targets: targets.map(t => ({ ...t, value: t.value ? parseFloat(t.value) : 0 })),
        assignee,
        dataSources,
        collectionMethods,
        risks,
        linkCustomForm,
        selectedFormId,
        calculationMethod,
        unicityField,
        linkIndicators,
        linkedIndicatorIds,
        indicatorCalcMethod,
        calculationField,
        formFilters,
        numeratorCalcMethod,
        numeratorValueField,
        numeratorFilters,
        denominatorCalcMethod,
        denominatorValueField,
        denominatorFilters,
        rateFormula,
        disaggregationFieldMappings,
        categoryMappings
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

  const renderFilters = (filters: any[], setFilters: (f: any[]) => void) => {
    return (
      <div className="space-y-3 pt-4">
        {filters.length > 0 && (
          <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Active Filters</div>
        )}
        {filters.map((filter, idx) => {
          const field = formFields.find(f => f.id === filter.fieldId);
          
          let customOperators: { label: string; value: string }[] = [];
          let isDateType = field?.type === "date" || field?.label.toLowerCase().includes("date");
          let isNumberType = field?.type === "number" || field?.type === "integer" || field?.label.toLowerCase().includes("number");
          
          if (isDateType) {
            customOperators = [
              { label: "Before or equal", value: "<=" },
              { label: "After", value: ">" },
              { label: "After or equal", value: ">=" },
              { label: "Before", value: "<" },
              { label: "Between (inclusive)", value: "between" },
              { label: "Equal", value: "==" },
            ];
          } else if (isNumberType) {
            customOperators = [
              { label: "Greater than", value: ">" },
              { label: "Lower than", value: "<" },
              { label: "Between", value: "between" },
              { label: "Equal", value: "==" },
              { label: "Not equal", value: "!=" },
            ];
          } else {
             customOperators = [
              { label: "Equal", value: "==" },
              { label: "Not equal", value: "!=" },
              { label: "Contains", value: "contains" },
             ];
          }

          return (
            <div 
              key={filter.id} 
              className="group relative bg-white border border-gray-100 rounded-xl p-4 transition-all hover:border-cyan-200 hover:shadow-[0_2px_8px_rgba(72,193,207,0.08)] animate-in fade-in slide-in-from-left-2 duration-200"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-cyan-50 flex items-center justify-center">
                      <Database size={14} className="text-cyan-600" />
                    </div>
                    <span className="text-[13px] font-bold text-gray-800">
                      {field?.label || "Unknown Field"}
                    </span>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => setFilters(filters.filter((_, i) => i !== idx))} 
                    className="h-7 w-7 rounded-full text-gray-300 hover:text-red-500 hover:bg-red-50 transition-all"
                  >
                    <X size={15} />
                  </Button>
                </div>
                
                <div className="flex gap-3 items-center">
                  <Select value={filter.operator} onValueChange={(val) => {
                    const newFilters = [...filters];
                    newFilters[idx].operator = val;
                    setFilters(newFilters);
                  }}>
                     <SelectTrigger className="h-9 w-[170px] shrink-0 border-gray-200 rounded-lg bg-white text-[12px] font-semibold text-gray-700 focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500 shadow-none transition-all">
                        <SelectValue placeholder="Select operator" />
                     </SelectTrigger>
                     <SelectContent>
                        {customOperators.map(op => (
                          <SelectItem key={op.value} value={op.value} className="text-[12px] font-medium">{op.label}</SelectItem>
                        ))}
                     </SelectContent>
                  </Select>

                  {filter.operator === "between" ? (
                    <div className="flex-1 flex gap-2 items-center">
                       <Input 
                         type={isDateType ? "date" : isNumberType ? "number" : "text"}
                         value={filter.value.split(',')[0] || ''} 
                         onChange={(e) => {
                           const parts = filter.value.split(',');
                           const newFilters = [...filters];
                           newFilters[idx].value = `${e.target.value},${parts[1] || ''}`;
                           setFilters(newFilters);
                         }}
                         className="h-9 flex-1 border-gray-200 shadow-none rounded-lg text-[12px] bg-white font-medium text-gray-800 focus-visible:ring-1 focus-visible:ring-cyan-500 focus-visible:border-cyan-500 px-3 transition-all"
                         placeholder="Min"
                       />
                       <span className="text-gray-400 text-[10px] font-bold uppercase tracking-tighter">to</span>
                       <Input 
                         type={isDateType ? "date" : isNumberType ? "number" : "text"}
                         value={filter.value.split(',')[1] || ''} 
                         onChange={(e) => {
                           const parts = filter.value.split(',');
                           const newFilters = [...filters];
                           newFilters[idx].value = `${parts[0] || ''},${e.target.value}`;
                           setFilters(newFilters);
                         }}
                         className="h-9 flex-1 border-gray-200 shadow-none rounded-lg text-[12px] bg-white font-medium text-gray-800 focus-visible:ring-1 focus-visible:ring-cyan-500 focus-visible:border-cyan-500 px-3 transition-all"
                         placeholder="Max"
                       />
                    </div>
                  ) : (
                    <Input 
                      type={isDateType ? "date" : isNumberType ? "number" : "text"}
                      value={filter.value} 
                      onChange={(e) => {
                        const newFilters = [...filters];
                        newFilters[idx].value = e.target.value;
                        setFilters(newFilters);
                      }}
                      className="h-9 flex-1 border-gray-200 shadow-none rounded-lg text-[12px] bg-white font-medium text-gray-800 focus-visible:ring-1 focus-visible:ring-cyan-500 focus-visible:border-cyan-500 px-3 transition-all"
                      placeholder="Enter value..."
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}
        
        <div className="pt-2">
          <Popover>
            <PopoverTrigger className="h-9 shadow-none rounded-full border border-cyan-100 text-[#48c1cf] font-bold text-[11px] flex items-center gap-2 px-6 hover:bg-cyan-50 hover:border-[#48c1cf] transition-all uppercase tracking-wide">
               Add Filter <Plus size={14} strokeWidth={3} />
            </PopoverTrigger>
            <PopoverContent className="w-[320px] p-0 border border-gray-100 shadow-[0_10px_40px_rgba(0,0,0,0.1)] rounded-xl overflow-hidden" align="start" sideOffset={8}>
               <Command className="bg-white">
                  <div className="flex items-center border-b border-gray-50 px-3">
                    <CommandInput 
                      placeholder="Search fields..." 
                      className="h-11 text-[13px] text-gray-800 placeholder:text-gray-400 border-0 focus:ring-0 w-full bg-transparent" 
                    />
                  </div>
                  <CommandList className="max-h-[320px] p-1.5 scrollbar-thin">
                     <CommandEmpty className="py-8 text-center text-[13px] text-gray-400">No matching fields found.</CommandEmpty>
                     <CommandGroup className="px-1">
                       {formFields.map(f => (
                         <CommandItem
                            key={f.id}
                            value={f.label}
                            onSelect={() => {
                               let isDateType = f.type === "date" || f.label.toLowerCase().includes("date");
                               let isNumberType = f.type === "number" || f.type === "integer" || f.label.toLowerCase().includes("number");
                               let op = isDateType ? "<=" : isNumberType ? ">" : "==";
                               
                               setTimeout(() => {
                                 setFilters([...filters, { id: Math.random().toString(36).substring(7), fieldId: f.id, operator: op, value: "" }]);
                               }, 0);
                            }}
                            className="group flex items-center gap-3 py-2.5 px-3 rounded-lg text-[13px] font-medium text-gray-500 hover:text-cyan-700 cursor-pointer data-[selected=true]:bg-cyan-50 data-[selected=true]:text-cyan-700 transition-all mb-0.5"
                         >
                            <div className="w-6 h-6 rounded-md bg-gray-50 flex items-center justify-center group-data-[selected=true]:bg-white transition-colors">
                              <Database size={13} className="text-gray-400 group-data-[selected=true]:text-cyan-600" />
                            </div>
                            {f.label}
                            <Plus size={12} className="ml-auto opacity-0 group-data-[selected=true]:opacity-100 text-cyan-500" />
                         </CommandItem>
                       ))}
                     </CommandGroup>
                  </CommandList>
               </Command>
            </PopoverContent>
          </Popover>
        </div>
      </div>
    );
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="p-0 sm:max-w-[750px] border-l border-gray-100 flex flex-col h-full bg-white shadow-2xl">
        {/* <SheetHeader className="h-20 px-10 border-b border-gray-100 flex-row items-center gap-4 space-y-0 sticky top-0 bg-white z-10 shrink-0">
          <div className="flex flex-col text-left">
            <SheetTitle className="text-2xl font-normal text-[#48c1cf] leading-none">
              {isEdit ? `Edit ${elementTitle}` : `Add to ${elementTitle}`}
            </SheetTitle>
          </div>
        </SheetHeader> */}

        {/* Content - Full Width Stacked View */}
        <div className="flex-1 overflow-y-auto px-10 py-6 scrollbar-thin">
          
          <div className="space-y-4">
            {/* 1. Label */}
            <div className="space-y-1">
              <Label className="text-[12px] font-bold text-gray-700">
                 Custom indicator label <span className="text-red-500">*</span>
              </Label>
              <Input 
                value={name}
                onChange={(e) => setName(e.target.value.slice(0, 75))}
                className="h-10 border-gray-200 rounded-md text-[14px] font-medium text-gray-700 bg-white shadow-none focus:ring-1 focus:ring-cyan-500 transition-all"
                placeholder="Indicator"
              />
              <div className="flex justify-end">
                <span className="text-[10px] text-gray-400 font-medium">{name.length} / 75 characters</span>
              </div>
            </div>

            {/* 2. Description */}
            <div className="space-y-1">
              <Label className="text-[12px] font-bold text-gray-700">
                 Description <span className="text-red-500">*</span>
              </Label>
              <Textarea 
                value={description}
                onChange={(e) => setDescription(e.target.value.slice(0, 10000))}
                className="min-h-[40px] border-gray-200 rounded-md text-[14px] font-medium text-gray-800 shadow-none focus:ring-1 focus:ring-cyan-500 transition-all bg-white resize-none"
                placeholder="Description of the indicator"
              />
              <div className="flex justify-end">
                <span className="text-[10px] text-gray-400 font-medium">{description.length} / 10000 characters</span>
              </div>
            </div>

            {/* 3. Type */}
            <div className="space-y-1">
              <Label className="text-[12px] font-bold text-gray-700">
                 Type <span className="text-red-500">*</span>
              </Label>
              <Select value={dataType} onValueChange={(val) => setDataType(val || IndicatorDataType.NUMBER)}>
                <SelectTrigger className="h-10 border-gray-200 rounded-md text-[14px] font-medium text-gray-700 bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={IndicatorDataType.NUMBER}>Quantitative</SelectItem>
                  <SelectItem value={IndicatorDataType.QUALITATIVE}>Qualitative</SelectItem>
                  <SelectItem value={IndicatorDataType.PERCENTAGE}>Percentage</SelectItem>
                  <SelectItem value={IndicatorDataType.RATIO}>Numerator / Denominator</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* 4. Data entry input */}
            <div className="space-y-1">
              <Label className="text-[12px] font-bold text-gray-700">
                 Data entry input <span className="text-red-500">*</span>
              </Label>
              <Select value={dataEntryInput} onValueChange={(val) => setDataEntryInput(val || "Enter progress only")}>
                <SelectTrigger className="h-10 border-gray-200 rounded-md text-[14px] font-medium text-gray-700 bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                   <SelectItem value="Enter progress only">Enter progress only</SelectItem>
                   <SelectItem value="Enter cumulative only">Enter cumulative only</SelectItem>
                   <SelectItem value="Enter either">Enter either</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* 5. Relationship */}
            <div className="space-y-1">
              <Label className="text-[12px] font-bold text-gray-700">
                Relationship between Progress and Cumulative values <span className="text-red-500">*</span>
              </Label>
              <Select value={progressCumulativeRelation} onValueChange={(val) => setProgressCumulativeRelation(val || "Dependent")}>
                <SelectTrigger className="h-10 border-gray-200 rounded-md text-[14px] font-medium text-gray-700 bg-white">
                  <SelectValue>{progressCumulativeRelation}</SelectValue>
                </SelectTrigger>
                <SelectContent className="max-w-[500px]">
                  <SelectItem value="Dependent" className="py-2">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-bold">Dependent</span>
                      <span className="text-[10px] text-gray-400 font-medium leading-tight whitespace-normal">Cumulative values will be the sum of progress values. If you change the progress or cumulative values, the change will impact current and future periods.</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="Same" className="py-2">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-bold">Same</span>
                      <span className="text-[10px] text-gray-400 font-medium leading-tight whitespace-normal">Whether you enter values in the cumulative or progress, they will be copied to the other column for that same period. The cumulative and progress values will be the same.</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="Independent" className="py-2">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-bold">Independent</span>
                      <span className="text-[10px] text-gray-400 font-medium leading-tight whitespace-normal">Values entered in progress will not impact the progress (and vice-versa). Values are independent from one another, there is no calculation done by the system.</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              {progressCumulativeRelation === "Independent" && (
                <div className="flex items-start gap-2 p-2 mt-1 rounded-md bg-rose-50 border border-rose-100 animate-in fade-in slide-in-from-top-1 duration-200">
                  <span className="text-rose-500 font-bold mt-0.5">⚠️</span>
                  <p className="text-[12px] text-rose-500 font-medium leading-tight">
                    This setup will leave the <span className="font-bold">'Cumulative'</span> cells blank. No rate against targets will be calculated for this indicator.
                  </p>
                </div>
              )}
            </div>

            {/* 6. Disaggregations */}
            <div className="space-y-4 pt-1">
              <div className="flex items-center gap-2">
                 <Checkbox 
                  id="disagg" 
                  checked={disaggregations} 
                  onCheckedChange={(val) => setDisaggregations(!!val)}
                  className="w-4 h-4 rounded border-gray-300 data-[state=checked]:bg-[#48c1cf] data-[state=checked]:border-[#48c1cf]"
                 />
                 <Label htmlFor="disagg" className="text-[15px] font-normal text-[#48c1cf] cursor-pointer">Disaggregations</Label>
              </div>

              {disaggregations && (
                <div className="pl-6 animate-in fade-in slide-in-from-top-1 duration-200 space-y-4">
                  {/* Selected Disaggregations List */}
                  <div className="space-y-2">
                    {selectedDisaggregationIds.map(id => {
                      const list = systemLists?.find(l => l.id === id);
                      return (
                        <div key={id} className="flex items-center justify-between py-2 border-b border-gray-100 group">
                          <span className="text-[14px] font-medium text-gray-700">{list?.name || "Unknown"}</span>
                          <div className="flex items-center gap-2">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-[#48c1cf]">
                              <Pencil size={14} />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-gray-400 hover:text-red-500"
                              onClick={() => setSelectedDisaggregationIds(prev => prev.filter(x => x !== id))}
                            >
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-3">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button 
                          variant="outline" 
                          className="h-8 rounded-full border-[#48c1cf] text-[#48c1cf] font-bold text-[10px] gap-2 px-5 hover:bg-cyan-50"
                        >
                          SELECT <Plus size={14} />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[300px] p-0" align="start">
                        <Command>
                          <CommandInput placeholder="Search disaggregations..." />
                          <CommandList>
                            <CommandEmpty>No disaggregations found.</CommandEmpty>
                            <CommandGroup>
                              {disaggregationLists.map(list => (
                                <CommandItem
                                  key={list.id}
                                  value={list.name}
                                  onSelect={() => {
                                    if (!selectedDisaggregationIds.includes(list.id)) {
                                      setSelectedDisaggregationIds([...selectedDisaggregationIds, list.id]);
                                    }
                                  }}
                                  className="cursor-pointer"
                                >
                                  {list.name}
                                  {selectedDisaggregationIds.includes(list.id) && <Check className="ml-auto w-4 h-4" />}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>

                    <Button 
                      variant="outline" 
                      onClick={() => setCreateListOpen(true)}
                      className="h-8 rounded-full border-[#48c1cf] text-[#48c1cf] font-bold text-[10px] gap-2 px-5 hover:bg-cyan-50"
                    >
                      ADD NEW <Plus size={14} />
                    </Button>
                  </div>

                  {/* Combined Categories */}
                  <div className="flex items-center gap-2 pt-2">
                    <Checkbox 
                      id="combined" 
                      checked={isCombinedCategories} 
                      onCheckedChange={(val) => setIsCombinedCategories(!!val)}
                      className="w-4 h-4 rounded border-gray-300 data-[state=checked]:bg-gray-400 data-[state=checked]:border-gray-400"
                    />
                    <Label htmlFor="combined" className="text-[14px] font-medium text-gray-700 cursor-pointer flex items-center gap-1.5">
                      Combined categories 
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <HelpCircle size={16} className="text-gray-400 cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-[400px] p-4 text-[13px] leading-relaxed">
                            <div className="space-y-4">
                              <p>If you choose to combine disaggregations, this means the values will be entered for</p>
                              <ul className="list-disc pl-5 space-y-1 text-gray-400">
                                <li>t1 / Administration</li>
                                <li>t2 / Administration</li>
                                <li>[...]</li>
                              </ul>
                              <p>If you choose NOT to combine disaggregations, this means the values will be entered for</p>
                              <ul className="list-disc pl-5 space-y-1 text-gray-400">
                                <li>t1</li>
                                <li>Administration</li>
                                <li>[...]</li>
                              </ul>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </Label>
                  </div>

                  {isCombinedCategories && selectedDisaggregationIds.length > 1 && (
                    <div className="bg-gray-50/50 p-4 rounded-xl border border-dashed border-gray-200 animate-in fade-in slide-in-from-left-2 duration-300">
                       <h5 className="text-[11px] font-bold text-[#48c1cf] uppercase tracking-wider mb-2">Combined Categories Preview</h5>
                       <div className="space-y-1.5 max-h-[150px] overflow-y-auto pr-2 scrollbar-thin">
                          {(() => {
                             const lists = selectedDisaggregationIds.map(id => systemLists?.find(l => l.id === id)).filter(Boolean);
                             if (lists.length < 2) return null;
                             
                             // Cartesian product of item names
                             const combinations = lists.reduce((acc: string[][], list) => {
                                const names = list!.items.map(i => i.name);
                                if (acc.length === 0) return names.map(n => [n]);
                                return acc.flatMap(prefix => names.map(n => [...prefix, n]));
                             }, []);

                             return combinations.slice(0, 10).map((combo, idx) => (
                               <div key={idx} className="flex items-center gap-2 text-[13px] text-gray-600 bg-white px-2 py-1 rounded border border-gray-100">
                                  {combo.map((name, i) => (
                                    <span key={i} className="flex items-center gap-1.5">
                                      {name}
                                      {i < combo.length - 1 && <span className="text-gray-300">/</span>}
                                    </span>
                                  ))}
                               </div>
                             ));
                          })()}
                          {selectedDisaggregationIds.length > 1 && (
                            <p className="text-[10px] text-gray-400 italic pt-1">Showing first 10 combinations...</p>
                          )}
                       </div>
                    </div>
                  )}

                  {/* Calculation Method */}
                  <div className="space-y-2 pt-2">
                    <Label className="text-[14px] font-bold text-gray-700 flex items-center gap-1.5">
                      Calculation method
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <HelpCircle size={14} className="text-gray-400 cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent>
                            The selected calculation method will determine how to calculate the grand total for that period.
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </Label>
                    <p className="text-[11px] text-gray-400">
                      The selected calculation method will determine how to calculate the grand total for that period.
                    </p>
                    <div className="flex items-center gap-8 pt-1">
                      <div className="flex items-center gap-2 cursor-pointer" onClick={() => setDisaggCalculationMethod("Sum")}>
                        <div className={cn(
                          "w-4 h-4 rounded-full border flex items-center justify-center transition-all",
                          disaggCalculationMethod === "Sum" ? "border-[#48c1cf] border-[5px]" : "border-gray-300"
                        )} />
                        <span className="text-[14px] font-medium text-gray-700">Sum</span>
                      </div>
                      <div className="flex items-center gap-2 cursor-pointer" onClick={() => setDisaggCalculationMethod("Average")}>
                        <div className={cn(
                          "w-4 h-4 rounded-full border flex items-center justify-center transition-all",
                          disaggCalculationMethod === "Average" ? "border-[#48c1cf] border-[5px]" : "border-gray-300"
                        )} />
                        <span className="text-[14px] font-medium text-gray-700">Average</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 7. Baseline & Targets Section */}
            <div className="space-y-4 pt-2">
              <h3 className="text-[15px] font-normal text-[#48c1cf]">Baseline & Targets</h3>
              
              <div className="space-y-4">
                <div className="space-y-1">
                  <Label className="text-[12px] font-bold text-gray-700">
                    Rate formula calculation <span className="text-red-500">*</span>
                  </Label>
                  <Select value={rateFormula} onValueChange={setRateFormula}>
                    <SelectTrigger className="h-10 border-gray-200 rounded-md text-[14px] font-medium text-gray-700 bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Relative to baseline (standard M&E)">Relative to baseline (standard M&E)</SelectItem>
                      <SelectItem value="Cumulative sum">Cumulative sum</SelectItem>
                      <SelectItem value="Average over periods">Average over periods</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <Label className="text-[12px] font-bold text-gray-600">Baseline value</Label>
                    <Input 
                      type="number"
                      value={baselineValue}
                      onChange={(e) => setBaselineValue(e.target.value)} 
                      className="h-10 border-gray-200 rounded-md text-[14px] font-medium text-gray-700 bg-white"
                      placeholder="0"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[12px] font-bold text-gray-600">Baseline date</Label>
                    <Input 
                      type="date"
                      value={baselineDate}
                      onChange={(e) => setBaselineDate(e.target.value)}
                      className="h-10 border-gray-200 rounded-md text-[14px] font-medium text-gray-700 bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Targets Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider pb-1.5 border-b border-gray-100">
                  <div className="w-[35%] pl-2">Date</div>
                  <div className="w-[35%] text-right">Target value</div>
                  <div className="w-[20%] text-right pr-4">Variation</div>
                  <div className="w-[10%]"></div>
                </div>
                
                {targets.map((target, idx) => {
                  const currentVal = parseFloat(target.value) || 0;
                  const baselineVal = parseFloat(baselineValue) || 0;
                  const variation = currentVal - baselineVal;
                  const isPositive = variation > 0;
                  const isZero = variation === 0;

                  return (
                    <div key={idx} className="flex items-center gap-4 py-1.5">
                      <div className="w-[35%]">
                        <Input 
                          type="date"
                          value={target.date}
                          className="h-8 border-b border-t-0 border-l-0 border-r-0 border-cyan-100 rounded-none shadow-none px-0 text-[13px] text-cyan-600 focus-visible:ring-0"
                          onChange={(e) => updateTarget(idx, "date", e.target.value)}
                        />
                      </div>
                      <div className="w-[35%]">
                        <Input 
                          type="number"
                          value={target.value}
                          disabled={!target.date}
                          className="h-8 border-b border-t-0 border-l-0 border-r-0 border-cyan-100 rounded-none shadow-none text-right px-0 text-[13px] font-bold text-cyan-600 focus-visible:ring-0 disabled:opacity-30 disabled:cursor-not-allowed"
                          onChange={(e) => updateTarget(idx, "value", e.target.value)}
                          placeholder="0"
                        />
                      </div>
                      <div className="w-[20%] text-right text-[13px] pr-4">
                        {!target.date || !target.value ? (
                          <span className="text-gray-300">-</span>
                        ) : (
                          <span className={cn(
                            "flex items-center justify-end gap-1 font-medium",
                            isPositive ? "text-emerald-500" : isZero ? "text-gray-400" : "text-rose-500"
                          )}>
                            {!isZero && (isPositive ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
                            {Math.abs(variation).toLocaleString()}
                          </span>
                        )}
                      </div>
                      <div className="w-[10%] flex justify-end">
                        <Button variant="ghost" size="icon" onClick={() => removeTargetRow(idx)} className="h-7 w-7 text-gray-300 hover:text-red-500 p-0">
                          <Trash size={13} />
                        </Button>
                      </div>
                    </div>
                  );
                })}

                <div className="pt-1">
                  <Button 
                    variant="outline" 
                    onClick={addTargetRow}
                    className="h-8 rounded-full border-[#48c1cf] text-[#48c1cf] font-bold text-[10px] gap-2 px-5 hover:bg-cyan-50"
                  >
                    ADD TARGET <Plus size={14} />
                  </Button>
                </div>
              </div>
            </div>

            {/* 8. Measuring Unit & Frequency */}
            <div className="grid grid-cols-2 gap-6 pt-2">
              <div className="space-y-1">
                <Label className="text-[12px] font-bold text-gray-700">
                   Measuring unit <span className="text-red-500">*</span>
                </Label>
                <Select value={unit} onValueChange={(val) => setUnit(val || "Number")}>
                  <SelectTrigger className="h-10 border-gray-200 rounded-md text-[14px] font-medium text-gray-700 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Number">Number</SelectItem>
                    <SelectItem value="Percentage">Percentage</SelectItem>
                    <SelectItem value="ETB">ETB</SelectItem>
                    <SelectItem value="USD">Dollar</SelectItem>
                    <SelectItem value="Hectare">Hectare</SelectItem>
                    <SelectItem value="Kilometer">Kilometer</SelectItem>
                    <SelectItem value="Person">Person</SelectItem>
                    <SelectItem value="Not applicable">Not applicable</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-[12px] font-bold text-gray-700">Frequency</Label>
                <Select value={frequency} onValueChange={(val) => setFrequency(val || "Once")}>
                  <SelectTrigger className="h-10 border-gray-200 rounded-md text-[14px] font-medium text-gray-700 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["Once", "Monthly", "Quarterly", "Semi-Annually", "Annually"].map(opt => (
                       <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* 9. Assignee */}
            <div className="space-y-1 pt-2">
              <Label className="text-[12px] font-bold text-gray-700">Assignee</Label>
              <Select value={assignee} onValueChange={(val) => setAssignee(val || "")}>
                <SelectTrigger className="h-10 border-gray-200 rounded-md text-[14px] font-medium text-gray-700 bg-white">
                  <SelectValue placeholder="Select staff..." />
                </SelectTrigger>
                <SelectContent>
                  {users?.map(user => (
                    <SelectItem key={user.id} value={user.name || user.email}>
                      <div className="flex flex-col">
                        <span className="font-medium">{user.name}</span>
                        <span className="text-[10px] text-gray-400">{user.email}</span>
                      </div>
                    </SelectItem>
                  ))}
                  {(!users || users.length === 0) && (
                    <SelectItem value="none" disabled>No staff found</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* 10. Data Sources */}
            <div className="space-y-1 pt-2">
              <Label className="text-[12px] font-bold text-gray-700">Data sources</Label>
              <Input 
                value={dataSources}
                onChange={(e) => setDataSources(e.target.value)}
                className="h-10 border-gray-200 rounded-md text-[14px] font-medium text-gray-700 bg-white"
              />
            </div>

            {/* 11. Data Collection Methods */}
            <div className="space-y-1 pt-2">
              <Label className="text-[12px] font-bold text-gray-700">Data collection methods</Label>
              <Input 
                value={collectionMethods}
                onChange={(e) => setCollectionMethods(e.target.value)}
                className=" border-gray-200 rounded-md text-[14px] font-medium text-gray-700 bg-white"
              />
            </div>

            {/* 12. Risks and assumptions */}
            <div className="space-y-1 pt-2">
              <Label className="text-[12px] font-bold text-gray-700">Risks and assumptions</Label>
              <Textarea 
                value={risks}
                onChange={(e) => setRisks(e.target.value)}
                className="min-h-[40px] border-gray-200 rounded-md text-[14px] font-medium text-gray-800 bg-white resize-none"
              />
            </div>

            {/* 13. Links Section */}
            <div className="space-y-4 pt-4 border-t border-gray-100">
               <div className="space-y-3">
                  <div className="flex items-center gap-2">
                     <Checkbox 
                        id="linkCustom" 
                        checked={linkCustomForm} 
                        onCheckedChange={(val) => {
                          setLinkCustomForm(!!val);
                          if (val) setLinkIndicators(false);
                        }}
                        className="w-4 h-4 rounded border-gray-300 data-[state=checked]:bg-[#48c1cf] data-[state=checked]:border-[#48c1cf]"
                     />
                     <Label htmlFor="linkCustom" className="text-[15px] font-normal text-[#48c1cf] cursor-pointer inline-flex items-center gap-1">
                        Link to custom form <HelpCircle size={15} className="text-[#48c1cf]" />
                     </Label>
                  </div>

                  {linkCustomForm && (
                    <div className="pl-6 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
                       <div className="space-y-1">
                          <Label className="text-[12px] font-bold text-gray-700">Custom Form <span className="text-red-500">*</span></Label>
                          <Select value={selectedFormId} onValueChange={setSelectedFormId}>
                             <SelectTrigger className="h-10 border-gray-200 rounded-md bg-white">
                                <SelectValue placeholder="Select form..." />
                             </SelectTrigger>
                             <SelectContent>
                                {forms?.filter(f => !f.projectId || f.projectId === projectId).map(form => (
                                   <SelectItem key={form.id} value={form.id}>{form.title}</SelectItem>
                                ))}
                             </SelectContent>
                          </Select>
                       </div>

                       <div className="space-y-1">
                          <Label className="text-[12px] font-bold text-gray-700">Calculation Method <span className="text-red-500">*</span></Label>
                          <Select value={calculationMethod} onValueChange={setCalculationMethod}>
                             <SelectTrigger className="h-10 border-gray-200 rounded-md bg-white">
                                <SelectValue />
                             </SelectTrigger>
                             <SelectContent>
                                <SelectItem value="Count">Count</SelectItem>
                                <SelectItem value="Sum">Sum</SelectItem>
                                <SelectItem value="Average">Average</SelectItem>
                                <SelectItem value="Percentage">Percentage</SelectItem>
                             </SelectContent>
                          </Select>
                       </div>

                       {calculationMethod === "Percentage" && (
                         <div className="space-y-6 pt-2 pb-2">
                           {/* Numerator */}
                           <div className="space-y-4">
                             <h4 className="text-[15px] font-normal text-[#48c1cf] inline-flex items-center gap-1">
                               Numerator <PercentageHelpTooltip />
                             </h4>
                             
                             <div className="space-y-1">
                                <Label className="text-[12px] font-bold text-gray-700">Calculation Method <span className="text-red-500">*</span></Label>
                                <Select value={numeratorCalcMethod} onValueChange={setNumeratorCalcMethod}>
                                   <SelectTrigger className="h-10 border-gray-200 rounded-md bg-white">
                                      <SelectValue />
                                   </SelectTrigger>
                                   <SelectContent>
                                      <SelectItem value="Count">Count</SelectItem>
                                      <SelectItem value="Sum">Sum</SelectItem>
                                      <SelectItem value="Average">Average</SelectItem>
                                   </SelectContent>
                                </Select>
                             </div>

                             {(numeratorCalcMethod === "Sum" || numeratorCalcMethod === "Average") && (
                               <div className="space-y-1">
                                  <Label className="text-[12px] font-bold text-gray-700">Value Field <span className="text-red-500">*</span></Label>
                                  <Select value={numeratorValueField} onValueChange={setNumeratorValueField}>
                                     <SelectTrigger className="h-10 border-gray-200 rounded-md bg-white">
                                        <SelectValue placeholder="Select field..." />
                                     </SelectTrigger>
                                     <SelectContent>
                                        {formFields.map(f => (
                                           <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>
                                        ))}
                                     </SelectContent>
                                  </Select>
                               </div>
                             )}

                             {renderFilters(numeratorFilters, setNumeratorFilters)}
                           </div>

                           {/* Denominator */}
                           <div className="space-y-4 pt-4 border-t border-gray-100">
                             <h4 className="text-[15px] font-normal text-[#48c1cf] inline-flex items-center gap-1">
                               Denominator <PercentageHelpTooltip />
                             </h4>
                             
                             <div className="space-y-1">
                                <Label className="text-[12px] font-bold text-gray-700">Calculation Method <span className="text-red-500">*</span></Label>
                                <Select value={denominatorCalcMethod} onValueChange={setDenominatorCalcMethod}>
                                   <SelectTrigger className="h-10 border-gray-200 rounded-md bg-white">
                                      <SelectValue />
                                   </SelectTrigger>
                                   <SelectContent>
                                      <SelectItem value="Count">Count</SelectItem>
                                      <SelectItem value="Sum">Sum</SelectItem>
                                      <SelectItem value="Average">Average</SelectItem>
                                   </SelectContent>
                                </Select>
                             </div>

                             {(denominatorCalcMethod === "Sum" || denominatorCalcMethod === "Average") && (
                               <div className="space-y-1">
                                  <Label className="text-[12px] font-bold text-gray-700">Value Field <span className="text-red-500">*</span></Label>
                                  <Select value={denominatorValueField} onValueChange={setDenominatorValueField}>
                                     <SelectTrigger className="h-10 border-gray-200 rounded-md bg-white">
                                        <SelectValue placeholder="Select field..." />
                                     </SelectTrigger>
                                     <SelectContent>
                                        {formFields.map(f => (
                                           <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>
                                        ))}
                                     </SelectContent>
                                  </Select>
                               </div>
                             )}

                             {renderFilters(denominatorFilters, setDenominatorFilters)}
                           </div>
                         </div>
                       )}

                       {calculationMethod !== "Percentage" && (calculationMethod === "Sum" || calculationMethod === "Average") && (
                         <div className="space-y-1">
                            <Label className="text-[12px] font-bold text-gray-700">Calculation Field <span className="text-red-500">*</span></Label>
                            <Select value={calculationField} onValueChange={setCalculationField}>
                               <SelectTrigger className="h-10 border-gray-200 rounded-md bg-white">
                                  <SelectValue placeholder="Select field to aggregate..." />
                               </SelectTrigger>
                               <SelectContent>
                                  {formFields.map(f => (
                                     <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>
                                  ))}
                                  {formFields.length === 0 && <SelectItem value="none" disabled>No fields found</SelectItem>}
                               </SelectContent>
                            </Select>
                         </div>
                       )}

                       <div className="space-y-1">
                          <Label className="text-[12px] font-bold text-gray-700">Unicity Field</Label>
                          <Select value={unicityField} onValueChange={setUnicityField}>
                             <SelectTrigger className="h-10 border-gray-200 rounded-md bg-white">
                                <SelectValue placeholder="Select field..." />
                             </SelectTrigger>
                             <SelectContent>
                                <SelectItem value="p1">p1 (Unique ID)</SelectItem>
                                {formFields.map(f => (
                                   <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>
                                ))}
                             </SelectContent>
                          </Select>
                       </div>

                       {disaggregations && selectedDisaggregationIds.length > 0 && (
                          <div className="pt-6 border-t border-gray-100 space-y-6">
                            {selectedDisaggregationIds.map(listId => {
                               const list = systemLists?.find(l => l.id === listId);
                               const selectedFieldId = disaggregationFieldMappings[listId] || "";
                               const selectedField = formFields.find(f => f.id === selectedFieldId);
                               
                               // Mocking the "options don't fit" warning for certain fields (e.g. p1)
                               const showWarning = (selectedFieldId === "p1" || selectedFieldId === "trtrtr - p1") && list?.name === "Activity types";

                               return (
                                 <div key={listId} className="space-y-4 animate-in fade-in slide-in-from-left-2 duration-200 bg-gray-50/30 p-4 rounded-xl border border-gray-100 mb-4">
                                    <div className="flex items-center justify-between">
                                      <h4 className="text-[14px] font-bold text-gray-800 flex items-center gap-2">
                                        <div className="w-1.5 h-6 bg-[#48c1cf] rounded-full" />
                                        {list?.name}
                                      </h4>
                                    </div>

                                    <div className="space-y-3">
                                      <div className="space-y-1">
                                         <Label className={cn("text-[12px] font-bold", showWarning ? "text-red-500" : "text-gray-700")}>Field <span className="text-red-500">*</span></Label>
                                         <Select 
                                           value={selectedFieldId} 
                                           onValueChange={(val) => {
                                             setDisaggregationFieldMappings(prev => ({ ...prev, [listId]: val }));
                                             // Reset mappings when field changes
                                             setCategoryMappings(prev => ({ ...prev, [listId]: {} }));
                                           }}
                                         >
                                           <SelectTrigger className={cn("h-10 border-gray-200 rounded-md bg-white shadow-sm", showWarning && "border-red-400 focus:ring-red-400")}>
                                              <SelectValue placeholder="Select field..." />
                                           </SelectTrigger>
                                           <SelectContent>
                                              <SelectItem value="p1">{selectedForm?.title || "Form"} - p1 (Unique ID)</SelectItem>
                                              {formFields.map(f => (
                                                 <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>
                                              ))}
                                           </SelectContent>
                                         </Select>
                                         {showWarning && (
                                           <div className="flex items-start gap-1.5 mt-1 text-red-500 animate-in fade-in duration-200">
                                              <Info size={14} className="mt-0.5 shrink-0" />
                                              <p className="text-[11px] leading-tight">The options in the field '{selectedFieldId}' do not fit the categories in disaggregation '{list?.name}'.</p>
                                           </div>
                                         )}
                                      </div>

                                      {/* Category Mapping Table */}
                                      {selectedField?.options && selectedField.options.length > 0 && (
                                        <div className="pt-4 space-y-3 border-t border-gray-200/50 mt-4">
                                          <div className="flex items-center justify-between pb-1">
                                            <Label className="text-[11px] font-bold text-[#48c1cf] uppercase tracking-wider">Map categories</Label>
                                            <TooltipProvider>
                                              <Tooltip>
                                                <TooltipTrigger asChild>
                                                  <HelpCircle size={14} className="text-gray-400 cursor-help" />
                                                </TooltipTrigger>
                                                <TooltipContent className="max-w-[300px] text-[12px]">
                                                  Map each category of the disaggregation to a specific option in the selected form field.
                                                </TooltipContent>
                                              </Tooltip>
                                            </TooltipProvider>
                                          </div>
                                          
                                          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 scrollbar-thin">
                                            {list?.items.map((item, itemIdx) => {
                                              const itemId = item.id || item.name;
                                              const currentMapping = categoryMappings[listId]?.[itemId] || "";

                                              return (
                                                <div key={itemIdx} className="flex items-center gap-3 bg-white p-2.5 rounded-lg border border-gray-100 shadow-sm transition-all hover:border-cyan-100">
                                                  <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2">
                                                      {item.color && (
                                                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                                                      )}
                                                      <span className="text-[13px] font-medium text-gray-700 truncate">{item.name}</span>
                                                    </div>
                                                  </div>
                                                  
                                                  <div className="w-[180px] shrink-0">
                                                    <Select 
                                                      value={currentMapping} 
                                                      onValueChange={(val) => {
                                                        setCategoryMappings(prev => ({
                                                          ...prev,
                                                          [listId]: {
                                                            ...(prev[listId] || {}),
                                                            [itemId]: val
                                                          }
                                                        }));
                                                      }}
                                                    >
                                                       <SelectTrigger className="h-8 border-gray-100 bg-gray-50/50 text-[12px] font-medium hover:bg-white transition-colors">
                                                          <SelectValue placeholder="Map to..." />
                                                       </SelectTrigger>
                                                       <SelectContent shadow-none className="border-gray-100 min-w-[150px]">
                                                          {selectedField.options?.map((opt: string) => (
                                                            <SelectItem key={opt} value={opt} className="text-[12px] focus:bg-cyan-50 focus:text-cyan-700">{opt}</SelectItem>
                                                          ))}
                                                       </SelectContent>
                                                    </Select>
                                                  </div>
                                                </div>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                 </div>
                               );
                            })}
                          </div>
                       )}

                       {calculationMethod !== "Percentage" && renderFilters(formFilters, setFormFilters)}
                    </div>
                  )}
               </div>

                <div className="flex items-center gap-2 pt-1">
                   <Checkbox 
                      id="linkInd" 
                      checked={linkIndicators} 
                      onCheckedChange={(val) => {
                        setLinkIndicators(!!val);
                        if (val) setLinkCustomForm(false);
                      }}
                      className="w-4 h-4 rounded border-gray-300 data-[state=checked]:bg-[#48c1cf] data-[state=checked]:border-[#48c1cf]"
                   />
                   <Label htmlFor="linkInd" className="text-[15px] font-normal text-[#48c1cf] cursor-pointer">Link to indicators</Label>
                </div>

                {linkIndicators && (
                   <div className="pl-6 space-y-4 pt-2 animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="space-y-1">
                        <Label className="text-[12px] font-bold text-gray-700">Calculation Method *</Label>
                        <Select value={indicatorCalcMethod} onValueChange={setIndicatorCalcMethod}>
                           <SelectTrigger className="h-10 border-gray-200 rounded-md bg-white">
                              <SelectValue />
                           </SelectTrigger>
                           <SelectContent>
                              <SelectItem value="Sum">Sum</SelectItem>
                              <SelectItem value="Average">Average</SelectItem>
                           </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-[12px] font-bold text-gray-700 font-sans">Indicator(s) to aggregate *</Label>
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {linkedIndicatorIds.map(id => {
                            const ind = allIndicators?.find(i => i.id === id);
                            return (
                              <Badge key={id} variant="secondary" className="bg-[#48c1cf]/10 text-[#48c1cf] border-0 pr-1 py-1 rounded-md text-[11px] font-medium flex items-center gap-1">
                                {ind?.name || "Unknown Indicator"}
                                <button 
                                  onClick={() => setLinkedIndicatorIds(prev => prev.filter(x => x !== id))}
                                  className="hover:text-red-500 transition-colors"
                                >
                                  <X size={12} />
                                </button>
                              </Badge>
                            );
                          })}
                        </div>
                        
                        <Popover>
                          <PopoverTrigger asChild>
                             <Button variant="outline" className="w-full h-10 border-gray-200 justify-between text-[13px] font-normal text-gray-500 rounded-md bg-white px-3 hover:bg-gray-50 transition-all">
                                {linkedIndicatorIds.length === 0 ? "Select indicators..." : `${linkedIndicatorIds.length} Selected`}
                                <Plus size={14} className="text-gray-400" />
                             </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[450px] p-0 border border-gray-100 shadow-xl rounded-xl" align="start">
                             <Command className="bg-white">
                                <CommandInput placeholder="Search indicators..." className="h-10 border-0 focus:ring-0 text-[13px]" />
                                <CommandList className="max-h-[300px]">
                                  <CommandEmpty>No indicators found.</CommandEmpty>
                                  <CommandGroup heading="Project Indicators">
                                    {allIndicators?.filter(i => i.id !== indicator?.id).map(ind => (
                                      <CommandItem
                                        key={ind.id}
                                        value={ind.name}
                                        onSelect={() => {
                                          setLinkedIndicatorIds(prev => 
                                            prev.includes(ind.id) ? prev.filter(id => id !== ind.id) : [...prev, ind.id]
                                          );
                                        }}
                                        className="flex flex-col items-start gap-0.5 py-2.5 px-3 rounded-lg data-[selected=true]:bg-cyan-50 group cursor-pointer"
                                      >
                                        <div className="flex items-center gap-2 w-full text-[13px] font-semibold text-gray-700 group-data-[selected=true]:text-cyan-700">
                                          <div className={cn(
                                            "w-4 h-4 rounded border flex items-center justify-center transition-all",
                                            linkedIndicatorIds.includes(ind.id) ? "bg-cyan-500 border-cyan-500" : "border-gray-200"
                                          )}>
                                            {linkedIndicatorIds.includes(ind.id) && <Check size={10} className="text-white" />}
                                          </div>
                                          {ind.name}
                                        </div>
                                        <span className="text-[10px] text-gray-400 ml-6 font-medium line-clamp-1">{ind.description || "No description provided"}</span>
                                      </CommandItem>
                                    ))}
                                  </CommandGroup>
                                </CommandList>
                             </Command>
                          </PopoverContent>
                        </Popover>
                      </div>
                   </div>
                )}
            </div>

            {/* Action Button - Placed at the end of content instead of fixed footer */}
            <div className="pt-8 pb-10 flex justify-center">
              <Button
                onClick={handleSave}
                disabled={!name.trim() || createIndicator.isPending || updateIndicator.isPending}
                className="h-10 bg-white border-2 border-[#48c1cf] text-[#48c1cf] text-[12px] font-bold rounded-full px-16 hover:bg-cyan-50 transition-all uppercase tracking-wide"
              >
                {(createIndicator.isPending || updateIndicator.isPending) ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  "Save"
                )}
              </Button>
            </div>
          </div>
        </div>
        
        <CreateSystemListDrawer 
          isOpen={createListOpen}
          onClose={() => setCreateListOpen(false)}
          onCreated={(newList) => {
            if (!selectedDisaggregationIds.includes(newList.id)) {
              setSelectedDisaggregationIds(prev => [...prev, newList.id]);
            }
          }}
        />
      </SheetContent>
    </Sheet>
  );
}
