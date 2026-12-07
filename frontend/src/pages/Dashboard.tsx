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
  Calendar,
} from "lucide-react";
import { useDashboardStats, useDashboardProjects } from "../hooks/useDashboard";
import { useReports } from "../hooks/useReports";
import { useAggregateReports } from "../hooks/useAggregateReports";
import { formatCurrency, cn } from "../lib/utils";
import type { Project } from "../types";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend
} from 'recharts';
import { Globe } from "lucide-react";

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
  const { data: aggregateData, isLoading: isLoadingAnalytics } = useAggregateReports(); // Global scope

  const userJson = localStorage.getItem("user");
  const user = userJson ? JSON.parse(userJson) : null;
  const firstName = user?.name?.split(' ')[0] || "User";

  // Chart Data Preparation
  const genderData = aggregateData?.gender ? [
    { name: 'Male', value: aggregateData.gender.Male ?? 0 },
    { name: 'Female', value: aggregateData.gender.Female ?? 0 }
  ] : [];

  const ageData = aggregateData?.age ? [
    { name: 'Under 30', value: aggregateData.age["Under 30"] ?? 0 },
    { name: '30 and Above', value: aggregateData.age["30 and Above"] ?? 0 }
  ] : [];

  const disabilityData = aggregateData?.disability ? Object.entries(aggregateData.disability)
    .filter(([_, val]) => (val as number) > 0)
    .map(([name, value]) => ({ name, value: value as number })) : [];

  const orgData = aggregateData?.organization ? Object.entries(aggregateData.organization)
    .sort((a: any, b: any) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, value]) => ({ name, value: value as number })) : [];

  const typeData = aggregateData?.activityType ? Object.entries(aggregateData.activityType)
    .sort((a: any, b: any) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, value]) => ({ name, value: value as number })) : [];

  const COLORS = ['#0ea5e9', '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f59e0b'];

  return (
    <div className="space-y-8 animate-slide-up pb-12">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <h1 className="text-[28px] font-black text-gray-900 tracking-tight">Executive Dashboard</h1>
          <p className="text-[14px] text-gray-500 font-medium flex items-center gap-2">
            Welcome back, <span className="text-primary font-bold">{firstName}</span> — overall platform reach and performance.
          </p>
        </div>
        <div className="flex items-center gap-3 bg-white border border-gray-100 shadow-sm rounded-2xl px-5 py-2.5">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <Clock size={16} />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Current period</span>
            <span className="text-[13px] font-black text-gray-700">2026 Q2</span>
          </div>
        </div>
      </div>

      {/* Primary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        {DEFAULT_STATS.map((stat) => (
          <div key={stat.label} className="bg-white p-6 rounded-[24px] border border-gray-100 shadow-sm hover:shadow-md transition-all group overflow-hidden relative">
            <div className={`absolute top-0 right-0 w-24 h-24 -mr-8 -mt-8 rounded-full opacity-[0.03] group-hover:scale-110 transition-transform ${stat.color.split(' ')[1]}`} />
            <div className="flex items-center gap-4 relative z-10">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-inner ${stat.color}`}>
                <stat.icon size={22} strokeWidth={2.5} />
              </div>
              <div>
                <div className="text-[24px] font-black text-gray-900 tracking-tight">
                  {isLoadingStats ? "..." : (stats?.[stat.key as keyof typeof stats] ?? 0)}
                  {stat.unit}
                </div>
                <div className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">{stat.label}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Reach Overview */}
        <div className="xl:col-span-2 space-y-6">
          <div className="bg-white p-8 rounded-[32px] border border-gray-100 shadow-sm">
             <div className="flex items-center justify-between mb-8">
               <div className="flex items-center gap-3">
                 <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                   <TrendingUp size={20} />
                 </div>
                 <div>
                   <h2 className="text-[18px] font-bold text-gray-800">Reach Distribution</h2>
                   <p className="text-[12px] text-gray-400 font-medium tracking-tight">Platform-wide participant breakdown</p>
                 </div>
               </div>
               <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-[18px] font-black text-primary">
                      {aggregateData?.total || 0}
                    </div>
                    <div className="text-[10px] font-bold text-gray-400 uppercase">Total Reach</div>
                  </div>
               </div>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
               {/* Gender */}
               <div className="space-y-4">
                 <div className="flex items-center justify-between">
                   <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Gender Distribution</span>
                   <Users size={14} className="text-gray-300" />
                 </div>
                 <div className="h-[200px]">
                   <ResponsiveContainer width="100%" height="100%">
                     <PieChart>
                       <Pie
                         data={genderData}
                         cx="50%"
                         cy="50%"
                         innerRadius={60}
                         outerRadius={80}
                         paddingAngle={5}
                         dataKey="value"
                       >
                         {genderData.map((entry, index) => (
                           <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                         ))}
                       </Pie>
                       <Tooltip 
                         contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                         itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                       />
                       <Legend iconType="circle" />
                     </PieChart>
                   </ResponsiveContainer>
                 </div>
               </div>

               {/* Age Range */}
               <div className="space-y-4">
                 <div className="flex items-center justify-between">
                   <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Age Ranges</span>
                   <Calendar size={14} className="text-gray-300" />
                 </div>
                 <div className="h-[200px]">
                   <ResponsiveContainer width="100%" height="100%">
                     <BarChart data={ageData}>
                       <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                       <XAxis dataKey="name" fontSize={10} fontWeight="bold" axisLine={false} tickLine={false} />
                       <YAxis hide />
                       <Tooltip 
                         cursor={{ fill: '#f8fafc' }}
                         contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                       />
                       <Bar dataKey="value" fill="#6366f1" radius={[8, 8, 0, 0]} />
                     </BarChart>
                   </ResponsiveContainer>
                 </div>
               </div>
             </div>
          </div>

          {/* Activity Types & Organizations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div className="bg-white p-8 rounded-[32px] border border-gray-100 shadow-sm">
               <h3 className="text-[14px] font-bold text-gray-800 mb-6 flex items-center gap-2">
                 <Activity size={16} className="text-primary" />
                 Activity Type Distribution
               </h3>
               <div className="space-y-5">
                 {typeData.map((item, i) => (
                   <div key={item.name} className="space-y-2">
                     <div className="flex justify-between items-center">
                       <span className="text-[12px] font-bold text-gray-600 truncate mr-4">{item.name}</span>
                       <span className="text-[12px] font-black text-gray-900">{item.value}</span>
                     </div>
                     <div className="h-1.5 bg-gray-50 rounded-full overflow-hidden">
                       <div 
                         className="h-full bg-primary transition-all duration-1000" 
                         style={{ width: `${(item.value / (aggregateData?.total || 1)) * 100}%` }}
                       />
                     </div>
                   </div>
                 ))}
                 {typeData.length === 0 && <p className="text-center py-8 text-[12px] text-gray-400 italic font-medium">No activity data recorded yet.</p>}
               </div>
             </div>

             <div className="bg-white p-8 rounded-[32px] border border-gray-100 shadow-sm">
               <h3 className="text-[14px] font-bold text-gray-800 mb-6 flex items-center gap-2">
                 <Globe size={16} className="text-primary" />
                 Top Organizations
               </h3>
               <div className="space-y-4">
                 {orgData.map((item, i) => (
                   <div key={item.name} className="flex items-center justify-between p-3 rounded-2xl bg-gray-50/50 border border-gray-50 transition-all hover:bg-white hover:shadow-md hover:-translate-y-0.5">
                     <div className="flex items-center gap-3">
                       <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-[11px] font-black text-primary shadow-sm">
                         {item.name.substring(0, 2).toUpperCase()}
                       </div>
                       <span className="text-[12px] font-bold text-gray-700 truncate max-w-[120px]">{item.name}</span>
                     </div>
                     <div className="text-[13px] font-black text-primary">
                       {item.value}
                     </div>
                   </div>
                 ))}
                 {orgData.length === 0 && <p className="text-center py-8 text-[12px] text-gray-400 italic font-medium">No organization data recorded yet.</p>}
               </div>
             </div>
          </div>
        </div>

        {/* Disability Breakdown & Recent Projects */}
        <div className="space-y-6">
          <div className="bg-white p-8 rounded-[32px] border border-gray-100 shadow-sm">
            <h3 className="text-[14px] font-bold text-gray-800 mb-6 flex items-center gap-2">
              <CheckCircle2 size={16} className="text-primary" />
              Disability Support Reach
            </h3>
            <div className="space-y-4">
              {disabilityData.map((item, i) => (
                <div key={item.name} className="flex items-center justify-between group">
                  <div className="flex items-center gap-3">
                    <div className={cn("w-2 h-2 rounded-full", COLORS[i % COLORS.length])} />
                    <span className="text-[12px] font-medium text-gray-500 group-hover:text-gray-800 transition-colors">{item.name}</span>
                  </div>
                  <span className="text-[12px] font-black text-gray-900">{item.value}</span>
                </div>
              ))}
              {disabilityData.length === 0 && <p className="text-center py-8 text-[12px] text-gray-400 italic font-medium">No disability data recorded.</p>}
            </div>
          </div>

          <div className="bg-[#1e293b] p-8 rounded-[32px] shadow-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 -mr-16 -mt-16 rounded-full blur-3xl group-hover:bg-primary/30 transition-all" />
            <h3 className="text-[14px] font-bold text-white mb-6 flex items-center gap-2 relative z-10">
              <FolderKanban size={16} className="text-primary" />
              Recent Active Projects
            </h3>
            <div className="space-y-4 relative z-10">
              {projects?.slice(0, 4).map((p: any) => (
                <Link 
                  key={p.id} 
                  to={`/projects/${p.id}`}
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all group/p"
                >
                  <div className="min-w-0">
                    <div className="text-[9px] font-black text-primary uppercase tracking-widest mb-0.5">{p.code}</div>
                    <div className="text-[12px] font-bold text-gray-200 truncate group-hover/p:text-white">{p.title}</div>
                  </div>
                  <ArrowUpRight size={14} className="text-white/30 group-hover/p:text-primary group-hover/p:translate-x-0.5 transition-all" />
                </Link>
              ))}
              <Link 
                to="/projects" 
                className="flex items-center justify-center gap-2 pt-2 text-[11px] font-black text-gray-400 uppercase tracking-widest hover:text-white transition-colors"
              >
                View All Projects <ChevronRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
