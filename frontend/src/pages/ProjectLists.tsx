import { useParams, Link } from "react-router-dom";
import { useState } from "react";
import { X, Plus, Trash2, Loader2, AlertCircle } from "lucide-react";
import { useProject, useUpdateProject } from "../hooks/useProjects";
import { useToast } from "../hooks/use-toast";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { cn } from "../lib/utils";

interface ProjectList {
  id: string;
  title: string;
  isDisaggregation: boolean;
  hasIcon: boolean;
  hasColor: boolean;
  hasNumericValue: boolean;
  hasAbbreviation: boolean;
  items: string[];
}

export default function ProjectLists() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { data: project, isLoading, isError } = useProject(id);
  const updateProject = useUpdateProject();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingList, setEditingList] = useState<ProjectList | null>(null);

  // Form state
  const [title, setTitle] = useState("");
  const [isDisaggregation, setIsDisaggregation] = useState(false);
  const [hasIcon, setHasIcon] = useState(false);
  const [hasColor, setHasColor] = useState(true);
  const [hasNumericValue, setHasNumericValue] = useState(false);
  const [hasAbbreviation, setHasAbbreviation] = useState(false);
  const [items, setItems] = useState<string[]>([""]);

  if (isLoading) {
    return (
      <div className="flex flex-col h-full -m-6 bg-[#f8f9fa] items-center justify-center gap-3 py-32">
        <Loader2 className="text-primary animate-spin" size={32} />
        <p className="text-sm text-gray-500 font-medium">Loading…</p>
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="flex flex-col h-full -m-6 bg-[#f8f9fa] items-center justify-center gap-3 py-32 text-red-500 px-6 text-center">
        <AlertCircle size={32} />
        <h2 className="text-xl font-bold text-gray-800">Project not found</h2>
        <Link to="/projects" className="text-sm font-semibold text-primary hover:underline">
          Back to projects
        </Link>
      </div>
    );
  }

  const lists: ProjectList[] = project?.metadata?.projectLists || [];

  function openCreate() {
    setEditingList(null);
    setTitle(""); setIsDisaggregation(false); setHasIcon(false);
    setHasColor(true); setHasNumericValue(false); setHasAbbreviation(false);
    setItems([""]);
    setSheetOpen(true);
  }

  function openEdit(list: ProjectList) {
    setEditingList(list);
    setTitle(list.title); setIsDisaggregation(list.isDisaggregation);
    setHasIcon(list.hasIcon); setHasColor(list.hasColor);
    setHasNumericValue(list.hasNumericValue); setHasAbbreviation(list.hasAbbreviation);
    setItems(list.items.length ? [...list.items] : [""]);
    setSheetOpen(true);
  }

  async function handleSave() {
    if (!title.trim()) { toast({ title: "Title is required", variant: "destructive" }); return; }
    const newList: ProjectList = {
      id: editingList?.id || crypto.randomUUID(),
      title, isDisaggregation, hasIcon, hasColor, hasNumericValue, hasAbbreviation,
      items: items.filter(i => i.trim()),
    };
    const updated = editingList
      ? lists.map(l => l.id === editingList.id ? newList : l)
      : [...lists, newList];
    try {
      await updateProject.mutateAsync({
        id: id!,
        metadata: { ...(project?.metadata || {}), projectLists: updated },
      });
      toast({ title: editingList ? "List updated" : "List created" });
      setSheetOpen(false);
    } catch {
      toast({ title: "Failed to save", variant: "destructive" });
    }
  }

  async function handleDelete(listId: string) {
    if (!confirm("Delete this list?")) return;
    const updated = lists.filter(l => l.id !== listId);
    await updateProject.mutateAsync({
      id: id!,
      metadata: { ...(project?.metadata || {}), projectLists: updated },
    });
    toast({ title: "List deleted" });
  }

  const CheckToggle = ({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) => (
    <div className="flex items-center gap-2 cursor-pointer" onClick={() => onChange(!checked)}>
      <div className={cn("w-3.5 h-3.5 rounded border-2 flex items-center justify-center transition-all shrink-0",
        checked ? "bg-primary border-primary" : "border-gray-300")}>
        {checked && <svg width="7" height="5" viewBox="0 0 7 5" fill="none"><path d="M1 2.5L2.5 4L6 1" stroke="white" strokeWidth="1.5" strokeLinecap="round"/></svg>}
      </div>
      <span className="text-xs text-gray-600">{label}</span>
    </div>
  );

  return (
    <div className="flex flex-col h-full -m-6 bg-[#f8f9fa] animate-fade-in">
      <div className="bg-primary h-1.5 shrink-0" />
      <div className="bg-white border-b border-gray-100 px-8 py-3 shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Link to={`/projects/${id}`} className="hover:text-primary transition-colors">{project?.title}</Link>
            <span className="text-gray-300">/</span>
            <span className="font-semibold">Project lists</span>
          </div>
          <button onClick={openCreate}
            className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center hover:bg-primary/90 transition-colors">
            <Plus size={13} strokeWidth={3} />
          </button>
        </div>
      </div>

      <div className="flex-1 p-6">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50/50 border-b border-gray-100">
                <th className="px-6 py-3 text-left text-[10px] uppercase font-bold text-gray-400">Name</th>
                <th className="px-6 py-3 w-20" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {lists.length === 0 ? (
                <tr><td colSpan={2} className="px-6 py-12 text-center text-gray-400 italic text-sm">No lists yet</td></tr>
              ) : lists.map(list => (
                <tr key={list.id} className="hover:bg-gray-50/40 transition-colors group cursor-pointer" onClick={() => openEdit(list)}>
                  <td className="px-6 py-3 font-medium text-gray-700">{list.title}</td>
                  <td className="px-6 py-3 text-right">
                    <button onClick={e => { e.stopPropagation(); handleDelete(list.id); }}
                      className="p-1.5 text-gray-400 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100">
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit sheet */}
      {sheetOpen && (
        <>
          <div className="fixed inset-0 bg-black/40 z-40" onClick={() => setSheetOpen(false)} />
          <div className="fixed right-0 top-0 bottom-0 w-[380px] bg-white z-50 shadow-2xl flex flex-col animate-slide-in-right">
            <div className="flex items-stretch border-b border-gray-100 shrink-0">
              <button onClick={() => setSheetOpen(false)}
                className="w-14 bg-primary flex items-center justify-center text-white hover:bg-primary/90 transition-colors">
                <X size={18} strokeWidth={2.5} />
              </button>
              <div className="flex flex-col justify-center px-5 py-4">
                <h2 className="text-base font-bold text-primary">{editingList ? "Edit list" : "Create a list"}</h2>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-gray-600">Title <span className="text-red-500">*</span></Label>
                <Input value={title} onChange={e => setTitle(e.target.value)}
                  className="h-9 border border-gray-200 rounded text-sm focus:border-primary focus-visible:ring-0" />
                <div className="text-right text-[10px] text-gray-400">{title.length} / 255 characters</div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-gray-600">List settings</p>
                <CheckToggle checked={isDisaggregation} onChange={setIsDisaggregation} label="Usable as a disaggregation in indicators" />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-gray-600">Items settings</p>
                <div className="grid grid-cols-2 gap-2">
                  <CheckToggle checked={hasIcon} onChange={setHasIcon} label="Assign an icon" />
                  <CheckToggle checked={hasColor} onChange={setHasColor} label="Assign a color" />
                  <CheckToggle checked={hasNumericValue} onChange={setHasNumericValue} label="Assign a numeric value" />
                  <CheckToggle checked={hasAbbreviation} onChange={setHasAbbreviation} label="Assign an abbreviation" />
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-gray-600">Items</p>
                <p className="text-[10px] font-semibold text-gray-500">Name <span className="text-red-500">*</span></p>
                {items.map((item, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input value={item} onChange={e => { const n = [...items]; n[i] = e.target.value; setItems(n); }}
                      placeholder="Item name"
                      className="flex-1 border-b border-dashed border-primary/40 focus:border-primary outline-none text-sm text-primary py-1 bg-transparent" />
                    <button onClick={() => setItems(items.filter((_, idx) => idx !== i))}
                      className="text-gray-300 hover:text-red-400 transition-colors p-1"><Trash2 size={13} /></button>
                  </div>
                ))}
                <button onClick={() => setItems([...items, ""])}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-primary text-primary text-[10px] font-bold hover:bg-primary/5 transition-colors mt-1">
                  ADD ITEM <Plus size={11} />
                </button>
              </div>
            </div>

            <div className="px-5 py-4 border-t border-gray-100 flex justify-center shrink-0">
              <button onClick={handleSave} disabled={updateProject.isPending}
                className="px-10 py-2 rounded-full border-2 border-primary text-primary text-sm font-bold hover:bg-primary hover:text-white transition-all disabled:opacity-50 flex items-center gap-2">
                {updateProject.isPending && <Loader2 size={13} className="animate-spin" />}
                SAVE
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
