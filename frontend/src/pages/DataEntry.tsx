import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { GitFork, Loader2, AlertCircle, AlertTriangle, ChevronDown, Plus } from "lucide-react";
import DataEntryMatrix from "../components/data-entry/DataEntryMatrix";
import { useProject } from "../hooks/useProjects";
import { useIndicators, useCalculateIndicators } from "../hooks/useIndicators";
import { useToast } from "../hooks/use-toast";
import { Button, buttonVariants } from "../components/ui/button";
import { cn } from "../lib/utils";
import { 
  DropdownMenu, 
  DropdownMenuTrigger, 
  DropdownMenuContent, 
  DropdownMenuItem 
} from "../components/ui/dropdown-menu";
import { 
  Popover, 
  PopoverTrigger, 
  PopoverContent 
} from "../components/ui/popover";
import { Checkbox } from "../components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "../components/ui/label";
import { Calculator, Download, Settings2 } from "lucide-react";
import { generatePeriods } from "../lib/indicator-calculations";

export type PeriodFrequency = "Once" | "Monthly" | "Quarterly" | "Yearly";

export default function DataEntry() {
  const { id } = useParams<{ id: string }>();
  const { data: project, isLoading: projectLoading, isError: projectError } = useProject(id);
  const { data: indicators, isLoading: indicatorsLoading, isError: indicatorsError, error } = useIndicators(id);
  const calculateMutation = useCalculateIndicators();
  const { toast } = useToast();

  const [frequency, setFrequency] = useState<PeriodFrequency | null>(null);
  const [isGroupByEnabled, setIsGroupByEnabled] = useState(true);

  // Compute available frequencies dynamically
  const availableFrequencies = indicators ? Array.from(new Set(indicators.map(i => i.frequency || "Once"))) as PeriodFrequency[] : [];
  
  // Set default frequency if none selected
  if (availableFrequencies.length > 0 && !frequency) {
    setFrequency(availableFrequencies[0]);
  }

  const filteredIndicators = indicators ? indicators.filter(i => (i.frequency || "Once") === frequency) : [];

  const [columnSettings, setColumnSettings] = useState({
    preset: "Default" as "Default" | "Custom",
    showBaseline: true,
    showProgress: true,
    showCumulative: true,
    showProgressTarget: true,
    showCumulativeTarget: true,
    showNotes: true,
    showFinalTarget: true,
  });

  if (projectLoading || indicatorsLoading) {
    return (
      <div className="flex flex-col items-center gap-4 text-gray-400 py-32">
        <Loader2 className="animate-spin" size={48} />
        <p className="text-sm font-bold">Loading indicators...</p>
      </div>
    );
  }

  if (projectError || indicatorsError || !project) {
    return (
      <div className="flex flex-col items-center gap-4 text-red-500 max-w-md text-center py-32 mx-auto">
        <AlertCircle size={48} />
        <p className="text-sm font-bold">Failed to load data entry</p>
        <p className="text-xs text-red-400">{(error as any)?.message || "Project not found"}</p>
        <Link 
          to="/projects" 
          className={cn(buttonVariants({ variant: "outline" }), "mt-4 h-11 px-8 rounded-xl border-2 border-gray-100 shadow-sm font-bold")}
        >
          Return to projects
        </Link>
      </div>
    );
  }

  // Period identification logic - Moved after project null check
  const periods = generatePeriods(
    project.startDate || "2026-01-01",
    project.endDate || "2026-12-31",
    frequency || "Quarterly"
  );
  const today = new Date();
  const foundPeriod = periods.find(p => today >= p.startDate && today <= p.endDate);
  const currentPeriod = foundPeriod || periods[1] || periods[0];
  const periodLabel = currentPeriod?.label || "Current Period";

  const hasNoDates = !project.startDate || !project.endDate;
  const isDateMismatch = !hasNoDates && (today < new Date(project.startDate!) || today > new Date(project.endDate!));

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Top Navigation */}
      <div className="flex items-center justify-between border-b border-gray-100 -mx-6 px-6 pb-2">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-light text-gray-500">Logframe</h1>
          <button className="w-8 h-8 rounded-full bg-[#5bc0de] text-white flex items-center justify-center hover:bg-[#46b8da] transition-all">
            <GitFork size={16} />
          </button>
        </div>

        <div className="flex items-center gap-8">
          <div className="flex items-center gap-1 text-sm font-medium text-gray-500 cursor-pointer hover:text-gray-700">
            All activities <ChevronDown size={14} />
          </div>
          <div className="flex items-center gap-6">
            <Link 
              to={`/projects/${project.id}/logframe`}
              className="text-sm font-semibold text-gray-500 hover:text-gray-700"
            >
              Logframe design
            </Link>
            <Link 
              to={`/projects/${project.id}/data-entry`}
              className="text-sm font-semibold text-[#5bc0de] border-b-2 border-[#5bc0de] pb-1"
            >
              Data entry
            </Link>
          </div>
        </div>
      </div>

      {/* Warnings Banner */}
      {(hasNoDates || isDateMismatch) && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 animate-in fade-in slide-in-from-top-4 duration-500">
          <div className="bg-amber-100 p-2 rounded-lg">
            <AlertTriangle size={20} className="text-amber-600" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold">Reporting Environment Warning</p>
            <p className="text-[12px] opacity-90">
              {hasNoDates 
                ? "Project dates are not fully defined in settings. Automated reporting periods may be inaccurate." 
                : `Current date matches fallback period "${periodLabel}" because today is outside the project range (${project.startDate} to ${project.endDate}).`}
            </p>
          </div>
          <Link 
            to={`/projects/${project.id}/settings`}
            className="text-[12px] font-bold underline underline-offset-4 hover:text-amber-900 transition-colors"
          >
            Adjust Dates
          </Link>
        </div>
      )}

      {/* Toolbar Controls */}
      <div className="flex flex-col gap-4">
        {/* Top Action Row */}
        <div className="flex items-center justify-end gap-3">
          {/* <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="h-9 px-4 rounded-full border-none bg-primary text-white font-bold hover:bg-primary/90 transition-all flex items-center gap-2">
                <Download size={16} strokeWidth={3} />
                IMPORT
                <ChevronDown size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 bg-[#333333] border-none text-white p-2 rounded-lg translate-y-2">
              <DropdownMenuItem className="focus:bg-[#444444] focus:text-white cursor-pointer py-3 px-4 text-sm font-medium border-b border-gray-700/50">
                Generate Data Entry Template
              </DropdownMenuItem>
              <DropdownMenuItem className="focus:bg-[#444444] focus:text-white cursor-pointer py-3 px-4 text-sm font-medium">
                Import Data Entry Template (BETA)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu> */}

          <Button 
            variant="outline" 
            onClick={() => {
              if (id) {
                calculateMutation.mutate({ 
                  projectId: id, 
                  startDate: currentPeriod?.startDate.toISOString().split('T')[0],
                  endDate: currentPeriod?.endDate.toISOString().split('T')[0]
                }, {
                  onSuccess: () => {
                    toast({
                      title: "Success",
                      description: `Indicator values calculated for ${periodLabel}.`,
                    });
                  },
                  onError: (err: any) => {
                    toast({
                      title: "Error",
                      description: err?.response?.data?.message || "Failed to calculate values.",
                      variant: "destructive",
                    });
                  }
                });
              }
            }}
            disabled={calculateMutation.isPending}
            className="h-9 px-4 rounded-full border-none bg-white text-primary border-primary border-2 font-bold hover:bg-primary/5 transition-all flex items-center gap-2"
          >
            {calculateMutation.isPending ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Calculator size={16} strokeWidth={3} />
            )}
            {calculateMutation.isPending ? "CALCULATING..." : "CALCULATE VALUES"}
          </Button>

          <div className="flex bg-white border-2 border-primary rounded-full overflow-hidden p-0.5 ml-2">
            {availableFrequencies.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFrequency(f)}
                className={cn(
                  "px-6 py-1.5 text-[11px] font-black transition-all rounded-full uppercase tracking-widest",
                  frequency === f 
                    ? "bg-primary text-white shadow-sm" 
                    : "text-primary hover:bg-primary/5"
                )}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Configuration Row */}
        <div className="flex items-center justify-end gap-6 text-[11px]">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="h-9 px-4 rounded-xl border-none bg-primary text-white font-bold hover:bg-primary/90 transition-all flex items-center gap-2 shadow-sm uppercase tracking-wide text-[11px]">
                <Settings2 size={16} strokeWidth={2.5} />
                Customize columns
                <ChevronDown size={14} />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64 bg-[#333333] border-none text-white p-4 rounded-lg shadow-2xl translate-y-2">
              <div className="space-y-4">
                <RadioGroup 
                  value={columnSettings.preset} 
                  onValueChange={(val: string) => setColumnSettings(prev => ({ ...prev, preset: val as "Default" | "Custom" }))}
                  className="flex items-center gap-4 border-b border-gray-700 pb-3"
                >
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="Default" id="default" className="border-white text-white" />
                    <Label htmlFor="default" className="text-[12px] font-bold">Default</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="Custom" id="custom" className="border-white text-white" />
                    <Label htmlFor="custom" className="text-[12px] font-bold">Custom</Label>
                  </div>
                </RadioGroup>

                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Checkbox 
                      id="baseline" 
                      checked={columnSettings.showBaseline} 
                      onCheckedChange={(val) => setColumnSettings(prev => ({ ...prev, showBaseline: !!val }))}
                      className="border-white data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                    />
                    <Label htmlFor="baseline" className="text-[12px] font-medium">Baseline</Label>
                  </div>

                  <div className="pl-2 border-l-2 border-gray-700 py-1 space-y-3">
                    <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest ml-1">For each period:</div>
                    {[
                      { id: 'showProgress', label: 'Progress' },
                      { id: 'showCumulative', label: 'Cumulative' },
                      { id: 'showProgressTarget', label: 'Progress target' },
                      { id: 'showCumulativeTarget', label: 'Cumulative target' },
                      { id: 'showNotes', label: 'Notes' },
                    ].map(col => (
                      <div key={col.id} className="flex items-center gap-3 ml-1">
                        <Checkbox 
                          id={col.id} 
                          checked={(columnSettings as any)[col.id]}
                          onCheckedChange={(val) => setColumnSettings(prev => ({ ...prev, [col.id]: !!val }))}
                          className="border-white data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                        />
                        <Label htmlFor={col.id} className="text-[12px] font-medium">{col.label}</Label>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-3">
                    <Checkbox 
                      id="final" 
                      checked={columnSettings.showFinalTarget} 
                      onCheckedChange={(val) => setColumnSettings(prev => ({ ...prev, showFinalTarget: !!val }))}
                      className="border-white data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                    />
                    <Label htmlFor="final" className="text-[12px] font-medium">Final target</Label>
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <div className="flex items-center gap-3 bg-white px-4 py-1.5 rounded-xl border-2 border-gray-100 shadow-sm">
             <Checkbox 
               id="groupby" 
               checked={isGroupByEnabled} 
               onCheckedChange={(val) => setIsGroupByEnabled(!!val)}
               className="w-5 h-5 border-gray-300 rounded text-primary focus:ring-primary"
             />
             <Label htmlFor="groupby" className="text-[11px] font-bold text-gray-600 block leading-tight cursor-pointer">
               Group by Goal, Outcome, Output, Activity
             </Label>
          </div>
        </div>
      </div>

      {/* Matrix */}
      <DataEntryMatrix 
        indicators={filteredIndicators || []} 
        projectId={id!} 
        frequency={frequency || "Quarterly"}
        isGroupByEnabled={isGroupByEnabled}
        columnSettings={columnSettings}
        projectStart={project.startDate}
        projectEnd={project.endDate}
        currentPeriod={currentPeriod}
      />
    </div>
  );
}
