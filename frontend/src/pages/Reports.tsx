import { useState, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, ComposedChart, Line
} from "recharts";
import {
  Users, Globe, Calendar, AlertCircle, Building2,
  ChevronRight, Filter, Download, Loader2,
  TrendingUp, Activity, Search, X,
  Table as TableIcon, Printer, ChevronDown
} from "lucide-react";
import { useAggregateReports } from "../hooks/useAggregateReports";
import { useProjects } from "../hooks/useProjects";
import { useLogframeTree } from "../hooks/useLogframe";
import { cn } from "../lib/utils";
import { Button } from "../components/ui/button";
import { useToast } from "../hooks/use-toast";
import { openPrintReport } from "../lib/printReport";
import { exportProjectReportExcel } from "../lib/projectReportExport";
import * as XLSX from "xlsx";

const COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

function exportCSV(stats: any, label: string) {
  const rows: string[][] = [
    ["Category", "Sub-category", "Count"],
    ...Object.entries(stats.gender as Record<string, number>).map(([k, v]) => ["Gender", k, String(v)]),
    ...Object.entries(stats.age as Record<string, number>).map(([k, v]) => ["Age", k, String(v)]),
    ...Object.entries(stats.disability as Record<string, number>).map(([k, v]) => ["Disability", k, String(v)]),
    ...Object.entries(stats.organization as Record<string, number>).map(([k, v]) => ["Organization", k, String(v)]),
    ["Summary", "Total Reach", String(stats.total)],
  ];
  const csv = rows.map(r => r.map(c => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `report_${label.replace(/\s+/g, "_")}_${new Date().toISOString().split("T")[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function exportExcel(stats: any, label: string) {
  const safe = (s: string) => String(s).replace(/"/g, '""');
  const rows: (string | number)[][] = [
    ["Category", "Sub-category", "Count"],
    ...Object.entries(stats.gender as Record<string, number>).map(([k, v]) => ["Gender", k, v]),
    ...Object.entries(stats.age as Record<string, number>).map(([k, v]) => ["Age", k, v]),
    ...Object.entries(stats.disability as Record<string, number>).map(([k, v]) => ["Disability", k, v]),
    ...Object.entries(stats.organization as Record<string, number>).map(([k, v]) => ["Organization", k, v]),
    [],
    ["Summary", "Total reach", stats.total],
    ["", "Scope", safe(label)],
    ["", "Generated", new Date().toISOString().split("T")[0]],
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Report");
  const fname = `report_${label.replace(/\s+/g, "_")}_${new Date().toISOString().split("T")[0]}.xlsx`;
  XLSX.writeFile(wb, fname);
}

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, color }: { label: string; value: string | number; icon: any; color: string }) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-5 hover:scale-[1.02] transition-transform cursor-default">
      <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-lg", color)}>
        <Icon size={22} />
      </div>
      <div>
        <div className="text-[11px] font-black text-gray-400 uppercase tracking-widest">{label}</div>
        <div className="text-[24px] font-black text-gray-800 tracking-tight">{value}</div>
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function Reports() {
  const navigate = useNavigate();
  const [selectedProjectId, setSelectedProjectId] = useState<string | undefined>(undefined);
  const [selectedNodeId, setSelectedNodeId] = useState<string | undefined>(undefined);
  const [projectSearch, setProjectSearch] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const [exportingProjectReport, setExportingProjectReport] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const { data: projects } = useProjects();
  const { data: tree, refetch: refetchTree } = useLogframeTree(selectedProjectId);
  const { data: stats, isLoading } = useAggregateReports(selectedProjectId, selectedNodeId);

  const flattenActivities = (nodes: any[]): any[] =>
    nodes.flatMap(n => n.type === "ACTIVITY" ? [n, ...flattenActivities(n.children || [])] : flattenActivities(n.children || []));

  // Flatten activities from tree
  const activities = useMemo(() => {
    if (!tree) return [];
    return flattenActivities(tree);
  }, [tree]);

  const filteredProjects = useMemo(() =>
    (projects || []).filter(p =>
      p.title.toLowerCase().includes(projectSearch.toLowerCase()) ||
      p.code.toLowerCase().includes(projectSearch.toLowerCase())
    ), [projects, projectSearch]);

  const selectedProject = selectedProjectId
    ? projects?.find((p) => p.id === selectedProjectId)
    : undefined;

  const scopeLabel = selectedNodeId
    ? activities.find(a => a.id === selectedNodeId)?.title || "Activity"
    : selectedProjectId
    ? selectedProject?.title || "Project"
    : "Global Dashboard";

  const handleExportProjectReport = async () => {
    if (!selectedProjectId || !selectedProject) return;
    setExportingProjectReport(true);
    setExportOpen(false);
    try {
      const { data: freshTree } = await refetchTree();
      const exportActivities = flattenActivities(freshTree ?? tree ?? []);
<<<<<<< Updated upstream
      if (exportActivities.length === 0) {
        throw new Error("No activities found for this project.");
      }
      exportProjectReportExcel(selectedProject.title, exportActivities);
      toast({
        title: "Report exported",
        description: `Downloaded Excel with ${exportActivities.length} activit${exportActivities.length === 1 ? "y" : "ies"}.`,
=======
      await exportProjectReportExcel(selectedProjectId, selectedProject.title, exportActivities);
      toast({
        title: "Report exported",
        description: `Downloaded Excel with ${activities.length} activit${activities.length === 1 ? "y" : "ies"}.`,
>>>>>>> Stashed changes
      });
    } catch (e) {
      console.error(e);
      toast({
        variant: "destructive",
        title: "Export failed",
        description: "Could not build the project report file.",
      });
    } finally {
      setExportingProjectReport(false);
    }
  };

  const genderData = stats ? Object.entries(stats.gender as Record<string, number>).map(([name, value]) => ({ name, value })) : [];
  const ageData = stats ? Object.entries(stats.age as Record<string, number>).map(([name, value]) => ({ name, value })) : [];
  const disabilityData = stats ? Object.entries(stats.disability as Record<string, number>)
    .map(([name, value]) => ({ name, value }))
    .filter(d => d.name !== "None" && (d.value as number) > 0) : [];
  const orgData = stats ? Object.entries(stats.organization as Record<string, number>)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => (b.value as number) - (a.value as number))
    .slice(0, 8) : [];

  const activityTypeData = stats ? Object.entries(stats.activityType as Record<string, number>).map(([name, value]) => ({ name, value })) : [];

  const disabilityTotal = stats ? stats.total - (stats.disability.None || 0) : 0;
  const disabilityPct = stats?.total ? Math.round((disabilityTotal / stats.total) * 100) : 0;

  return (
    <div className="flex h-full -m-6 bg-[#f8f9fa] overflow-hidden print:block print:h-auto">
      {/* ── Sidebar ── */}
      <aside className="w-[280px] bg-white border-r border-gray-100 flex flex-col shrink-0 shadow-[2px_0_10px_rgba(0,0,0,0.02)] print:hidden">
        <div className="p-6 border-b border-gray-50 bg-primary/5">
          <h2 className="text-[22px] font-light text-primary/70 tracking-tight">Reporting</h2>
          <p className="text-[11px] text-gray-400 font-bold mt-0.5 uppercase tracking-widest">Select Scope</p>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {/* Global */}
          <button
            onClick={() => { setSelectedProjectId(undefined); setSelectedNodeId(undefined); }}
            className={cn(
              "w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all",
              !selectedProjectId ? "bg-primary text-white shadow-lg shadow-primary/20" : "text-gray-500 hover:bg-gray-50"
            )}
          >
            <div className="flex items-center gap-3">
              <Globe size={16} className={!selectedProjectId ? "text-white" : "text-primary"} />
              <span className="text-[13px] font-bold">Global Dashboard</span>
            </div>
            <ChevronRight size={13} className={!selectedProjectId ? "text-white/70" : "text-gray-300"} />
          </button>

          {/* Search */}
          <div className="pt-4 pb-1 px-1">
            <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-3 mb-2">Projects</div>
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={projectSearch}
                onChange={e => setProjectSearch(e.target.value)}
                placeholder="Search projects..."
                className="w-full pl-8 pr-8 py-2 text-[12px] bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-primary/40 transition-colors"
              />
              {projectSearch && (
                <button onClick={() => setProjectSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {/* Project list */}
          {filteredProjects.map(project => (
            <div key={project.id}>
              <button
                onClick={() => { setSelectedProjectId(project.id); setSelectedNodeId(undefined); }}
                className={cn(
                  "w-full flex items-center justify-between px-4 py-2.5 rounded-xl transition-all",
                  selectedProjectId === project.id && !selectedNodeId
                    ? "bg-primary text-white shadow-lg shadow-primary/20"
                    : "text-gray-500 hover:bg-gray-50"
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Activity size={15} className={selectedProjectId === project.id && !selectedNodeId ? "text-white shrink-0" : "text-primary/60 shrink-0"} />
                  <span className="text-[12px] font-bold truncate">{project.title}</span>
                </div>
                <ChevronRight size={12} className={selectedProjectId === project.id && !selectedNodeId ? "text-white/70 shrink-0" : "text-gray-300 shrink-0"} />
              </button>

              {/* Activities under selected project */}
              {selectedProjectId === project.id && activities.length > 0 && (
                <div className="ml-4 mt-1 space-y-0.5 border-l-2 border-primary/10 pl-3">
                  {activities.map(act => (
                    <button
                      key={act.id}
                      onClick={() => setSelectedNodeId(act.id)}
                      className={cn(
                        "w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-all text-left",
                        selectedNodeId === act.id
                          ? "bg-primary/10 text-primary font-bold"
                          : "text-gray-400 hover:bg-gray-50 hover:text-gray-600"
                      )}
                    >
                      <span className="text-[10px] font-black uppercase tracking-wider shrink-0 opacity-60">{act.code}</span>
                      <span className="text-[11px] font-medium truncate">{act.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {filteredProjects.length === 0 && projectSearch && (
            <div className="px-4 py-6 text-center text-[12px] text-gray-400 italic">No projects match "{projectSearch}"</div>
          )}
        </div>
      </aside>

      {/* ── Main Content ── */}
      <main className="flex-1 overflow-y-auto p-10 space-y-8 scrollbar-thin print:p-4">
        {/* Top bar */}
        <div className="flex items-start justify-between print:mb-6">
          <div>
            <h1 className="text-[30px] font-light text-gray-800 tracking-tight">{scopeLabel}</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[11px] text-gray-400 font-bold uppercase tracking-widest">Live Data Aggregation</span>
              {stats?.scope && (
                <span className="ml-2 px-2 py-0.5 bg-primary/10 text-primary text-[10px] font-bold rounded-full uppercase tracking-wider">
                  {stats.scope}
                </span>
              )}
            </div>
          </div>

          {/* Export dropdown */}
          <div className="relative print:hidden" ref={exportRef}>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Button
                  variant="outline"
                  onClick={() => setExportOpen(v => !v)}
                  disabled={exportingProjectReport}
                  className="rounded-full border-gray-200 text-gray-600 font-bold hover:bg-white shadow-sm gap-2"
                >
                  {exportingProjectReport ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Download size={15} />
                  )}
                  Export <ChevronDown size={13} className={cn("transition-transform", exportOpen && "rotate-180")} />
                </Button>
                {exportOpen && (
                  <div className="absolute right-0 top-full mt-2 w-64 bg-[#2d2d2d] rounded-xl shadow-2xl z-50 py-1.5 overflow-hidden">
                    {[
                      ...(selectedProjectId && activities.length > 0
                        ? [{
                            icon: TableIcon,
                            label: "Project report (Excel template)",
                            action: () => { void handleExportProjectReport(); },
                          }]
                        : []),
                      ...(stats
                        ? [
                            { icon: TableIcon, label: "Summary CSV", action: () => { exportCSV(stats, scopeLabel); setExportOpen(false); } },
                            { icon: TableIcon, label: "Summary Excel", action: () => { exportExcel(stats, scopeLabel); setExportOpen(false); } },
                            { icon: Printer, label: "Print / Save PDF", action: () => { setExportOpen(false); openPrintReport(stats, scopeLabel); } },
                          ]
                        : []),
                    ].map(item => (
                      <button
                        key={item.label}
                        onClick={item.action}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-[13px] text-gray-200 hover:bg-white/10 transition-colors text-left"
                      >
                        <item.icon size={14} className="text-gray-400 shrink-0" />
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-32 gap-3">
            <Loader2 className="text-primary animate-spin" size={32} />
            <p className="text-[14px] text-gray-500 font-medium">Aggregating field data...</p>
          </div>
        ) : !stats || stats.total === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 gap-4 text-gray-400">
            <Users size={48} className="opacity-20" />
            <p className="text-[16px] font-medium">No attendance data recorded yet for this scope.</p>
            <p className="text-[13px]">Add participants in the activity attendance tab to see reports here.</p>
          </div>
        ) : (
          <div className="space-y-8 animate-in fade-in duration-500 print:space-y-6">
            {/* Summary cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              <StatCard label="Total Reach" value={stats.total} icon={Users} color="bg-blue-500" />
              <StatCard label="Partners" value={Object.keys(stats.organization).length} icon={Building2} color="bg-green-500" />
              <StatCard label="With Disability" value={`${disabilityPct}%`} icon={AlertCircle} color="bg-purple-500" />
              <StatCard label="Data Freshness" value="Real-time" icon={TrendingUp} color="bg-orange-500" />
            </div>

            {/* Charts grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:grid-cols-2">

              {/* Activity Type Distribution */}
              <div className="bg-white p-7 rounded-3xl border border-gray-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-[16px] font-bold text-gray-700">Activity Type Distribution</h3>
                    <p className="text-[11px] text-gray-400 font-medium mt-0.5">Reach by activity category</p>
                  </div>
                  <Activity size={16} className="text-gray-300" />
                </div>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activityTypeData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                      <XAxis type="number" axisLine={false} tickLine={false} hide />
                      <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={100} tick={{ fontSize: 11, fontWeight: 700, fill: '#475569' }} />
                      <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }} />
                      <Bar dataKey="value" fill="#00bcd4" radius={[0, 8, 8, 0]} barSize={32} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Gender */}
              <div className="bg-white p-7 rounded-3xl border border-gray-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-[16px] font-bold text-gray-700">Gender Distribution</h3>
                    <p className="text-[11px] text-gray-400 font-medium mt-0.5">Total: {stats.total} participants</p>
                  </div>
                  <Users size={16} className="text-gray-300" />
                </div>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={genderData} cx="50%" cy="50%" innerRadius={55} outerRadius={95} paddingAngle={4} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                        {genderData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }} />
                      <Legend verticalAlign="bottom" height={32} iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {/* Raw numbers */}
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-50">
                  {genderData.map((d, i) => (
                    <div key={d.name} className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                      <span className="text-[12px] text-gray-600 font-medium">{d.name}</span>
                      <span className="ml-auto text-[13px] font-black text-gray-800">{d.value as number}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Age */}
              <div className="bg-white p-7 rounded-3xl border border-gray-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-[16px] font-bold text-gray-700">Age Groups</h3>
                    <p className="text-[11px] text-gray-400 font-medium mt-0.5">Under 30 vs 30 and above</p>
                  </div>
                  <Calendar size={16} className="text-gray-300" />
                </div>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={ageData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 700, fill: '#94a3b8' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 700, fill: '#94a3b8' }} />
                      <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }} />
                      <Bar dataKey="value" fill="#3b82f6" radius={[8, 8, 0, 0]} barSize={60} />
                      <Line type="monotone" dataKey="value" stroke="#f59e0b" strokeWidth={2} dot={{ fill: '#f59e0b', r: 5 }} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-50">
                  {ageData.map((d, i) => (
                    <div key={d.name} className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-blue-500 shrink-0" />
                      <span className="text-[12px] text-gray-600 font-medium">{d.name}</span>
                      <span className="ml-auto text-[13px] font-black text-gray-800">{d.value as number}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Disability */}
              <div className="bg-white p-7 rounded-3xl border border-gray-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-[16px] font-bold text-gray-700">Disability Breakdown</h3>
                    <p className="text-[11px] text-gray-400 font-medium mt-0.5">{disabilityTotal} participants with disability ({disabilityPct}%)</p>
                  </div>
                  <AlertCircle size={16} className="text-gray-300" />
                </div>
                {disabilityData.length === 0 ? (
                  <div className="h-[260px] flex items-center justify-center text-gray-300 text-[13px] italic">No disability data recorded</div>
                ) : (
                  <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={disabilityData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 700, fill: '#94a3b8' }} />
                        <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }} />
                        <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                          {disabilityData.map((_, i) => <Cell key={i} fill={COLORS[(i + 2) % COLORS.length]} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-50">
                  {Object.entries(stats.disability as Record<string, number>).map(([name, val], i) => (
                    <div key={name} className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: name === "None" ? "#e2e8f0" : COLORS[(i + 2) % COLORS.length] }} />
                      <span className="text-[11px] text-gray-500 font-medium">{name}</span>
                      <span className="ml-auto text-[12px] font-black text-gray-700">{val}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Organization / Partners */}
              <div className="bg-white p-7 rounded-3xl border border-gray-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-[16px] font-bold text-gray-700">Top Organizations by Reach</h3>
                    <p className="text-[11px] text-gray-400 font-medium mt-0.5">Participant contribution per organization</p>
                  </div>
                  <Building2 size={16} className="text-gray-300" />
                </div>
                {orgData.length === 0 ? (
                  <div className="h-[260px] flex items-center justify-center text-gray-300 text-[13px] italic">No organization data recorded</div>
                ) : (
                  <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={orgData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                        <XAxis type="number" axisLine={false} tickLine={false} hide />
                        <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={120} tick={{ fontSize: 11, fontWeight: 700, fill: '#475569' }} />
                        <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }} />
                        <Bar dataKey="value" fill="#22c55e" radius={[0, 8, 8, 0]} barSize={24} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {/* Summary table — always shown, great for print/PDF */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-7 py-5 border-b border-gray-50 flex items-center justify-between">
                <h3 className="text-[16px] font-bold text-gray-700">Full Disaggregation Summary</h3>
                <span className="text-[11px] text-gray-400 font-bold uppercase tracking-wider">{scopeLabel}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50/50 border-b border-gray-100">
                      <th className="px-6 py-3 text-left text-[10px] font-bold text-gray-400 uppercase tracking-wider">Category</th>
                      <th className="px-6 py-3 text-left text-[10px] font-bold text-gray-400 uppercase tracking-wider">Sub-category</th>
                      <th className="px-6 py-3 text-right text-[10px] font-bold text-gray-400 uppercase tracking-wider">Count</th>
                      <th className="px-6 py-3 text-right text-[10px] font-bold text-gray-400 uppercase tracking-wider">% of Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {[
                      ...Object.entries(stats.gender as Record<string, number>).map(([k, v]) => ({ cat: "Gender", sub: k, val: v })),
                      ...Object.entries(stats.age as Record<string, number>).map(([k, v]) => ({ cat: "Age", sub: k, val: v })),
                      ...Object.entries(stats.disability as Record<string, number>).map(([k, v]) => ({ cat: "Disability", sub: k, val: v })),
                      ...Object.entries(stats.organization as Record<string, number>).map(([k, v]) => ({ cat: "Organization", sub: k, val: v })),
                      ...Object.entries(stats.activityType as Record<string, number>).map(([k, v]) => ({ cat: "Activity Type", sub: k, val: v })),
                    ].map((row, i) => (
                      <tr key={i} className="hover:bg-gray-50/30 transition-colors">
                        <td className="px-6 py-3 text-[12px] font-bold text-gray-500">{row.cat}</td>
                        <td className="px-6 py-3 text-[13px] font-medium text-gray-700">{row.sub}</td>
                        <td className="px-6 py-3 text-right text-[13px] font-black text-gray-800">{row.val}</td>
                        <td className="px-6 py-3 text-right text-[12px] font-medium text-gray-500">
                          {stats.total > 0 ? `${((row.val / stats.total) * 100).toFixed(1)}%` : "—"}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-primary/5 border-t-2 border-primary/10">
                      <td className="px-6 py-3 text-[12px] font-black text-primary uppercase tracking-wider" colSpan={2}>Total Reach</td>
                      <td className="px-6 py-3 text-right text-[16px] font-black text-primary">{stats.total}</td>
                      <td className="px-6 py-3 text-right text-[12px] font-bold text-primary">100%</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
