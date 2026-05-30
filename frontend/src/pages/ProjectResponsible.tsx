import { useParams } from "react-router-dom";
import { useState, useEffect, useMemo } from "react";
import { X, Plus, Trash2, Loader2, AlertCircle, Users2 } from "lucide-react";
import { useProject, useUpdateProject } from "../hooks/useProjects";
import { useLogframeTree } from "../hooks/useLogframe";
import { useUsers } from "../hooks/useUsers";
import { useToast } from "../hooks/use-toast";
import ProjectLayout from "../components/layout/ProjectLayout";
import { Button } from "../components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";

function flattenActivities(nodes: any[]): any[] {
  return nodes.flatMap((n) =>
    n.type === "ACTIVITY"
      ? [n, ...flattenActivities(n.children || [])]
      : flattenActivities(n.children || []),
  );
}

function activityResponsibleNames(activity: any): string[] {
  const names: string[] = [];
  if (Array.isArray(activity.metadata?.responsibles)) {
    names.push(...activity.metadata.responsibles.filter((r: string) => r?.trim()));
  }
  if (activity.metadata?.responsible?.trim()) {
    names.push(activity.metadata.responsible.trim());
  }
  return names;
}

export default function ProjectResponsible() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { data: project, isLoading, isError } = useProject(id);
  const { data: tree } = useLogframeTree(id);
  const { data: users } = useUsers();
  const updateProject = useUpdateProject();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [items, setItems] = useState<string[]>([""]);

  useEffect(() => {
    if (project?.metadata?.responsibles?.length) {
      setItems(project.metadata.responsibles);
    }
  }, [project]);

  const activityResponsibles = useMemo(() => {
    if (!tree) return [] as { activityTitle: string; activityCode: string; names: string[] }[];
    return flattenActivities(tree)
      .map((activity) => ({
        activityTitle: activity.title,
        activityCode: activity.code || "",
        names: activityResponsibleNames(activity),
      }))
      .filter((row) => row.names.length > 0);
  }, [tree]);

  const uniqueActivityResponsibles = useMemo(() => {
    const set = new Set<string>();
    activityResponsibles.forEach((row) => row.names.forEach((n) => set.add(n)));
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [activityResponsibles]);

  const projectResponsibles: string[] = project?.metadata?.responsibles || [];

  async function handleSave() {
    const filtered = items.filter((i) => i.trim());
    try {
      await updateProject.mutateAsync({
        id: id!,
        metadata: { ...(project?.metadata || {}), responsibles: filtered },
      });
      toast({ title: "Project responsibles saved" });
      setSheetOpen(false);
    } catch {
      toast({ title: "Failed to save", variant: "destructive" });
    }
  }

  if (isLoading) {
    return (
      <ProjectLayout projectId={id!}>
        <div className="flex flex-col items-center justify-center py-32 gap-3">
          <Loader2 className="text-primary animate-spin" size={32} />
          <p className="text-sm text-gray-500 font-medium">Loading…</p>
        </div>
      </ProjectLayout>
    );
  }

  if (isError || !project) {
    return (
      <ProjectLayout projectId={id!}>
        <div className="flex flex-col items-center justify-center py-32 gap-3 text-red-500">
          <AlertCircle size={32} />
          <h2 className="text-xl font-bold text-gray-800">Project not found</h2>
        </div>
      </ProjectLayout>
    );
  }

  return (
    <ProjectLayout projectId={id!}>
      <div className="space-y-8 max-w-4xl">
        <div>
          <h2 className="text-[26px] font-light text-primary/80 tracking-tight flex items-center gap-2">
            <Users2 size={24} />
            Project responsibles
          </h2>
          <p className="text-[13px] text-gray-500 mt-2 max-w-2xl">
            Project deadline emails are sent to everyone listed below: all responsibles from activities,
            plus any extra project-level contacts you add here.
          </p>
        </div>

        {/* From activities — read-only */}
        <section className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
            <h3 className="text-[13px] font-bold text-gray-800">From activities</h3>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Set on each activity when creating or editing it. Included automatically in project deadline emails.
            </p>
          </div>
          {uniqueActivityResponsibles.length === 0 ? (
            <div className="px-6 py-10 text-center text-gray-400 text-sm italic">
              No activity responsibles yet. Edit an activity and assign a responsible person.
            </div>
          ) : (
            <>
              <div className="px-6 py-4 flex flex-wrap gap-2 border-b border-gray-50">
                {uniqueActivityResponsibles.map((name) => (
                  <span
                    key={name}
                    className="inline-flex px-3 py-1 rounded-full bg-primary/10 text-primary text-[12px] font-bold"
                  >
                    {name}
                  </span>
                ))}
              </div>
              {activityResponsibles.length > 0 && (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100">
                      <th className="px-6 py-3 text-left text-[10px] uppercase font-bold text-gray-400">Activity</th>
                      <th className="px-6 py-3 text-left text-[10px] uppercase font-bold text-gray-400">Responsible</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {activityResponsibles.map((row, i) => (
                      <tr key={i} className="hover:bg-gray-50/40">
                        <td className="px-6 py-3">
                          <span className="text-[10px] font-bold text-gray-400 uppercase mr-2">{row.activityCode}</span>
                          <span className="text-gray-800 font-medium">{row.activityTitle}</span>
                        </td>
                        <td className="px-6 py-3 text-gray-700">{row.names.join(", ")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </section>

        {/* Project-level — editable */}
        <section className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
            <div>
              <h3 className="text-[13px] font-bold text-gray-800">Additional project contacts</h3>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Optional extra people who also receive project deadline reminders.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full border-primary text-primary font-bold text-xs"
              onClick={() => {
                setItems(projectResponsibles.length ? [...projectResponsibles] : [""]);
                setSheetOpen(true);
              }}
            >
              EDIT
            </Button>
          </div>
          {projectResponsibles.length === 0 ? (
            <div className="px-6 py-10 text-center text-gray-400 text-sm italic">
              No additional project contacts. Activity responsibles above are still notified.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="px-6 py-3 text-left text-[10px] uppercase font-bold text-gray-400">Name / email</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {projectResponsibles.map((r, i) => (
                  <tr key={i} className="hover:bg-gray-50/40">
                    <td className="px-6 py-3 text-gray-700 font-medium">{r}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      {sheetOpen && (
        <>
          <div className="fixed inset-0 bg-black/40 z-40" onClick={() => setSheetOpen(false)} />
          <div className="fixed right-0 top-0 bottom-0 w-[480px] bg-white z-50 shadow-2xl flex flex-col">
            <div className="flex items-stretch border-b border-gray-100 shrink-0">
              <button
                onClick={() => setSheetOpen(false)}
                className="w-14 bg-primary flex items-center justify-center text-white hover:bg-primary/90"
              >
                <X size={18} strokeWidth={2.5} />
              </button>
              <div className="flex flex-col justify-center px-6 py-4">
                <h2 className="text-lg font-bold text-primary">Edit project contacts</h2>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
              <p className="text-sm text-gray-600">
                Pick a user or type a name/email. These are added to activity responsibles for project deadline emails.
              </p>
              {items.map((item, i) => (
                <div key={i} className="space-y-2">
                  <Select
                    value=""
                    onValueChange={(v) => {
                      const next = [...items];
                      next[i] = v;
                      setItems(next);
                    }}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Pick from users…" />
                    </SelectTrigger>
                    <SelectContent>
                      {(users || []).map((u) => (
                        <SelectItem key={u.id} value={u.name}>
                          {u.name} ({u.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="flex items-center gap-2">
                    <input
                      value={item}
                      onChange={(e) => {
                        const next = [...items];
                        next[i] = e.target.value;
                        setItems(next);
                      }}
                      placeholder="Name or email"
                      className="flex-1 border-b border-dashed border-primary/40 focus:border-primary outline-none text-sm text-primary py-1.5 bg-transparent"
                    />
                    <button
                      onClick={() => setItems(items.filter((_, idx) => idx !== i))}
                      className="text-gray-400 hover:text-red-500 p-1"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
              <button
                onClick={() => setItems([...items, ""])}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-primary text-primary text-xs font-bold hover:bg-primary/5"
              >
                ADD CONTACT <Plus size={12} />
              </button>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 flex justify-center shrink-0">
              <button
                onClick={handleSave}
                disabled={updateProject.isPending}
                className="px-10 py-2 rounded-full border-2 border-primary text-primary text-sm font-bold hover:bg-primary hover:text-white transition-all disabled:opacity-50 flex items-center gap-2"
              >
                {updateProject.isPending && <Loader2 size={13} className="animate-spin" />}
                SAVE
              </button>
            </div>
          </div>
        </>
      )}
    </ProjectLayout>
  );
}
