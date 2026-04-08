import { Link } from "react-router-dom";
import {
  TrendingUp,
  FolderKanban,
  Activity,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
  Clock,
  Users,
  BarChart3,
  ChevronRight,
} from "lucide-react";
import { useDashboardStats, useDashboardProjects } from "../hooks/useDashboard";
import { useReports } from "../hooks/useReports";
import { formatCurrency } from "../lib/utils";
import type { Project } from "../types";

const STATUS_COLORS: Record<string, string> = {
  Active: "bg-green-100 text-green-700",
  "In Design": "bg-blue-100 text-blue-700",
  Archived: "bg-gray-100 text-gray-500",
};

const DEFAULT_STATS = [
  { label: "Active Projects", key: "activeProjects", icon: FolderKanban, color: "text-primary bg-primary/10" },
  { label: "Total Indicators", key: "totalIndicators", icon: BarChart3, color: "text-outcome bg-outcome/10" },
  { label: "Avg. Performance", key: "avgAchievement", icon: CheckCircle2, color: "text-success bg-success/10", unit: "%" },
  { label: "Pending Data", key: "pendingData", icon: AlertCircle, color: "text-indicator bg-indicator/10" },
];

function ProgressBar({ value }: { value: number }) {
  const color =
    value >= 75 ? "bg-success" : value >= 40 ? "bg-primary" : "bg-warning";
  return (
    <div className="w-full bg-gray-100 rounded-full h-1.5 mt-1">
      <div
        className={`${color} h-1.5 rounded-full transition-all duration-500`}
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

function ProjectCard({ project }: { project: Project }) {
  return (
    <div className="card card-hover p-5 flex flex-col gap-3 animate-slide-up">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-mono text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
              {project.code}
            </span>
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${STATUS_COLORS[project.status]}`}>
              {project.status}
            </span>
          </div>
          <h3 className="text-sm font-semibold text-gray-800 leading-snug line-clamp-2">
            {project.title}
          </h3>
        </div>
        <Link
          to={`/projects/${project.id}`}
          className="shrink-0 p-1 rounded-md text-gray-300 hover:text-primary hover:bg-primary/10 transition-all"
        >
          <ArrowUpRight size={15} />
        </Link>
      </div>

      {project.sectors && (
        <div className="flex flex-wrap gap-1">
          {project.sectors.map((s) => (
            <span key={s} className="text-[10px] bg-gray-100 text-gray-500 rounded px-1.5 py-0.5">
              {s}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center gap-4 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <BarChart3 size={11} />
          {project.indicatorCount} indicators
        </span>
        <span className="flex items-center gap-1">
          <Activity size={11} />
          {project.activityCount} activities
        </span>
      </div>

      <div>
        <div className="flex justify-between text-xs mb-1">
          <span className="text-gray-500">Progress</span>
          <span className="font-semibold text-gray-700">{project.progress}%</span>
        </div>
        <ProgressBar value={project.progress ?? 0} />
      </div>

      {project.budget && (
        <div className="pt-2 border-t border-gray-50 flex justify-between items-center">
          <span className="text-[11px] text-gray-400">Budget</span>
          <span className="text-xs font-semibold text-gray-700">
            {formatCurrency(project.budget)}
          </span>
        </div>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { data: stats, isLoading: isLoadingStats } = useDashboardStats();
  const { data: projects, isLoading: isLoadingProjects } = useDashboardProjects();
  const { data: reports } = useReports();

  const userJson = localStorage.getItem("user");
  const user = userJson ? JSON.parse(userJson) : null;
  const firstName = user?.name?.split(' ')[0] || "User";

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">
            Welcome back, {firstName} — here's your M&E overview.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-400 bg-white border border-gray-200 rounded-lg px-3 py-2">
          <Clock size={13} />
          <span>Current period: <strong className="text-gray-600">2026 Q2</strong></span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {DEFAULT_STATS.map((stat) => (
          <div key={stat.label} className="stat-card animate-slide-up">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${stat.color}`}>
              <stat.icon size={18} />
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900">
                {isLoadingStats ? "..." : (stats?.[stat.key as keyof typeof stats] ?? 0)}
                {stat.unit}
              </div>
              <div className="text-xs text-gray-500 mt-0.5">{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Projects section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-700">Recent Active Projects</h2>
          <Link
            to="/projects"
            className="flex items-center gap-1 text-xs text-primary font-medium hover:underline"
          >
            View all <ChevronRight size={12} />
          </Link>
        </div>
        
        {isLoadingProjects ? (
           <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {[1,2,3].map(i => <div key={i} className="h-44 bg-gray-50 rounded-xl animate-pulse" />)}
           </div>
        ) : projects?.length === 0 ? (
           <div className="bg-gray-50 rounded-xl p-10 text-center text-gray-400 text-sm">
              No active projects found. <Link to="/projects" className="text-primary hover:underline">Create your first project</Link>
           </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {projects?.map((p: any) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        )}
      </div>

      {/* Quick links & Reports */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Reports Mini-List */}
        <div className="md:col-span-2 card p-5">
           <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                 <BarChart3 size={16} className="text-primary" />
                 My Latest Reports
              </h3>
              <Link to="/analytics" className="text-[11px] text-primary hover:underline">Manage All</Link>
           </div>
           
           <div className="space-y-2">
              {reports && reports.length > 0 ? (
                 reports.slice(0, 3).map((report: any) => (
                    <Link 
                       key={report.id} 
                       to="/analytics" 
                       className="flex items-center justify-between p-2 rounded hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100"
                    >
                       <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center text-gray-400">
                             <TrendingUp size={14} />
                          </div>
                          <div>
                             <div className="text-xs font-medium text-gray-700">{report.title}</div>
                             <div className="text-[10px] text-gray-400">{report.dataset}</div>
                          </div>
                       </div>
                       <ChevronRight size={14} className="text-gray-300" />
                    </Link>
                 ))
              ) : (
                 <div className="py-4 text-center text-[11px] text-gray-400 italic">No reports created yet.</div>
              )}
           </div>
        </div>

        <div className="flex flex-col gap-4">
          <Link to={projects?.[0] ? `/projects/${projects[0].id}/logframe` : "/projects"} className="card card-hover p-4 flex items-center gap-4 group">
            <div className="w-10 h-10 rounded-xl bg-goal-light flex items-center justify-center">
              <TrendingUp size={18} className="text-goal" />
            </div>
            <div className="flex-1">
              <div className="text-sm font-semibold text-gray-700 group-hover:text-goal transition-colors">
                View Logframe
              </div>
              <div className="text-xs text-gray-400">Design indicators</div>
            </div>
            <ArrowUpRight size={14} className="text-gray-300 group-hover:text-goal transition-colors" />
          </Link>

          <Link to={projects?.[0] ? `/projects/${projects[0].id}/data-entry` : "/projects"} className="card card-hover p-4 flex items-center gap-4 group">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <BarChart3 size={18} className="text-primary" />
            </div>
            <div className="flex-1">
              <div className="text-sm font-semibold text-gray-700 group-hover:text-primary transition-colors">
                Data Entry
              </div>
              <div className="text-xs text-gray-400">Enter results</div>
            </div>
            <ArrowUpRight size={14} className="text-gray-300 group-hover:text-primary transition-colors" />
          </Link>
        </div>
      </div>
    </div>
  );
}
