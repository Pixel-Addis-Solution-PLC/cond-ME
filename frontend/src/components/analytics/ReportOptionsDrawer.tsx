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
  report: Report;
  formDefinition?: any;
  options: any;
  setOptions: (options: any) => void;
}

export default function ReportOptionsDrawer({ 
  isOpen, 
  onClose, 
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
        { id: "metadata.actualStartDate", label: "Actual start date", type: "date" },
        { id: "metadata.actualEndDate", label: "Actual end date", type: "date" },
        { id: "metadata.assignee", label: "Assignee", type: "string" }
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
      "fixed top-[120px] right-0 bottom-0 w-[450px] bg-white border-l border-gray-200 z-20 transition-transform duration-300 shadow-2xl flex flex-col",
      isOpen ? "translate-x-0" : "translate-x-full"
    )}>
      <div className="p-6 flex items-center justify-between border-b border-gray-100">
        <h2 className="text-[20px] font-medium text-[#00acc1]">Options</h2>
        <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400">
          <X size={20} />
        </button>
      </div>

       <div className="flex-1 overflow-y-auto p-8 space-y-10 custom-scrollbar pb-32">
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
            />
         )}
       </div>

      <div className="absolute bottom-0 left-0 right-0 p-6 border-t border-gray-100 flex justify-center bg-gray-50/50">
        <Button 
           onClick={() => { onClose(); }}
           className="w-full max-w-[200px] h-10 rounded-full bg-white border-2 border-[#00acc1] text-[#00acc1] font-bold uppercase tracking-widest text-[11px] hover:bg-[#00acc1]/5 shadow-none"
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
    <div className="space-y-4">
      <div className="flex items-center justify-between">
         <h3 className="text-[14px] font-medium text-[#00acc1] uppercase tracking-wide">Selection</h3>
         <Button 
            variant="link" 
            className="text-[11px] text-[#00acc1] p-0 h-auto font-bold uppercase tracking-tighter"
            onClick={toggleAll}
         >
            {selectedIds.length === allProjects.length ? "Deselect All" : "Select All"}
         </Button>
      </div>

      <div className="relative">
         <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
         <Input 
            className="pl-9 h-9 text-[13px] border-gray-200 focus:border-[#00acc1]" 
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
                 selectedIds.includes(p.id) ? "bg-[#00acc1] border-[#00acc1]" : "border-gray-300 group-hover:border-[#00acc1]"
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
    <div className="space-y-10">
      <div className="space-y-6">
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-medium text-[#00acc1] uppercase tracking-wide">Progress</h3>
            <div className="flex items-center gap-3 text-gray-400">
              <Pencil size={14} className="cursor-pointer hover:text-gray-600" />
              <Trash2 size={14} className="cursor-pointer hover:text-red-500" />
            </div>
          </div>
          <Select value={options.progressCalc || "sum"} onValueChange={(v) => updateOption('progressCalc', v)}>
            <SelectTrigger className="h-9 rounded-sm border-[#00acc1] text-[13px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="sum">Sum</SelectItem>
              <SelectItem value="average">Average</SelectItem>
              <SelectItem value="count">Count</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 border-2 border-[#00acc1] text-[#00acc1] rounded-full text-[10px] font-bold uppercase hover:bg-[#00acc1]/5 transition-all">
          <Plus size={14} strokeWidth={3} /> ADD MEASURE <HelpCircle size={14} className="ml-1" />
        </button>
      </div>

      <div className="space-y-4 pt-4">
        <h3 className="text-[14px] font-medium text-[#00acc1] uppercase tracking-wide">Rows</h3>
        <Select value={options.groupBy} onValueChange={(v) => updateOption('groupBy', v)}>
          <SelectTrigger className="h-9 rounded-sm border-gray-300 text-[13px]"><SelectValue placeholder="Select field..." /></SelectTrigger>
          <SelectContent>
            {availableFields.map((f: any) => (
              <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-4">
        <h3 className="text-[14px] font-medium text-[#00acc1] uppercase tracking-wide">Columns</h3>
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

function GenericOptions({ options, updateOption, availableFields }: any) {
  return (
    <div className="space-y-10">
      <div className="space-y-4">
        <h3 className="text-[14px] font-medium text-[#00acc1] uppercase tracking-wide">Grouping</h3>
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[12px] font-bold text-gray-700">Rows (Group by)</label>
            <Select value={options.groupBy || "none"} onValueChange={(v) => updateOption('groupBy', v === 'none' ? "" : v)}>
              <SelectTrigger className="h-9 rounded-sm border-[#00acc1] text-[13px]"><SelectValue placeholder="-" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{" "}</SelectItem>
                {availableFields.map((f: any) => (
                  <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-[12px] font-bold text-gray-700">Columns (Pivot by)</label>
            <Select value={options.columnsBy || "none"} onValueChange={(v) => updateOption('columnsBy', v === 'none' ? "" : v)}>
              <SelectTrigger className="h-9 rounded-sm border-[#00acc1] text-[13px]"><SelectValue placeholder="-" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{" "}</SelectItem>
                {availableFields.map((f: any) => (
                  <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-[12px] font-bold text-gray-700">Order by</label>
            <Select value={options.orderBy} onValueChange={(v) => updateOption('orderBy', v)}>
              <SelectTrigger className="h-9 rounded-sm border-gray-300 text-[13px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {availableFields.map((f: any) => (
                  <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-[14px] font-medium text-[#00acc1] uppercase tracking-wide">Formatting</h3>
        <button className="flex items-center gap-2 px-4 py-2 border-2 border-[#00acc1] text-[#00acc1] rounded-full text-[10px] font-bold uppercase hover:bg-[#00acc1]/5 transition-all">
          <Plus size={14} strokeWidth={3} /> ADD FORMAT
        </button>
      </div>

      <div className="space-y-4 pt-4 border-t border-gray-100">
        <h3 className="text-[14px] font-medium text-[#00acc1] uppercase tracking-wide pb-2">Filters</h3>
        
        <div className="space-y-4">
           {options.filters?.map((filter: any, idx: number) => (
             <div key={idx} className="p-4 border border-gray-100 rounded-sm bg-gray-50/30 space-y-3 relative group">
                <button 
                  onClick={() => {
                    const next = [...options.filters];
                    next.splice(idx, 1);
                    updateOption('filters', next);
                  }}
                  className="absolute -right-2 -top-2 w-6 h-6 bg-white border border-gray-200 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 size={12} />
                </button>

                <div className="text-[12px] font-bold text-gray-700">
                   {availableFields.find((f: any) => f.id === filter.field)?.label || filter.field}
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                   {(() => {
                      const field = availableFields.find((f: any) => f.id === filter.field);
                      const type = field?.type || "string";
                      
                      const operators = type === 'date' 
                        ? [
                            { v: 'before_equal', l: 'Before or equal' },
                            { v: 'after_equal', l: 'After or equal' },
                            { v: 'between', l: 'Between' },
                            { v: 'is_empty', l: 'Is empty' }
                          ]
                        : type === 'list'
                        ? [
                            { v: 'equal', l: 'Is' },
                            { v: 'not_equal', l: 'Is not' },
                            { v: 'is_empty', l: 'Is empty' }
                          ]
                        : [
                            { v: 'contains', l: 'Contains' },
                            { v: 'equal', l: 'Equal' },
                            { v: 'not_equal', l: 'Not equal' },
                            { v: 'is_empty', l: 'Is empty' }
                          ];

                      return (
                        <>
                          <Select 
                            value={filter.operator} 
                            onValueChange={(op) => {
                               const next = [...options.filters];
                               next[idx] = { ...next[idx], operator: op };
                               updateOption('filters', next);
                            }}
                          >
                            <SelectTrigger className="h-8 text-[12px] border-gray-200">
                               <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                               {operators.map(op => (
                                 <SelectItem key={op.v} value={op.v}>{op.l}</SelectItem>
                               ))}
                            </SelectContent>
                          </Select>

                          {filter.operator !== 'is_empty' && (
                             type === 'list' ? (
                               <Select 
                                  value={filter.value} 
                                  onValueChange={(val) => {
                                     const next = [...options.filters];
                                     next[idx] = { ...next[idx], value: val };
                                     updateOption('filters', next);
                                  }}
                               >
                                  <SelectTrigger className="h-8 text-[12px] border-gray-200">
                                     <SelectValue placeholder="Select..." />
                                  </SelectTrigger>
                                  <SelectContent>
                                     {field?.options?.map((opt: string) => (
                                       <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                                     ))}
                                  </SelectContent>
                               </Select>
                             ) : (
                               <Input 
                                  className="h-8 text-[12px] border-gray-200"
                                  type={type === 'date' ? 'date' : 'text'}
                                  placeholder={type === 'date' ? '' : 'Value'}
                                  value={filter.value || ""}
                                  onChange={(e) => {
                                     const next = [...options.filters];
                                     next[idx] = { ...next[idx], value: e.target.value };
                                     updateOption('filters', next);
                                  }}
                               />
                             )
                          )}
                        </>
                      );
                   })()}
                </div>
             </div>
           ))}
        </div>

        <Select onValueChange={(fieldId) => {
             const filterExists = options.filters?.some((f: any) => f.field === fieldId);
             if (!filterExists) {
                const next = [...(options.filters || []), { field: fieldId, operator: 'equal', value: '' }];
                updateOption('filters', next);
             }
        }}>
           <SelectTrigger className="w-auto h-9 border-2 border-[#00acc1] text-[#00acc1] rounded-full px-4 text-[10px] font-bold uppercase hover:bg-[#00acc1]/5 transition-all shadow-none focus:ring-0">
             <div className="flex items-center gap-2">
                <Plus size={14} strokeWidth={3} /> ADD FILTER
             </div>
           </SelectTrigger>
           <SelectContent>
              {availableFields.map((f: any) => (
                <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>
              ))}
           </SelectContent>
        </Select>
      </div>
    </div>
  );
}
