import { useMemo, useState } from "react";
import { X, Pencil, Trash2, Plus, HelpCircle, Search, Check } from "lucide-react";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Checkbox } from "../ui/checkbox";
import { Input } from "../ui/input";
import { useProjects } from "../../hooks/useProjects";
import type { Report } from "../../types";

interface ReportOptionsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerate?: () => void;
  report: Report;
  formDefinition?: any;
  options: any;
  setOptions: (options: any) => void;
}

export default function ReportOptionsDrawer({ 
  isOpen, 
  onClose,
  onGenerate,
  report, 
  formDefinition,
  options,
  setOptions 
}: ReportOptionsDrawerProps) {
  const isIndicator = report.dataset === "Indicator Values";
  const { data: allProjects } = useProjects();
  const showProjectPicker = ["Project List", "Activity List"].includes(report.dataset);

  // Dynamic Fields Discovery
// ... (omitting lines 40-79 for brevity in thought, but I'll replace the whole section if needed)
// Wait, I'll use multi_replace for accuracy.

  // Dynamic Fields Discovery
  const availableFields = useMemo(() => {
    if (isIndicator) {
      return [
        { id: "name", label: "Indicator Name" },
        { id: "code", label: "Code" },
        { id: "type", label: "Type" },
        { id: "unit", label: "Unit" },
        { id: "node.name", label: "Project/Node" }
      ];
    }
    if (report.dataset === "Activity List") {
      return [
        { id: "code", label: "Activity code", type: "string" },
        { id: "title", label: "Description", type: "string" },
        { id: "parent.code", label: "Sub-activity code", type: "string" },
        { id: "project.title", label: "Project", type: "string" },
        { id: "project.status", label: "Project Status", type: "list", options: ["Active", "Completed", "In Design", "Suspended"] },
        { id: "metadata.status", label: "Activity Status", type: "list", options: ["Not Started", "In Progress", "Completed", "Cancelled"] },
        { id: "metadata.actualStartDate", label: "Actual start date", type: "date" },
        { id: "metadata.actualEndDate", label: "Actual end date", type: "date" },
        { id: "metadata.assignee", label: "Assignee", type: "string" },
        { id: "metadata.gender", label: "Gender", type: "list", options: ["Male", "Female"] },
        { id: "metadata.ageGroup", label: "Age Group", type: "list", options: ["Under 30", "Above 30"] },
        { id: "metadata.disabilityStatus", label: "Disability Status", type: "list", options: ["Visually impaired", "Hard of hearing", "Physical", "Intellectual", "Other", "None"] },
        { id: "metadata.activityTypes", label: "Activity Type", type: "list", options: ["Service delivery", "Planning", "Administration"] },
        { id: "metadata.unitOfMeasurement", label: "Unit of measurement", type: "string" },
        { id: "metadata.targetValue", label: "Target / Total Plan", type: "number" },
        { id: "metadata.actualPerformance", label: "Actual Performance", type: "number" },
        { id: "variance", label: "Variance (%)", type: "number" }
      ];
    }
    if (report.dataset === "Project List") {
      return [
        { id: "code", label: "Project Code", type: "string" },
        { id: "title", label: "Project Title", type: "string" },
        { id: "status", label: "Status", type: "list", options: ["Active", "Completed", "In Design", "Suspended"] },
        { id: "division", label: "Division", type: "string" },
        { id: "startDate", label: "Start date", type: "date" },
        { id: "endDate", label: "End date", type: "date" },
        { id: "budget", label: "Project Budget", type: "number" }
      ];
    }
    // If it's a form dataset
    if (formDefinition?.sections) {
      const fields: any[] = [];
      formDefinition.sections.forEach((s: any) => {
        if (s.fields) {
          s.fields.forEach((f: any) => {
            fields.push({ id: f.name || f.id, label: f.label || f.title });
          });
        }
      });
      return fields;
    }
    return [];
  }, [report.dataset, formDefinition, isIndicator]);

  const updateOption = (key: string, value: any) => {
    setOptions({ ...options, [key]: value });
  };

  return (
    <div className={cn(
      "fixed top-0 right-0 bottom-0 w-[450px] bg-white border-l border-gray-200 z-20 transition-transform duration-300 shadow-2xl flex flex-col",
      isOpen ? "translate-x-0" : "translate-x-full"
    )}>
      <div className="p-4 flex items-center justify-between border-b border-gray-100">
        <h2 className="text-[20px] font-medium text-primary">Options</h2>
        <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400">
          <X size={20} />
        </button>
      </div>

       <div className="flex-1 overflow-y-auto p-4 space-y-5 custom-scrollbar pb-24">
         {showProjectPicker && (
            <ProjectSelection 
               allProjects={allProjects || []} 
               selectedIds={options.selection || []} 
               onSelectionChange={(ids: string[]) => updateOption('selection', ids)} 
            />
         )}
         {isIndicator ? (
            <IndicatorOptions 
               options={options} 
               updateOption={updateOption} 
               availableFields={availableFields} 
            />
         ) : (
            <GenericOptions 
               options={options} 
               updateOption={updateOption} 
               availableFields={availableFields}
               allProjects={allProjects}
            />
         )}
       </div>

      <div className="absolute bottom-0 left-0 right-0 p-6 border-t border-gray-100 flex justify-center bg-gray-50/50">
        <Button 
           onClick={() => { onGenerate?.(); onClose(); }}
           className="w-full max-w-[200px] h-10 rounded-full bg-white border-2 border-primary text-primary font-bold uppercase tracking-widest text-[11px] hover:bg-primary/5 shadow-none"
        >
          GENERATE
        </Button>
      </div>
    </div>
  );
}

function ProjectSelection({ allProjects, selectedIds, onSelectionChange }: any) {
  const [search, setSearch] = useState("");
  const filtered = allProjects.filter((p: any) => 
    p.title?.toLowerCase().includes(search.toLowerCase()) || 
    p.code?.toLowerCase().includes(search.toLowerCase())
  );

  const toggleAll = () => {
    if (selectedIds.length === allProjects.length) {
      onSelectionChange([]);
    } else {
      onSelectionChange(allProjects.map((p: any) => p.id));
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
         <h3 className="text-[14px] font-medium text-primary uppercase tracking-wide">Selection</h3>
         <Button 
            variant="link" 
            className="text-[11px] text-primary p-0 h-auto font-bold uppercase tracking-tighter"
            onClick={toggleAll}
         >
            {selectedIds.length === allProjects.length ? "Deselect All" : "Select All"}
         </Button>
      </div>

      <div className="relative">
         <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
         <Input 
            className="pl-9 h-9 text-[13px] border-gray-200 focus:border-primary" 
            placeholder="Search projects..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
         />
      </div>

      <div className="max-h-[200px] overflow-y-auto border border-gray-100 rounded-sm divide-y divide-gray-50 custom-scrollbar">
         {filtered.length === 0 ? (
           <div className="p-4 text-[12px] text-gray-400 text-center italic">No projects found.</div>
         ) : (
           filtered.map((p: any) => (
            <div 
               key={p.id} 
               className="flex items-center gap-3 p-3 hover:bg-gray-50/50 cursor-pointer transition-colors group"
               onClick={() => {
                  const next = selectedIds.includes(p.id) 
                    ? selectedIds.filter((id: string) => id !== p.id)
                    : [...selectedIds, p.id];
                  onSelectionChange(next);
               }}
            >
               <div className={cn(
                 "w-4 h-4 rounded-sm border flex items-center justify-center transition-all",
                 selectedIds.includes(p.id) ? "bg-primary border-primary" : "border-gray-300 group-hover:border-primary"
               )}>
                  {selectedIds.includes(p.id) && <Check size={10} className="text-white" strokeWidth={4} />}
               </div>
               <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-medium text-gray-700 truncate">{p.title}</div>
                  <div className="text-[10px] text-gray-400 uppercase tracking-wider">{p.code}</div>
               </div>
            </div>
           ))
         )}
      </div>
    </div>
  );
}

function IndicatorOptions({ options, updateOption, availableFields }: any) {
  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-medium text-primary uppercase tracking-wide">Progress</h3>
            <div className="flex items-center gap-3 text-gray-400">
              <Pencil size={14} className="cursor-pointer hover:text-gray-600" />
              <Trash2 size={14} className="cursor-pointer hover:text-red-500" />
            </div>
          </div>
          <Select value={options.progressCalc || "sum"} onValueChange={(v) => updateOption('progressCalc', v)}>
            <SelectTrigger className="h-9 rounded-sm border-primary text-[13px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="sum">Sum</SelectItem>
              <SelectItem value="average">Average</SelectItem>
              <SelectItem value="count">Count</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 border-2 border-primary text-primary rounded-full text-[10px] font-bold uppercase hover:bg-primary/5 transition-all">
          <Plus size={14} strokeWidth={3} /> ADD MEASURE <HelpCircle size={14} className="ml-1" />
        </button>
      </div>

      <div className="space-y-2 pt-4">
        <h3 className="text-[14px] font-medium text-primary uppercase tracking-wide">Rows</h3>
        <Select value={options.groupBy} onValueChange={(v) => updateOption('groupBy', v)}>
          <SelectTrigger className="h-9 rounded-sm border-gray-300 text-[13px]"><SelectValue placeholder="Select field..." /></SelectTrigger>
          <SelectContent>
            {availableFields.map((f: any) => (
              <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <h3 className="text-[14px] font-medium text-primary uppercase tracking-wide">Columns</h3>
        <Select value={options.columnsBy || "none"} onValueChange={(v) => updateOption('columnsBy', v === 'none' ? "" : v)}>
          <SelectTrigger className="h-9 rounded-sm border-gray-300 text-[13px]"><SelectValue placeholder="Select field (Optional)..." /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">{" "}</SelectItem>
            {availableFields.map((f: any) => (
              <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

function GenericOptions({ options, updateOption, availableFields, allProjects }: any) {
  const [formatSearch, setFormatSearch] = useState("");

  const toggleBool = (key: string) => updateOption(key, !options[key]);

  return (
    <div className="space-y-5">

      {/* GROUPING */}
      <div className="space-y-2">
        <h3 className="text-[13px] font-semibold text-primary uppercase tracking-wide">Grouping</h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-gray-600">Rows (Group by)</label>
            <Select value={options.groupBy || "none"} onValueChange={v => updateOption('groupBy', v === 'none' ? "" : v)}>
              <SelectTrigger className="h-8 rounded-sm border-primary text-[12px]"><SelectValue placeholder="-" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none"> </SelectItem>
                {availableFields.map((f: any) => <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-gray-600">Columns (Pivot by)</label>
            <Select value={options.columnsBy || "none"} onValueChange={v => updateOption('columnsBy', v === 'none' ? "" : v)}>
              <SelectTrigger className="h-8 rounded-sm border-primary text-[12px]"><SelectValue placeholder="-" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none"> </SelectItem>
                {availableFields.map((f: any) => <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        {/* ADD DISAGGREGATION */}
        <button className="flex items-center gap-1.5 px-3 py-1.5 border border-primary text-primary rounded-full text-[10px] font-bold uppercase hover:bg-primary/5 transition-all">
          <Plus size={12} strokeWidth={3} /> ADD DISAGGREGATION
        </button>
      </div>

      {/* COLUMNS (display values) */}
      <div className="space-y-2">
        <h3 className="text-[13px] font-semibold text-primary uppercase tracking-wide">Columns</h3>
        <div className="flex flex-wrap gap-1.5">
          {(options.displayColumns || []).map((col: string, i: number) => (
            <span key={i} className="flex items-center gap-1 px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-[11px] font-medium">
              {col}
              <button onClick={() => updateOption('displayColumns', (options.displayColumns || []).filter((_: any, idx: number) => idx !== i))}>
                <X size={10} className="text-gray-400 hover:text-red-500" />
              </button>
            </span>
          ))}
        </div>
        <Select onValueChange={v => {
          const cols = options.displayColumns || [];
          if (!cols.includes(v)) updateOption('displayColumns', [...cols, v]);
        }}>
          <SelectTrigger className="h-8 rounded-sm border-gray-200 text-[12px]"><SelectValue placeholder="Add column..." /></SelectTrigger>
          <SelectContent>
            {availableFields.map((f: any) => <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <button className="flex items-center gap-1.5 px-3 py-1.5 border border-primary text-primary rounded-full text-[10px] font-bold uppercase hover:bg-primary/5 transition-all">
          <Plus size={12} strokeWidth={3} /> ADD DISAGGREGATION
        </button>
      </div>

      {/* ORDER BY */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-gray-600">Order by</label>
          <Select value={options.orderBy || "none"} onValueChange={v => updateOption('orderBy', v === 'none' ? "" : v)}>
            <SelectTrigger className="h-8 rounded-sm border-gray-200 text-[12px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none"> </SelectItem>
              {availableFields.map((f: any) => <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-gray-600">Direction</label>
          <Select value={options.orderDirection || "asc"} onValueChange={v => updateOption('orderDirection', v)}>
            <SelectTrigger className="h-8 rounded-sm border-gray-200 text-[12px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="asc">Ascending</SelectItem>
              <SelectItem value="desc">Descending</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* TOTALS */}
      <div className="space-y-2">
        <h3 className="text-[13px] font-semibold text-primary uppercase tracking-wide">Totals</h3>
        <div className="space-y-1.5">
          <label className="flex items-center gap-2 cursor-pointer" onClick={() => toggleBool('showRowsTotal')}>
            <div className={cn("w-3.5 h-3.5 rounded border-2 flex items-center justify-center shrink-0 transition-all",
              options.showRowsTotal ? "bg-primary border-primary" : "border-gray-300")}>
              {options.showRowsTotal && <svg width="7" height="5" viewBox="0 0 7 5" fill="none"><path d="M1 2.5L2.5 4L6 1" stroke="white" strokeWidth="1.5" strokeLinecap="round"/></svg>}
            </div>
            <span className="text-[12px] text-gray-600">show rows total</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer" onClick={() => toggleBool('showColumnsTotal')}>
            <div className={cn("w-3.5 h-3.5 rounded border-2 flex items-center justify-center shrink-0 transition-all",
              options.showColumnsTotal ? "bg-primary border-primary" : "border-gray-300")}>
              {options.showColumnsTotal && <svg width="7" height="5" viewBox="0 0 7 5" fill="none"><path d="M1 2.5L2.5 4L6 1" stroke="white" strokeWidth="1.5" strokeLinecap="round"/></svg>}
            </div>
            <span className="text-[12px] text-gray-600">show columns total</span>
          </label>
        </div>
      </div>

      {/* FILTERS */}
      <div className="space-y-2 border-t border-gray-100 pt-3">
        <h3 className="text-[13px] font-semibold text-primary uppercase tracking-wide">Filters</h3>

        <div className="space-y-2">
          {options.filters?.map((filter: any, idx: number) => (
            <div key={idx} className="p-3 border border-gray-100 rounded-sm bg-gray-50/30 space-y-2 relative">
              <button
                onClick={() => { const next = [...options.filters]; next.splice(idx, 1); updateOption('filters', next); }}
                className="absolute right-2 top-2 text-gray-300 hover:text-red-500 transition-colors"
              >
                <Trash2 size={12} />
              </button>
              <div className="text-[11px] font-bold text-gray-700">
                {availableFields.find((f: any) => f.id === filter.field)?.label || filter.field}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(() => {
                  const field = availableFields.find((f: any) => f.id === filter.field);
                  const type = field?.type || "string";
                  const isProjectField = ['project.title', 'projectId', 'project.status'].includes(filter.field);

                  const operators = type === 'date'
                    ? [{ v: 'before_equal', l: 'Before or equal' }, { v: 'after_equal', l: 'After or equal' }, { v: 'between', l: 'Between' }, { v: 'is_empty', l: 'Is empty' }]
                    : type === 'list'
                    ? [{ v: 'equal', l: 'Is' }, { v: 'not_equal', l: 'Is not' }, { v: 'is_empty', l: 'Is empty' }]
                    : [{ v: 'contains', l: 'Contains' }, { v: 'equal', l: 'Equal' }, { v: 'not_equal', l: 'Not equal' }, { v: 'is_empty', l: 'Is empty' }];

                  return (
                    <>
                      <Select value={filter.operator} onValueChange={op => { const next = [...options.filters]; next[idx] = { ...next[idx], operator: op }; updateOption('filters', next); }}>
                        <SelectTrigger className="h-8 text-[12px] border-gray-200"><SelectValue /></SelectTrigger>
                        <SelectContent>{operators.map(op => <SelectItem key={op.v} value={op.v}>{op.l}</SelectItem>)}</SelectContent>
                      </Select>

                      {filter.operator !== 'is_empty' && (
                        isProjectField ? (
                          <Select value={filter.value} onValueChange={val => { const next = [...options.filters]; next[idx] = { ...next[idx], value: val }; updateOption('filters', next); }}>
                            <SelectTrigger className="h-8 text-[12px] border-gray-200"><SelectValue placeholder="Select project..." /></SelectTrigger>
                            <SelectContent>
                              {(allProjects || []).map((p: any) => (
                                <SelectItem key={p.id} value={p.title}>{p.code} - {p.title}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : type === 'list' ? (
                          <Select value={filter.value} onValueChange={val => { const next = [...options.filters]; next[idx] = { ...next[idx], value: val }; updateOption('filters', next); }}>
                            <SelectTrigger className="h-8 text-[12px] border-gray-200"><SelectValue placeholder="Select..." /></SelectTrigger>
                            <SelectContent>{field?.options?.map((opt: string) => <SelectItem key={opt} value={opt}>{opt}</SelectItem>)}</SelectContent>
                          </Select>
                        ) : (
                          <Input className="h-8 text-[12px] border-gray-200" type={type === 'date' ? 'date' : 'text'} placeholder={type === 'date' ? '' : 'Value'}
                            value={filter.value || ""} onChange={e => { const next = [...options.filters]; next[idx] = { ...next[idx], value: e.target.value }; updateOption('filters', next); }} />
                        )
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          ))}
        </div>

        <Select onValueChange={fieldId => {
          if (!options.filters?.some((f: any) => f.field === fieldId)) {
            updateOption('filters', [...(options.filters || []), { field: fieldId, operator: 'equal', value: '' }]);
          }
        }}>
          <SelectTrigger className="w-auto h-8 border-2 border-primary text-primary rounded-full px-3 text-[10px] font-bold uppercase hover:bg-primary/5 shadow-none focus:ring-0">
            <div className="flex items-center gap-1.5"><Plus size={12} strokeWidth={3} /> ADD FILTER</div>
          </SelectTrigger>
          <SelectContent>{availableFields.map((f: any) => <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>)}</SelectContent>
        </Select>

        {/* Hide blank column */}
        <label className="flex items-center gap-2 cursor-pointer mt-1" onClick={() => toggleBool('hideBlankColumn')}>
          <div className={cn("w-3.5 h-3.5 rounded border-2 flex items-center justify-center shrink-0 transition-all",
            options.hideBlankColumn ? "bg-primary border-primary" : "border-gray-300")}>
            {options.hideBlankColumn && <svg width="7" height="5" viewBox="0 0 7 5" fill="none"><path d="M1 2.5L2.5 4L6 1" stroke="white" strokeWidth="1.5" strokeLinecap="round"/></svg>}
          </div>
          <span className="text-[12px] text-gray-600">Hide blank column</span>
        </label>
      </div>
    </div>
  );
}
