import { useParams, Link } from "react-router-dom";
import { Loader2, AlertCircle, Plus, Search, X, BarChart3, List, ChevronDown } from "lucide-react";
import { useProject } from "../hooks/useProjects";
import { useLogframeTree } from "../hooks/useLogframe";
import { useState, useRef, useEffect, useMemo } from "react";
import { useDeleteLogframeNode, useToggleActivityFavorite } from "../hooks/useLogframe";
import AddNodeDrawer from "../components/logframe/AddNodeDrawer";
import LogframeCommentDrawer from "../components/logframe/LogframeCommentDrawer";
import DuplicateActivityDialog from "../components/logframe/DuplicateActivityDialog";
import ActivityTable from "../components/activities/ActivityTable";
import { LogframeNodeType } from "../types";
import { buttonVariants } from "../components/ui/button";
import { cn } from "../lib/utils";
import ProjectLayout from "../components/layout/ProjectLayout";
import { useToast } from "../hooks/use-toast";
import { getApiErrorMessage } from "../lib/utils";

// ── Gantt helpers ─────────────────────────────────────────────────────────────
const MONTHS = ["J","F","M","A","M","J","J","A","S","O","N","D"];

function getYearPeriods(startDate: string, endDate: string) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const periods: { label: string; year: number }[] = [];
  let year = start.getFullYear();
  let y = 1;
  while (year <= end.getFullYear()) {
    periods.push({ label: `Y${y} - ${year}`, year });
    year++; y++;
  }
  return periods;
}

function GanttChart({ activities, year }: { activities: any[]; year: number }) {
  const months = MONTHS.map((m, i) => ({ label: m, month: i }));

  const getBar = (activity: any) => {
    const timeline = activity.metadata?.plannedTimeline?.[0];
    if (!timeline?.startDate || !timeline?.endDate) return null;
    const s = new Date(timeline.startDate);
    const e = new Date(timeline.endDate);
    if (s.getFullYear() > year || e.getFullYear() < year) return null;
    const startMonth = s.getFullYear() === year ? s.getMonth() : 0;
    const endMonth = e.getFullYear() === year ? e.getMonth() : 11;
    return { startMonth, endMonth };
  };

  return (
    <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
      <div className="px-6 py-3 border-b border-gray-100 bg-gray-50/50">
        <h2 className="text-sm font-bold text-primary">Activity implementation</h2>
      </div>
      <div className="overflow-x-auto">
        <Table className="w-full text-xs">
          <TableHeader>
            <TableRow className="border-b border-gray-100 hover:bg-transparent bg-transparent">
              <TableHead className="text-left px-4 py-2 text-gray-500 font-semibold w-48 min-w-[180px]">Activity</TableHead>
              <TableHead className="text-center px-2 py-2 text-gray-400 font-semibold" colSpan={12}>Implementation</TableHead>
            </TableRow>
            <TableRow className="border-b border-gray-100 bg-gray-50/30 hover:bg-gray-50/30">
              <TableHead className="px-4 py-1.5 h-auto"></TableHead>
              {months.map(m => (
                <TableHead key={m.month} className="text-center text-[10px] text-gray-400 font-medium w-[calc((100%-180px)/12)] min-w-[28px] h-auto p-0">
                  {m.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-gray-50">
            {activities.length === 0 ? (
              <TableRow>
                <TableCell colSpan={13} className="px-4 py-10 text-center text-gray-400 italic text-sm">
                  No activities found for this period.
                </TableCell>
              </TableRow>
            ) : activities.map(activity => {
              const bar = getBar(activity);
              return (
                <TableRow key={activity.id} className="hover:bg-gray-50/40 transition-colors">
                  <TableCell className="px-4 py-2 text-gray-700 font-medium truncate max-w-[180px]">
                    {activity.code} {activity.title}
                  </TableCell>
                  {months.map(m => {
                    const inBar = bar && m.month >= bar.startMonth && m.month <= bar.endMonth;
                    const isStart = bar && m.month === bar.startMonth;
                    const isEnd = bar && m.month === bar.endMonth;
                    return (
                      <TableCell key={m.month} className="py-2 px-0.5">
                        {inBar ? (
                          <div className={cn(
                            "h-5 bg-primary/80",
                            isStart && "rounded-l-sm",
                            isEnd && "rounded-r-sm"
                          )} />
                        ) : (
                          <div className="h-5" />
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function Activities() {
  const { id } = useParams<{ id: string }>();
  const { data: project, isLoading: projectLoading, isError: projectError } = useProject(id);
  const { data: tree, isLoading: treeLoading, isError, error } = useLogframeTree(id);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const [selectedChatNode, setSelectedChatNode] = useState<any>(null);

  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [view, setView] = useState<"list" | "chart">("list");
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) setFilterOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const [duplicateActivity, setDuplicateActivity] = useState<any | null>(null);

  const deleteNode = useDeleteLogframeNode(id!);
  const toggleFavorite = useToggleActivityFavorite();
  const { toast } = useToast();

  // Build year periods from project dates
  const yearPeriods = useMemo(() => {
    if (!project) return [];
    return getYearPeriods(project.startDate, project.endDate);
  }, [project]);

  const periodOptions = ["All activities", ...yearPeriods.map(p => p.label)];

  // Selected year for gantt (default to current)
  const selectedYear = new Date().getFullYear();

  const getAllActivities = (nodes: any[], parent?: any): any[] => {
    let result: any[] = [];
    nodes.forEach(node => {
      if (node.type === "ACTIVITY") {
        result.push({
          ...node,
          metadata: {
            ...node.metadata,
            parentCode: parent?.code || node.metadata?.parentCode,
            parentTitle: parent?.title || node.metadata?.parentTitle,
          }
        });
      }
      if (node.children) result = [...result, ...getAllActivities(node.children, node)];
    });
    return result;
  };

  const allActivities = useMemo(() => {
    if (!tree) return [];
    return getAllActivities(tree);
  }, [tree]);

  if (projectLoading || treeLoading) {
    return (
      <ProjectLayout projectId={id!}>
        <div className="flex flex-col items-center gap-4 text-gray-400 py-32">
          <Loader2 className="animate-spin" size={48} />
          <p className="text-sm font-bold">Loading activities...</p>
        </div>
      </ProjectLayout>
    );
  }

  if (isError || projectError || !project) {
    return (
      <ProjectLayout projectId={id!}>
        <div className="flex flex-col items-center justify-center py-32 gap-3 text-red-500">
          <AlertCircle size={48} />
          <p className="text-sm font-bold">Failed to load activities</p>
        </div>
      </ProjectLayout>
    );
  }


  // Filter by search
  const filtered = allActivities.filter(a => {
    const matchSearch = !search ||
      a.title?.toLowerCase().includes(search.toLowerCase()) ||
      a.code?.toLowerCase().includes(search.toLowerCase());
    // For gantt: always show based on current year or project span
    if (view === "chart") {
       return matchSearch;
    }
    return matchSearch;
  });

  const handleEdit = (activity: any) => { setSelectedNode(activity); setIsAddOpen(true); };
  const handleClose = () => { setIsAddOpen(false); setSelectedNode(null); };
  const handleDelete = (nodeId: string, title: string) => {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
    deleteNode.mutate(nodeId, {
      onSuccess: () => {
        toast({ title: "Activity deleted", description: `"${title}" was removed.` });
      },
      onError: (err: unknown) => {
        toast({
          title: "Failed to delete activity",
          description: getApiErrorMessage(err),
          variant: "destructive",
        });
      },
    });
  };
  const handleCopy = (activity: any) => {
    setDuplicateActivity(activity);
  };
  const handleChat = (activity: any) => { setSelectedChatNode(activity); setIsChatOpen(true); };

  return (
    <ProjectLayout projectId={id!}>
      <div className="space-y-4 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-light text-gray-600 tracking-tight">Activities</h1>
          <button
            onClick={() => setIsAddOpen(true)}
            className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center hover:bg-primary/90 transition-colors shadow-sm"
          >
            <Plus size={16} strokeWidth={3} />
          </button>
        </div>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex bg-white border border-gray-200 rounded-lg overflow-hidden">
            <button
              onClick={() => setView("list")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-2 text-xs font-semibold transition-colors",
                view === "list" ? "text-primary" : "text-gray-500 hover:bg-gray-50"
              )}
            >
              <List size={13} /> List
            </button>
            <button
              onClick={() => setView("chart")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-2 text-xs font-semibold transition-colors",
                view === "chart" ? "text-primary" : "text-gray-500 hover:bg-gray-50"
              )}
            >
              <BarChart3 size={13} /> Chart
            </button>
          </div>

          {/* Search */}
          {searchOpen ? (
            <div className="flex items-center gap-2 bg-white border border-primary/30 rounded-lg px-3 h-9">
              <Search size={13} className="text-gray-400 shrink-0" />
              <input
                autoFocus
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search activities..."
                className="outline-none text-sm text-gray-700 w-44 placeholder:text-gray-400 bg-transparent"
              />
              <button onClick={() => { setSearch(""); setSearchOpen(false); }} className="text-gray-400 hover:text-gray-600">
                <X size={13} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setSearchOpen(true)}
              className="w-9 h-9 rounded-lg border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:border-primary/30 hover:text-primary transition-colors"
            >
              <Search size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {view === "list" ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <ActivityTable
            activities={filtered as any}
            projectId={id!}
            onEdit={handleEdit as any}
            onDelete={handleDelete as any}
            onCopy={handleCopy as any}
            onChat={handleChat as any}
            onToggleFavorite={(activity: any) => toggleFavorite.mutate(activity)}
          />
        </div>
      ) : (
        <GanttChart activities={filtered} year={selectedYear} />
      )}

      <AddNodeDrawer
        isOpen={isAddOpen}
        onClose={handleClose}
        projectId={id!}
        type={LogframeNodeType.ACTIVITY}
        node={selectedNode as any}
        allNodes={tree || []}
      />

      <LogframeCommentDrawer
        isOpen={isChatOpen}
        onClose={() => { setIsChatOpen(false); setSelectedChatNode(null); }}
        nodeId={selectedChatNode?.id || ""}
        nodeTitle={selectedChatNode?.title || ""}
      />

      {duplicateActivity ? (
        <DuplicateActivityDialog
          key={duplicateActivity.id}
          isOpen
          onClose={() => setDuplicateActivity(null)}
          projectId={id!}
          activity={{
            id: duplicateActivity.id,
            title: duplicateActivity.title,
            code: duplicateActivity.code,
            metadata: duplicateActivity.metadata,
          }}
        />
      ) : null}
      </div>
    </ProjectLayout>
  );
}
