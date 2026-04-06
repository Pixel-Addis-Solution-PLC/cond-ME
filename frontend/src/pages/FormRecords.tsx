import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Plus,
  Database,
  LayoutTemplate,
  ChevronDown,
  Download,
  Upload,
  Search,
  Loader2,
  AlertCircle,
  X,
  Save,
  Target,
  Check,
  Grid3X3,
  MapPin,
  Navigation,
  PenTool,
  Network,
  Link as LinkIcon,
  Share2
} from "lucide-react";
import RecordsGrid from "../components/forms/RecordsGrid";
import {
  useFormDefinition,
  useFormRecords,
  useSubmitRecord,
  useUpdateRecord,
  useDeleteRecord
} from "../hooks/useForms";
import { useProjects } from "../hooks/useProjects";
import { useUsers } from "../hooks/useUsers";
import { useSystemLists, useSystemList } from "../hooks/useSystemLists";
import { useLogframeTree } from "../hooks/useLogframe";
import { cn } from "../lib/utils";
import type { FormDefinition, FormField, FormRecord, Project, User, SystemList, LogframeNode } from "../types";

import FormHeader from "../components/forms/FormHeader";
import ShareFormDrawer from "../components/forms/ShareFormDrawer";
import { Button, buttonVariants } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Textarea } from "../components/ui/textarea";

export default function FormRecords() {
  const { id } = useParams<{ id: string }>();
  const { data: form, isLoading: isLoadingForm, isError: isErrorForm } = useFormDefinition(id);
  const { data: records, isLoading: recordsLoading } = useFormRecords(id);
  const submitRecord = useSubmitRecord();
  const updateRecord = useUpdateRecord();
  const deleteRecord = useDeleteRecord();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<FormRecord | null>(null);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [isShareOpen, setIsShareOpen] = useState(false);

  const handleEdit = (record: FormRecord) => {
    setEditingRecord(record);
    setFormData(record.data);
    setIsDrawerOpen(true);
  };

  const handleDelete = (recordId: string) => {
    if (confirm("Are you sure you want to delete this record? This action cannot be undone.")) {
      deleteRecord.mutate({ id: recordId, formId: id || "" });
    }
  };

  const handleFieldChange = (fieldId: string, value: any) => {
    setFormData(prev => ({ ...prev, [fieldId]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingRecord) {
      updateRecord.mutate({
        id: editingRecord.id,
        formId: id || "",
        data: formData
      }, {
        onSuccess: () => {
          setIsDrawerOpen(false);
          setEditingRecord(null);
          setFormData({});
        }
      });
    } else {
      submitRecord.mutate({
        formId: id || "",
        data: formData,
        status: "PENDING"
      }, {
        onSuccess: () => {
          setIsDrawerOpen(false);
          setFormData({});
        }
      });
    }
  };

  if (isLoadingForm) return <LoadingRecords />;
  if (isErrorForm || !form) return <ErrorRecords />;

  const allFields = form.sections.flatMap(s => s.fields).sort((a, b) => a.order - b.order);

  return (
    <div className="flex bg-gray-50/50 h-full overflow-hidden flex-col">
      {/* New Unified Header */}
      <FormHeader
        id={id!}
        title={form.title}
        onEditClick={() => { }} // Could trigger FormInfoDrawer if needed
        onShareClick={() => setIsShareOpen(true)}
      />

      {/* Toolbar / Actions Bar */}
      <div className="bg-[#f8f9fa] border-b border-gray-200 px-6 py-3 flex items-center justify-between sticky top-0 z-10 shadow-[0_2px_10px_rgba(0,0,0,0.03)] shrink-0">
        <div className="flex items-center gap-4">
          <Button
            onClick={() => setIsDrawerOpen(true)}
            variant="brand"
            className="flex items-center gap-2 h-11 px-6 rounded-xl shadow-md transition-all font-bold"
          >
            <Plus size={18} strokeWidth={2.5} />
            Add new {form.labels?.singular || "entry"}
          </Button>

          <div className="h-6 w-px bg-gray-200 mx-2" />

          <div className="flex items-center gap-1 bg-white border border-gray-200 p-1 rounded-lg">
            <button className="p-2 text-gray-400 hover:text-primary hover:bg-gray-50 rounded-md transition-all" title="Upload/Import">
              <Upload size={14} />
            </button>
            <button className="p-2 text-gray-400 hover:text-primary hover:bg-gray-50 rounded-md transition-all" title="Download/Export">
              <Download size={14} />
            </button>
            <button className="p-2 text-gray-400 hover:text-primary hover:bg-gray-50 rounded-md transition-all" title="Share Link" onClick={() => setIsShareOpen(true)}>
              <Share2 size={14} />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors z-10" size={14} />
            <Input
              type="text"
              placeholder="Search records..."
              className="pl-9 pr-4 h-10 bg-white border-2 border-gray-100 rounded-xl text-xs focus:border-primary/30 transition-all w-64 shadow-sm font-medium"
            />
          </div>
          <span className="text-[11px] font-bold text-gray-400 bg-white px-4 py-2 rounded-xl border-2 border-gray-100 shadow-sm">
            {records?.length || 0} Total records
          </span>
        </div>
      </div>

      {/* Grid View */}
      <RecordsGrid
        fields={allFields}
        records={records || []}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {/* Create/Edit Record Drawer */}
      <Sheet open={isDrawerOpen} onOpenChange={(open) => { if (!open) { setIsDrawerOpen(false); setEditingRecord(null); setFormData({}); } }}>
        <SheetContent className="p-0 sm:max-w-[850px] border-l border-gray-100 flex flex-col h-full bg-white">
          <SheetHeader className="px-8 pt-8 pb-4 bg-white border-b border-gray-50 flex-row items-center gap-4 space-y-0">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <Database size={24} />
            </div>
            <div className="flex-1">
              <SheetTitle className="text-[10px] text-gray-400 font-bold mt-1">{form.title}</SheetTitle>
              <h2 className="text-xl font-bold text-primary tracking-tight">
                {editingRecord ? "Edit record" : "Add new record"}
              </h2>
            </div>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin">
            <form onSubmit={handleSubmit} className="space-y-6">
              {form.sections.map(section => (
                <div key={section.id} className="space-y-6 pb-2">
                  <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-gray-50" />
                    <span className="text-[11px] font-bold text-gray-400">{section.title}</span>
                    <div className="h-px flex-1 bg-gray-50" />
                  </div>

                  <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                    {section.fields.map(field => (
                      <div key={field.id} className="space-y-1.5 flex flex-col">
                        <Label className="text-[11px] font-bold text-gray-400">
                          {field.label} {field.required && <span className="text-red-400">*</span>}
                        </Label>
                        <DynamicInput
                          field={field}
                          value={formData[field.id] || ""}
                          onChange={(val) => handleFieldChange(field.id, val)}
                          form={form}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </form>
          </div>

          <div className="p-8 border-t border-gray-100 bg-gray-50/50">
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => { setIsDrawerOpen(false); setEditingRecord(null); setFormData({}); }}
                className="flex-1 h-11 rounded-xl border-2 border-gray-100 text-gray-400 font-bold text-sm hover:bg-white hover:border-gray-200 transition-all"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={submitRecord.isPending || updateRecord.isPending}
                variant="brand"
                className="flex-[2] h-11 rounded-xl shadow-md flex items-center justify-center gap-2.5 font-bold"
              >
                {(submitRecord.isPending || updateRecord.isPending) ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <Save size={20} />
                )}
                {editingRecord ? "Update record" : "Submit record"}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Share Drawer */}
      <ShareFormDrawer
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        form={form}
      />
    </div>
  );
}

function DynamicInput({ field, value, onChange, form }: { field: FormField, value: any, onChange: (val: any) => void, form?: FormDefinition }) {
  const commonClasses = "border-2 border-gray-100 rounded-xl focus:border-primary/30 transition-all text-sm font-medium text-gray-700 bg-white shadow-sm";

  if (field.type === "Yes/No") {
    return (
      <div className="flex p-1 bg-gray-100 rounded-xl w-48">
        {[
          { label: "Yes", val: "true" },
          { label: "No", val: "false" }
        ].map((opt) => (
          <button
            key={opt.label}
            type="button"
            onClick={() => onChange(opt.val)}
            className={cn(
              "flex-1 py-2 text-xs font-bold rounded-lg transition-all",
              value === opt.val
                ? "bg-white text-primary shadow-sm"
                : "text-gray-400 hover:text-gray-600"
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>
    );
  }

  if (["select", "Projects", "Project activities", "System or project list", "Custom form", "Custom options", "Organizational unit", "Responsible(s)", "Indicators", "Milestones", "Sub-activities"].includes(field.type)) {
    return (
      <ApiSelect
        field={field}
        value={value}
        onChange={onChange}
        projectId={field.config?.projectId || form?.projectId}
        systemListId={field.config?.systemListId}
        commonClasses={commonClasses}
      />
    );
  }

  if (field.type === "Date") {
    return (
      <Input
        type="date"
        value={value}
        onChange={e => onChange(e.target.value)}
        className={cn("h-11", commonClasses)}
      />
    );
  }

  if (field.type === "Number" || field.type === "Unformatted number") {
    return (
      <Input
        type="number"
        value={value}
        onChange={e => onChange(e.target.value)}
        min={field.config?.min}
        max={field.config?.max}
        className={cn("h-11", commonClasses)}
        placeholder={field.placeholder || "0.00"}
      />
    );
  }

  if (field.type === "Long Text") {
    return (
      <Textarea
        value={value}
        onChange={e => onChange(e.target.value)}
        className={cn(commonClasses, "min-h-[120px] resize-y font-medium")}
        placeholder={field.placeholder || "Enter long text..."}
      />
    );
  }

  if (field.type === "File") {
    return (
      <div className="flex flex-col gap-2">
        <label className="flex flex-col items-center justify-center gap-2 px-4 py-8 border-2 border-dashed border-gray-200 rounded-2xl hover:border-primary/30 hover:bg-primary/5 transition-all cursor-pointer group">
          <Upload size={24} className="text-gray-300 group-hover:text-primary transition-colors" />
          <div className="text-center">
            <p className="text-[11px] font-bold text-gray-500 group-hover:text-primary">Click to upload file</p>
            <p className="text-[9px] text-gray-400">Max size: 10MB</p>
          </div>
          <input type="file" className="hidden" onChange={(e) => onChange(e.target.files?.[0]?.name)} />
        </label>
        {value && (
          <div className="flex items-center gap-2 p-2 bg-primary/5 rounded-lg border border-primary/10">
            <Check size={14} className="text-primary" />
            <span className="text-[10px] font-bold text-primary truncate max-w-[200px]">{value}</span>
            <button onClick={() => onChange("")} className="ml-auto text-gray-400 hover:text-red-500"><X size={12} /></button>
          </div>
        )}
      </div>
    );
  }

  if (field.type === "Multiple choice grid") {
    return (
      <div className="p-4 bg-gray-50 border-2 border-gray-100 rounded-xl border-dashed text-center">
        <Grid3X3 size={24} className="mx-auto text-gray-300 mb-2" />
        <p className="text-[10px] font-bold text-gray-400">Multiple choice grid placeholder</p>
      </div>
    );
  }

  if (field.type === "Location") {
    return (
      <div className="relative group">
        <Input
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
          className={cn("h-11 pl-11", commonClasses)}
          placeholder={field.placeholder || "Search location..."}
        />
        <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-hover:text-primary transition-colors pointer-events-none" />
      </div>
    );
  }

  if (field.type === "Latitude/longitude") {
    const [lat, lng] = (value || ",").split(",");
    return (
      <div className="grid grid-cols-2 gap-3">
        <div className="relative group">
          <Input
            type="text"
            placeholder="Latitude"
            value={lat}
            onChange={e => onChange(`${e.target.value},${lng}`)}
            className={cn("h-11 pl-10 text-xs", commonClasses)}
          />
          <Navigation size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-300 group-hover:text-primary transition-colors" />
        </div>
        <div className="relative group">
          <Input
            type="text"
            placeholder="Longitude"
            value={lng}
            onChange={e => onChange(`${lat},${e.target.value}`)}
            className={cn("h-11 pl-10 text-xs", commonClasses)}
          />
          <Navigation size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-300 group-hover:text-primary transition-colors" />
        </div>
      </div>
    );
  }

  if (field.type === "Signature") {
    return (
      <button
        type="button"
        className="w-full py-6 border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center gap-2 hover:border-primary/30 hover:bg-primary/5 transition-all group"
      >
        <PenTool size={20} className="text-gray-300 group-hover:text-primary transition-colors" />
        <span className="text-[10px] font-bold text-gray-400 group-hover:text-primary">Sign here</span>
      </button>
    );
  }

  if (field.type === "Link") {
    return (
      <div className="relative group">
        <Input
          type="url"
          value={value}
          onChange={e => onChange(e.target.value)}
          className={cn("h-11 pl-11", commonClasses)}
          placeholder={field.placeholder || "https://..."}
        />
        <LinkIcon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-hover:text-primary transition-colors pointer-events-none" />
      </div>
    );
  }

  return (
    <div className="relative group">
      <Input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        className={cn("h-11", commonClasses, field.type !== "Text" ? "pl-11" : "")}
        placeholder={field.placeholder || `Enter ${field.type.toLowerCase()}...`}
      />
      {field.type !== "Text" && (
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 group-hover:text-primary transition-colors pointer-events-none">
          {field.type === "Organizational unit" && <Network size={18} />}
        </div>
      )}
    </div>
  );
}

interface ApiSelectProps {
  field: FormField;
  value: any;
  onChange: (val: any) => void;
  projectId?: string;
  systemListId?: string;
  commonClasses: string;
}

function ApiSelect({ field, value, onChange, projectId, systemListId, commonClasses }: ApiSelectProps) {
  const { data: projects, isLoading: projectsLoading } = useProjects();
  const { data: users, isLoading: usersLoading } = useUsers();
  const { data: systemList, isLoading: listLoading } = useSystemList(systemListId);
  const { data: logframe, isLoading: logframeLoading } = useLogframeTree(projectId);

  const getOptions = () => {
    if (field.type === "Projects") {
      return projects?.map(p => ({ label: p.title, value: p.id })) || [];
    }
    if (field.type === "System or project list" || field.type === "Organizational unit") {
      return systemList?.items?.map(i => ({ label: i.name, value: i.id || i.name })) || [];
    }
    if (field.type === "Project activities" || ["Indicators", "Milestones", "Sub-activities"].includes(field.type)) {
      const flatten = (nodes: LogframeNode[]): any[] => nodes.reduce((acc: any[], n) => [...acc, n, ...flatten(n.children || [])], []);
      const nodes = logframe ? flatten(logframe) : [];
      return nodes.map(n => ({ label: `${n.code ? n.code + ' ' : ''}${n.title}`, value: n.id }));
    }
    if (field.type === "Responsible(s)") {
      return users?.map(u => ({ label: u.name, value: u.id })) || [];
    }
    if (field.options) {
      return field.options.map(o => ({ label: o, value: o }));
    }
    return [];
  };

  const options = getOptions();
  const isLoading = projectsLoading || usersLoading || listLoading || logframeLoading;

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn("h-11", commonClasses)}>
        <SelectValue placeholder={isLoading ? "Loading data..." : (field.placeholder || "Select an option...")}>
          {options.find(opt => opt.value === value)?.label}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map(opt => (
          <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
        ))}
        {options.length === 0 && !isLoading && (
          <SelectItem value="none" disabled>No options available</SelectItem>
        )}
      </SelectContent>
    </Select>
  );
}

function LoadingRecords() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-4 text-gray-400 bg-gray-50/50">
      <Loader2 className="animate-spin" size={48} />
      <p className="text-sm font-bold">Loading records...</p>
    </div>
  );
}

function ErrorRecords() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-4 text-red-500 bg-red-50/30">
      <AlertCircle size={48} />
      <h3 className="font-bold text-sm">Records not found</h3>
      <Link to="/forms" className="text-xs font-bold text-primary hover:underline">Return to forms</Link>
    </div>
  );
}
