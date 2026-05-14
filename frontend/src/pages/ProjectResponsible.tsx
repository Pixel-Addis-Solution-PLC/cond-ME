import { useParams, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { X, Plus, Trash2, Loader2, AlertCircle } from "lucide-react";
import { useProject, useUpdateProject } from "../hooks/useProjects";
import { useToast } from "../hooks/use-toast";

export default function ProjectResponsible() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { data: project, isLoading, isError } = useProject(id);
  const updateProject = useUpdateProject();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [items, setItems] = useState<string[]>([""]);

  useEffect(() => {
    if (project?.metadata?.responsibles?.length) {
      setItems(project.metadata.responsibles);
    }
  }, [project]);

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

  async function handleSave() {
    const filtered = items.filter(i => i.trim());
    try {
      await updateProject.mutateAsync({
        id: id!,
        metadata: { ...(project?.metadata || {}), responsibles: filtered },
      });
      toast({ title: "Responsible saved" });
      setSheetOpen(false);
    } catch {
      toast({ title: "Failed to save", variant: "destructive" });
    }
  }

  const responsibles: string[] = project?.metadata?.responsibles || [];

  return (
    <div className="flex flex-col h-full -m-6 bg-[#f8f9fa] animate-fade-in">
      <div className="bg-primary h-1.5 shrink-0" />
      <div className="bg-white border-b border-gray-100 px-8 py-3 shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Link to={`/projects/${id}`} className="hover:text-primary transition-colors">{project?.title}</Link>
          <span className="text-gray-300">/</span>
          <span className="font-semibold">Responsible</span>
        </div>
        <button
          onClick={() => { setItems(responsibles.length ? [...responsibles] : [""]); setSheetOpen(true); }}
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-primary text-primary text-xs font-bold hover:bg-primary/5 transition-colors"
        >
          EDIT
        </button>
      </div>

      <div className="flex-1 p-6">
        {responsibles.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center text-gray-400 text-sm italic">
            No responsible persons defined yet.
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-100">
                  <th className="px-6 py-3 text-left text-[10px] uppercase font-bold text-gray-400">Name</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {responsibles.map((r, i) => (
                  <tr key={i} className="hover:bg-gray-50/40">
                    <td className="px-6 py-3 text-gray-700 font-medium">{r}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit sheet */}
      {sheetOpen && (
        <>
          <div className="fixed inset-0 bg-black/40 z-40" onClick={() => setSheetOpen(false)} />
          <div className="fixed right-0 top-0 bottom-0 w-[480px] bg-white z-50 shadow-2xl flex flex-col animate-slide-in-right">
            <div className="flex items-stretch border-b border-gray-100 shrink-0">
              <button onClick={() => setSheetOpen(false)}
                className="w-14 bg-primary flex items-center justify-center text-white hover:bg-primary/90 transition-colors">
                <X size={18} strokeWidth={2.5} />
              </button>
              <div className="flex flex-col justify-center px-6 py-4">
                <h2 className="text-lg font-bold text-primary">Edit Responsible</h2>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
              <p className="text-sm font-semibold text-gray-700">Items</p>
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-600">Name <span className="text-red-500">*</span></p>
                {items.map((item, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      value={item}
                      onChange={e => { const n = [...items]; n[i] = e.target.value; setItems(n); }}
                      className="flex-1 border-b border-dashed border-primary/40 focus:border-primary outline-none text-sm text-primary py-1.5 bg-transparent"
                    />
                    <button onClick={() => setItems(items.filter((_, idx) => idx !== i))}
                      className="text-gray-400 hover:text-red-500 transition-colors p-1">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
              <button onClick={() => setItems([...items, ""])}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-primary text-primary text-xs font-bold hover:bg-primary/5 transition-colors">
                ADD ITEM <Plus size={12} />
              </button>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 flex justify-center shrink-0">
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
