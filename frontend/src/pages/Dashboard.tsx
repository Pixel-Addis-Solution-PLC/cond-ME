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
import { MOCK_PROJECTS } from "../lib/mock-data";
import { formatCurrency } from "../lib/utils";
import type { Project } from "../types";

const STATUS_COLORS: Record<string, string> = {
  Active: "bg-green-100 text-green-700",
  "In Design": "bg-blue-100 text-blue-700",
  Archived: "bg-gray-100 text-gray-500",
};

const STATS = [
  {
    label: "Active Projects",
    value: "3",
    delta: "+1 this month",
    positive: true,
    icon: FolderKanban,
    color: "text-primary bg-primary/10",
  },
  {
    label: "Total Indicators",
    value: "73",
    delta: "Across all projects",
    positive: null,
    icon: BarChart3,
    color: "text-outcome bg-outcome/10",
  },
  {
    label: "On Track",
    value: "61%",
    delta: "+4% vs last period",
    positive: true,
    icon: CheckCircle2,
    color: "text-success bg-success/10",
  },
  {
    label: "Pending Data Entry",
    value: "12",
    delta: "Indicators awaiting data",
    positive: false,
    icon: AlertCircle,
    color: "text-indicator bg-indicator/10",
  },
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
  const activeProjects = MOCK_PROJECTS.filter((p) => p.status === "Active");

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">
            Welcome back, Wondwosen — here's your M&E overview.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-400 bg-white border border-gray-200 rounded-lg px-3 py-2">
          <Clock size={13} />
          <span>Current period: <strong className="text-gray-600">2026 Q2</strong></span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {STATS.map((stat) => (
          <div key={stat.label} className="stat-card animate-slide-up">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${stat.color}`}>
              <stat.icon size={18} />
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900">{stat.value}</div>
              <div className="text-xs text-gray-500 mt-0.5">{stat.label}</div>
              <div
                className={`text-[10px] mt-1 font-medium ${
                  stat.positive === true
                    ? "text-success"
                    : stat.positive === false
                    ? "text-danger"
                    : "text-gray-400"
                }`}
              >
                {stat.positive === true && "↑ "}
                {stat.positive === false && "↓ "}
                {stat.delta}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Projects section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-700">Active Projects</h2>
          <Link
            to="/projects"
            className="flex items-center gap-1 text-xs text-primary font-medium hover:underline"
          >
            View all <ChevronRight size={12} />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {activeProjects.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/projects/proj-001/logframe" className="card card-hover p-4 flex items-center gap-4 group">
          <div className="w-10 h-10 rounded-xl bg-goal-light flex items-center justify-center">
            <TrendingUp size={18} className="text-goal" />
          </div>
          <div className="flex-1">
            <div className="text-sm font-semibold text-gray-700 group-hover:text-goal transition-colors">
              View Logframe
            </div>
            <div className="text-xs text-gray-400">Design indicators & targets</div>
          </div>
          <ArrowUpRight size={14} className="text-gray-300 group-hover:text-goal transition-colors" />
        </Link>

        <Link to="/projects/proj-001/data-entry" className="card card-hover p-4 flex items-center gap-4 group">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <BarChart3 size={18} className="text-primary" />
          </div>
          <div className="flex-1">
            <div className="text-sm font-semibold text-gray-700 group-hover:text-primary transition-colors">
              Data Entry
            </div>
            <div className="text-xs text-gray-400">Enter indicator results</div>
          </div>
          <ArrowUpRight size={14} className="text-gray-300 group-hover:text-primary transition-colors" />
        </Link>

        <div className="card p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-outcome/10 flex items-center justify-center">
            <Users size={18} className="text-outcome" />
          </div>
          <div className="flex-1">
            <div className="text-sm font-semibold text-gray-700">Team Members</div>
            <div className="text-xs text-gray-400">3 active members</div>
          </div>
          <div className="flex -space-x-2">
            {["WG", "AM", "DT"].map((init) => (
              <div
                key={init}
                className="w-7 h-7 rounded-full bg-outcome/30 border-2 border-white flex items-center justify-center text-[9px] font-semibold text-outcome"
              >
                {init}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
