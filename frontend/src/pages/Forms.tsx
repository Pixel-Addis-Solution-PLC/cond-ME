import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  Plus, 
  Search, 
  Layout, 
  FileText, 
  Edit2, 
  Trash2, 
  Clock, 
  Layers, 
  X, 
  Loader2, 
  AlertCircle 
} from "lucide-react";
import { cn } from "../lib/utils";
import { useForms, useCreateForm, useDeleteForm } from "../hooks/useForms";
import { useProjects } from "../hooks/useProjects";
import type { FormDefinition } from "../types";
import { Button, buttonVariants } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Label } from "../components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";

export default function Forms() {
  const navigate = useNavigate();
  const { data: forms, isLoading, isError, error } = useForms();
  const { data: projects } = useProjects();
  const createForm = useCreateForm();
  const deleteForm = useDeleteForm();

  const [search, setSearch] = useState("");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [newFormTitle, setNewFormTitle] = useState("");
  const [newFormDesc, setNewFormDesc] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createForm.mutate({
      title: newFormTitle,
      description: newFormDesc,
      projectId: selectedProjectId || undefined,
      sections: [],
      status: "DRAFT"
    }, {
      onSuccess: () => {
        setIsDrawerOpen(false);
        setNewFormTitle("");
        setNewFormDesc("");
        setSelectedProjectId("");
      }
    });
  };

  const filteredForms = forms?.filter(f => 
    f.title.toLowerCase().includes(search.toLowerCase()) ||
    f.description?.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) return <LoadingSpinner />;
  if (isError) return <ErrorMessage message={(error as any)?.message || "Failed to load forms"} />;

  return (
    <div className="space-y-6 animate-slide-up pb-10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Forms</h1>
          <p className="text-sm text-gray-500 mt-1">Design and manage custom data collection forms.</p>
        </div>
        <div className="flex items-center gap-3 flex-1 justify-end">
          <div className="relative max-w-sm w-full group">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors z-10" />
            <Input 
              type="text" 
              placeholder="Search forms..." 
              className="w-full pl-10 h-11 border-2 border-gray-100 rounded-xl focus:border-primary/30 transition-all"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button 
            onClick={() => setIsDrawerOpen(true)}
            variant="brand"
            className="flex items-center gap-2 h-11 px-6 rounded-xl shadow-md transition-all font-bold shrink-0"
          >
            <Plus size={18} />
            Create Form
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-3 border-b border-gray-50 flex items-center justify-end">
          <div className="flex items-center gap-2 text-[11px] font-bold text-gray-400">
            <FileText size={14} />
            {forms?.length || 0} Total Forms
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50/50 hover:bg-transparent border-b border-gray-100">
                <TableHead className="px-6 py-4 text-[10px] uppercase font-bold text-gray-400">Form name</TableHead>
                <TableHead className="px-6 py-4 text-[10px] uppercase font-bold text-gray-400">Status</TableHead>
                <TableHead className="px-6 py-4 text-[10px] uppercase font-bold text-gray-400 text-center">Records</TableHead>
                <TableHead className="px-6 py-4 text-[10px] uppercase font-bold text-gray-400">Last modified</TableHead>
                <TableHead className="px-6 py-4 text-right"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-50">
              {filteredForms?.map(form => (
                <TableRow 
                  key={form.id} 
                  className="hover:bg-gray-50/80 transition-all group cursor-pointer"
                  onClick={() => navigate(`/forms/${form.id}/records`)}
                >
                  <TableCell className="px-6 py-5">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm",
                        form.status === "PUBLISHED" ? "bg-primary" : "bg-gray-200"
                      )}>
                        <Layout size={20} />
                      </div>
                      <div>
                        <Link to={`/forms/${form.id}/records`} className="text-sm font-bold text-gray-800 hover:text-primary transition-colors block">
                          {form.title}
                        </Link>
                        {form.project && (
                          <div className="text-[10px] text-gray-400 font-medium flex items-center gap-1 mt-0.5">
                            <Layers size={10} />
                            {form.project.title}
                          </div>
                        )}
                        <div className="text-[11px] text-gray-400 line-clamp-1 max-w-xs mt-0.5">
                          {form.description || "No description provided."}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="px-6 py-5">
                    <StatusBadge status={form.status} />
                  </TableCell>
                  <TableCell className="px-6 py-5 text-center">
                    <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 text-[11px] font-bold text-gray-600 border border-gray-200">
                      {form.recordCount || 0}
                    </div>
                  </TableCell>
                  <TableCell className="px-6 py-5">
                    <div className="text-[11px] text-gray-400 font-bold flex items-center gap-1.5">
                      <Clock size={12} />
                      {new Date(form.updatedAt).toLocaleDateString()}
                    </div>
                  </TableCell>
                   <TableCell className="px-6 py-5 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Link 
                        to={`/forms/${form.id}/records`}
                        className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "h-9 w-9 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/5 transition-all p-0")}
                        title="View Records"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <FileText size={16} />
                      </Link>
                      <Link 
                        to={`/forms/${form.id}/design`}
                        className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "h-9 w-9 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/5 transition-all p-0")}
                        title="Design Form"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Edit2 size={16} />
                      </Link>
                      <Button 
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Are you sure you want to delete "${form.title}"?`)) {
                            deleteForm.mutate(form.id);
                          }
                        }}
                        className="h-9 w-9 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all p-0"
                        title="Delete Form"
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {filteredForms?.length === 0 && (
            <div className="p-32 text-center">
              <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-gray-100">
                <Layout className="text-gray-200" size={32} />
              </div>
               <h3 className="text-gray-400 font-bold text-xs">No forms found</h3>
              <p className="text-gray-300 text-[11px] mt-1 max-w-xs mx-auto font-medium">Create your first data collection form to start gathering project insights.</p>
            </div>
          )}
        </div>
      </div>

      {/* Create Form Drawer */}
      {isDrawerOpen && (
        <>
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 animate-fade-in" onClick={() => setIsDrawerOpen(false)} />
          <div className="fixed right-0 top-0 bottom-0 w-[450px] bg-white z-50 shadow-2xl flex flex-col animate-slide-in-right overflow-hidden">
            <div className="flex items-stretch border-b border-gray-100 bg-white h-20 shrink-0">
              <Button
                variant="brand"
                onClick={() => setIsDrawerOpen(false)}
                className="w-20 h-full rounded-none flex items-center justify-center text-white transition-colors shrink-0"
              >
                <X size={28} />
              </Button>
              <div className="flex flex-col justify-center px-8">
                <h2 className="text-xl font-bold text-primary tracking-tight leading-tight">Create new form</h2>
                <p className="text-[10px] text-gray-400 font-bold mt-0.5">Start with basic details</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-8 scrollbar-thin">
               <form onSubmit={handleCreate} className="space-y-8">
                <div className="space-y-2.5">
                  <Label className="text-[11px] font-bold text-gray-400">Form title *</Label>
                  <Input 
                    required
                    value={newFormTitle}
                    onChange={e => setNewFormTitle(e.target.value)}
                    className="h-12 border-2 border-gray-100 rounded-xl focus:border-primary/30 transition-all font-bold text-gray-700"
                    placeholder="e.g. Beneficiary Survey 2024"
                  />
                </div>

                <div className="space-y-2.5">
                  <Label className="text-[11px] font-bold text-gray-400">Description</Label>
                  <Textarea 
                    value={newFormDesc}
                    onChange={e => setNewFormDesc(e.target.value)}
                    rows={4}
                    className="border-2 border-gray-100 rounded-xl focus:border-primary/30 transition-all font-medium text-gray-600"
                    placeholder="Briefly describe what this form is for..."
                  />
                </div>

                <div className="space-y-2.5">
                  <Label className="text-[11px] font-bold text-gray-400">Link to project (Optional)</Label>
                  <Select value={selectedProjectId} onValueChange={(val) => setSelectedProjectId(val || "")}>
                    <SelectTrigger className="h-12 border-2 border-gray-100 rounded-xl focus:border-primary/30 transition-all font-bold text-gray-700 bg-white">
                      <SelectValue placeholder="No project link" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No project link</SelectItem>
                      {projects?.map(project => (
                        <SelectItem key={project.id} value={project.id}>{project.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </form>
            </div>

            <div className="p-8 border-t border-gray-100 bg-gray-50/50">
              <Button 
                onClick={handleCreate}
                disabled={!newFormTitle.trim() || createForm.isPending}
                variant="brand"
                className="w-full h-14 rounded-xl shadow-md flex items-center justify-center gap-2.5 font-bold transition-all"
              >
                {createForm.isPending ? <Loader2 size={20} className="animate-spin" /> : <Plus size={20} />}
                Create form design
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: FormDefinition["status"] }) {
  const styles = {
    PUBLISHED: "bg-success/10 text-success border-success/20",
    DRAFT: "bg-blue-50 text-blue-500 border-blue-100",
    ARCHIVED: "bg-gray-100 text-gray-400 border-gray-200",
  };

   return (
    <span className={cn(
      "px-3 py-1 rounded-full text-[10px] font-bold border",
      styles[status]
    )}>
      {status}
    </span>
  );
}

 function LoadingSpinner() {
  return (
    <div className="p-32 flex flex-col items-center justify-center gap-4 text-gray-400">
      <Loader2 className="animate-spin" size={48} />
      <p className="text-sm font-bold">Loading forms...</p>
    </div>
  );
}

 function ErrorMessage({ message }: { message: string }) {
  return (
    <div className="p-32 flex flex-col items-center justify-center gap-4 text-red-500 bg-red-50/50 rounded-2xl border-2 border-dashed border-red-100">
      <AlertCircle size={48} />
      <h3 className="font-bold text-sm">Error loading forms</h3>
      <p className="text-xs text-red-400 max-w-xs text-center leading-relaxed font-medium">{message}</p>
    </div>
  );
}
