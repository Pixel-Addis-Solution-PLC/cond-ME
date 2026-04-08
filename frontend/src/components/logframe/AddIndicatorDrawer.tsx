import { useState, useEffect } from "react";
import { X, Check, Loader2, GitFork, Plus, Trash2, Calendar, Link as LinkIcon, Info, Settings, Database, ChevronDown, Trash, HelpCircle } from "lucide-react";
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
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [unit, setUnit] = useState("Number");
  
  // Configuration
  const [dataType, setDataType] = useState<string>(IndicatorDataType.NUMBER);
  const [frequency, setFrequency] = useState("Once");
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
  const [calculationMethod, setCalculationMethod] = useState("Count");
  const [unicityField, setUnicityField] = useState("");
  const [linkIndicators, setLinkIndicators] = useState(false);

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
  const { data: forms } = useForms();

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
      setCalculationField(meta.calculationField || "");
      setFormFilters(meta.formFilters || []);
      setNumeratorCalcMethod(meta.numeratorCalcMethod || "Count");
      setNumeratorValueField(meta.numeratorValueField || "");
      setNumeratorFilters(meta.numeratorFilters || []);
      setDenominatorCalcMethod(meta.denominatorCalcMethod || "Count");
      setDenominatorValueField(meta.denominatorValueField || "");
      setDenominatorFilters(meta.denominatorFilters || []);
    } else {
      setName("");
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
      setCalculationField("");
      setFormFilters([]);
      setNumeratorCalcMethod("Count");
      setNumeratorValueField("");
      setNumeratorFilters([]);
      setDenominatorCalcMethod("Count");
      setDenominatorValueField("");
      setDenominatorFilters([]);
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
        calculationMethod,
        unicityField,
        linkIndicators,
        calculationField,
        formFilters,
        numeratorCalcMethod,
        numeratorValueField,
        numeratorFilters,
        denominatorCalcMethod,
        denominatorValueField,
        denominatorFilters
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

  const renderFilters = (filters: typeof formFilters, setFilters: (f: typeof formFilters) => void) => {
    return (
      <div className="space-y-4 pt-4">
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
             // For p1 and other text / dropdown fields
             customOperators = [
              { label: "Equal", value: "==" },
              { label: "Not equal", value: "!=" },
              { label: "Contains", value: "contains" },
             ];
          }

          return (
            <div key={filter.id} className="space-y-1.5">
              <Label className="text-[12px] font-bold text-gray-800 block">{field?.label || "Unknown Field"}</Label>
              <div className="flex gap-2 items-start">
                <Select value={filter.operator} onValueChange={(val) => {
                  const newFilters = [...filters];
                  newFilters[idx].operator = val;
                  setFilters(newFilters);
                }}>
                   <SelectTrigger className="h-9 w-[190px] shrink-0 border-gray-200 rounded-sm bg-white text-[13px] font-normal focus:ring-0 focus:border-[#48c1cf]">
                      <SelectValue placeholder="Select operator..." />
                   </SelectTrigger>
                   <SelectContent>
                      {customOperators.map(op => (
                        <SelectItem key={op.value} value={op.value}>{op.label}</SelectItem>
                      ))}
                   </SelectContent>
                </Select>

                {filter.operator === "between" ? (
                  <div className="flex-1 flex gap-2">
                     <Input 
                       type={isDateType ? "date" : isNumberType ? "number" : "text"}
                       value={filter.value.split(',')[0] || ''} 
                       onChange={(e) => {
                         const parts = filter.value.split(',');
                         const newFilters = [...filters];
                         newFilters[idx].value = `${e.target.value},${parts[1] || ''}`;
                         setFilters(newFilters);
                       }}
                       className="h-9 flex-1 border-gray-200 shadow-none rounded-sm text-[13px] bg-white font-normal focus-visible:ring-0 focus-visible:border-[#48c1cf]"
                     />
                     <span className="self-center text-gray-500 text-[12px]">to</span>
                     <Input 
                       type={isDateType ? "date" : isNumberType ? "number" : "text"}
                       value={filter.value.split(',')[1] || ''} 
                       onChange={(e) => {
                         const parts = filter.value.split(',');
                         const newFilters = [...filters];
                         newFilters[idx].value = `${parts[0] || ''},${e.target.value}`;
                         setFilters(newFilters);
                       }}
                       className="h-9 flex-1 border-gray-200 shadow-none rounded-sm text-[13px] bg-white font-normal focus-visible:ring-0 focus-visible:border-[#48c1cf]"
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
                    className="h-9 flex-1 border-[#48c1cf] shadow-none rounded-sm text-[13px] bg-white font-normal focus-visible:ring-0 hover:border-[#48c1cf]"
                  />
                )}

                <Button variant="ghost" size="icon" onClick={() => {
                  setFilters(filters.filter((_, i) => i !== idx));
                }} className="h-9 w-9 shrink-0 text-black hover:text-red-500 hover:bg-gray-100 flex items-center justify-center p-0 rounded-md">
                  <Trash2 size={18} fill="black" strokeWidth={0} />
                </Button>
              </div>
            </div>
          );
        })}
        
        <div className="pt-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="h-[30px] shadow-none rounded-full border-[#48c1cf] text-[#48c1cf] font-bold text-[10px] gap-2 px-4 hover:bg-cyan-50">
                 ADD FILTER <span className="bg-[#48c1cf] rounded-full p-0.5"><Plus size={11} className="text-white" strokeWidth={3} /></span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[300px] p-0 border-0 shadow-[0_4px_12px_rgba(0,0,0,0.15)] rounded-sm" align="start" sideOffset={4}>
               <Command className="bg-[#333333] text-white rounded-sm overflow-hidden shadow-none py-1">
                  <CommandInput placeholder="Search..." className="h-10 text-[13px] text-gray-300 placeholder:text-gray-500 border-0 focus:ring-0 shadow-none focus-visible:ring-0 [&>svg]:hidden px-4 bg-transparent border-b border-gray-600/50 rounded-none w-full" />
                  <CommandList className="max-h-[300px] p-0 mt-2 scrollbar-thin">
                     <CommandEmpty className="py-4 px-4 text-[13px] text-gray-400">No fields found.</CommandEmpty>
                     <CommandGroup className="px-0 py-0">
                       {formFields.map(f => (
                         <CommandItem
                            key={f.id}
                            value={f.label}
                            onSelect={() => {
                               let isDateType = f.type === "date" || f.label.toLowerCase().includes("date");
                               let isNumberType = f.type === "number" || f.type === "integer" || f.label.toLowerCase().includes("number");
                               let op = isDateType ? "<=" : isNumberType ? ">" : "==";
                               
                               // Adding a slight delay allows the popover to close gracefully in shadcn's command
                               setTimeout(() => {
                                 setFilters([...filters, { id: Math.random().toString(36).substring(7), fieldId: f.id, operator: op, value: "" }]);
                               }, 0);
                            }}
                            className="py-2.5 px-4 rounded-none text-[13px] font-medium text-gray-300 hover:text-white cursor-pointer data-[selected=true]:bg-white/10 data-[selected=true]:text-white transition-colors"
                         >
                            {f.label}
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
        <SheetHeader className="h-20 px-10 border-b border-gray-100 flex-row items-center gap-4 space-y-0 sticky top-0 bg-white z-10 shrink-0">
          <div className="flex flex-col text-left">
            <SheetTitle className="text-2xl font-normal text-[#48c1cf] leading-none">
              {isEdit ? `Edit ${elementTitle}` : `Add to ${elementTitle}`}
            </SheetTitle>
          </div>
        </SheetHeader>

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
            </div>

            {/* 6. Disaggregations */}
            <div className="flex items-center gap-2 pt-1">
               <Checkbox 
                id="disagg" 
                checked={disaggregations} 
                onCheckedChange={(val) => setDisaggregations(!!val)}
                className="w-4 h-4 rounded border-gray-300 data-[state=checked]:bg-[#48c1cf] data-[state=checked]:border-[#48c1cf]"
               />
               <Label htmlFor="disagg" className="text-[15px] font-normal text-[#48c1cf] cursor-pointer">Disaggregations</Label>
            </div>

            {/* 7. Baseline & Targets Section */}
            <div className="space-y-4 pt-2">
              <h3 className="text-[15px] font-normal text-[#48c1cf]">Baseline & Targets</h3>
              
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

              {/* Targets Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider pb-1.5 border-b border-gray-100">
                  <div className="w-[35%] pl-2">Date</div>
                  <div className="w-[35%] text-right">Target value</div>
                  <div className="w-[20%] text-right pr-4">Variation</div>
                  <div className="w-[10%]"></div>
                </div>
                
                {targets.map((target, idx) => (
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
                        className="h-8 border-b border-t-0 border-l-0 border-r-0 border-cyan-100 rounded-none shadow-none text-right px-0 text-[13px] font-bold text-cyan-600 focus-visible:ring-0"
                        onChange={(e) => updateTarget(idx, "value", e.target.value)}
                      />
                    </div>
                    <div className="w-[20%] text-right text-[13px] text-gray-400 pr-4">
                       <span className="flex items-center justify-end gap-1">
                          <ChevronDown size={14} /> 0
                       </span>
                    </div>
                    <div className="w-[10%] flex justify-end">
                      <Button variant="ghost" size="icon" onClick={() => removeTargetRow(idx)} className="h-7 w-7 text-gray-300 hover:text-red-500 p-0">
                        <Trash size={13} />
                      </Button>
                    </div>
                  </div>
                ))}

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
                    <SelectItem value="Currency">Currency</SelectItem>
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
                  {["Wondwosen Gizachew (wondiegiza@gmail.com)", "Abenezer Sisay", "Dagim Getachew"].map(name => (
                    <SelectItem key={name} value={name}>{name}</SelectItem>
                  ))}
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
                        onCheckedChange={(val) => setLinkCustomForm(!!val)}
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
                                {forms?.map(form => (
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

                       {calculationMethod !== "Percentage" && renderFilters(formFilters, setFormFilters)}
                    </div>
                  )}
               </div>

               <div className="flex items-center gap-2 pt-1">
                  <Checkbox 
                     id="linkInd" 
                     checked={linkIndicators} 
                     onCheckedChange={(val) => setLinkIndicators(!!val)}
                     className="w-4 h-4 rounded border-gray-300 data-[state=checked]:bg-[#48c1cf] data-[state=checked]:border-[#48c1cf]"
                  />
                  <Label htmlFor="linkInd" className="text-[15px] font-normal text-[#48c1cf] cursor-pointer">Link to indicators</Label>
               </div>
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
      </SheetContent>
    </Sheet>
  );
}
