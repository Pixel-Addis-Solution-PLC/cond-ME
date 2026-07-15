import { useParams, Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Star,
  Pencil,
  ChevronDown,
  Plus,
  Loader2,
  AlertCircle,
  Calendar,
  Briefcase,
  Upload,
  Link as LinkIcon,
  MessageSquare,
  ArrowLeft,
  Trash2,
  Globe,
  Eye,
  Download,
  ExternalLink,
  Users,
  ChevronRight,
  File as FileIcon,
  FileText
} from "lucide-react";
import { useLogframeNode, useToggleActivityFavorite, useUpdateLogframeNode, useSaveDisaggregations } from "../hooks/useLogframe";
import { useAggregateReports } from "../hooks/useAggregateReports";
import { useProject } from "../hooks/useProjects";
import LogframeCommentDrawer from "../components/logframe/LogframeCommentDrawer";
import AddNodeDrawer from "../components/logframe/AddNodeDrawer";
import { useState, useRef, useEffect, useCallback, type MutableRefObject } from "react";
import { formatDate, cn, getApiErrorMessage, decodeTextWithBom } from "../lib/utils";
import { parseAttendanceCsvText, parseAttendanceExcelBuffer, downloadAttendanceExcelTemplate } from "../lib/attendanceCsvImport";
import { Button } from "../components/ui/button";
import { Label } from "../components/ui/label";
import { Input } from "../components/ui/input";
import { useAttachments, useUploadFile, useCreateLink, useDeleteAttachment } from "../hooks/useAttachments";
import { useToast } from "../hooks/use-toast";
import { getAttachmentUrl } from "../lib/api";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "../components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../components/ui/tabs";
import { useAttendanceRecords, useSaveAttendanceRecords } from "../hooks/useAttendance";
import type { AttendanceRecord } from "../types";
import { Badge } from "../components/ui/badge";
import { Progress } from "../components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";

export default function ActivityDetail() {
  const { id, activityId } = useParams<{ id: string, activityId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: activity, isLoading, isError } = useLogframeNode(activityId);
  const { data: project, isLoading: projectLoading, isError: projectError } = useProject(id);
  const toggleFavorite = useToggleActivityFavorite();
  const updateNode = useUpdateLogframeNode();
  const { data: attachments } = useAttachments(activityId ? { nodeId: activityId } : undefined);
  const { data: stats } = useAggregateReports(id, activityId);
  const uploadFile = useUploadFile();
  const createLink = useCreateLink();
  const deleteAttachment = useDeleteAttachment();

  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isEditDrawerOpen, setIsEditDrawerOpen] = useState(false);

  // Dialog & Drawer Visibility
  const [isLinkOpen, setIsLinkOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isWorkPlanOpen, setIsWorkPlanOpen] = useState(false);
  const [workPlanType, setWorkPlanType] = useState<"planned" | "actual">("planned");

  // Form States
  const [linkLabel, setLinkLabel] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [dateRanges, setDateRanges] = useState<Array<{ startDate: string, endDate: string }>>([]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState("");

  const handleStatusChange = (newStatus: string) => {
    if (!activity) return;
    // Auto-compute implementation rate based on status
    let rate = activity.metadata?.rate || 0;
    if (newStatus === "Completed") {
      rate = 100;
    } else if (newStatus === "Not Started") {
      rate = 0;
    } else if ((activity.targetValue || 0) > 0) {
      rate = Math.min(100, Math.round(((activity.actualValue || 0) / activity.targetValue!) * 100));
    }
    updateNode.mutate({
      id: activity.id,
      projectId: id!,
      metadata: {
        ...activity.metadata,
        status: newStatus,
        rate
      }
    });
  };

  // Use URL params for tab persistence
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "overview";
  const [attendanceDirty, setAttendanceDirty] = useState(false);
  const discardAttendanceDraftRef = useRef<(() => void) | null>(null);

  const confirmLeaveIfAttendanceDirty = () => {
    if (!attendanceDirty) return true;
    return window.confirm(
      "You have unsaved attendance changes. Leave and discard those changes?"
    );
  };

  const handleBackToActivities = () => {
    if (!confirmLeaveIfAttendanceDirty()) return;
    discardAttendanceDraftRef.current?.();
    navigate(`/projects/${id}/activities`);
  };

  useEffect(() => {
    if (!attendanceDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [attendanceDirty]);

  const handleTabChange = (value: string) => {
    if (activeTab === "attendance" && value !== "attendance" && attendanceDirty) {
      if (
        !window.confirm(
          "You have unsaved attendance changes. Switch tabs and discard those changes?"
        )
      ) {
        return;
      }
      discardAttendanceDraftRef.current?.();
    }
    setSearchParams({ tab: value });
  };

  const disabilityTypes = ["Visual", "Mental", "Physical", "Hearing", "Speech/Other"];
  const { data: attendanceRecords } = useAttendanceRecords(activityId || "");

  if (projectLoading || isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3">
        <Loader2 className="text-primary animate-spin" size={32} />
        <p className="text-sm text-gray-500 font-medium">Loading activity details...</p>
      </div>
    );
  }

  if (projectError || !project) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3 text-red-500">
        <AlertCircle size={32} />
        <h2 className="text-2xl font-bold text-gray-800">Project not found</h2>
        <Link
          to="/projects"
          className="inline-flex items-center justify-center h-11 px-6 rounded-xl border border-gray-200 text-gray-600 font-bold hover:bg-gray-50 transition-colors"
        >
          Back to projects
        </Link>
      </div>
    );
  }

  if (isError || !activity) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3 text-red-500">
        <AlertCircle size={32} />
        <h2 className="text-2xl font-bold text-gray-800">Activity not found</h2>
        <Link 
          to={`/projects/${id}/activities`} 
          className="inline-flex items-center justify-center h-11 px-6 rounded-xl border border-gray-200 text-gray-600 font-bold hover:bg-gray-50 transition-colors"
        >
          Back to activities
        </Link>
      </div>
    );
  }

  const isFavorite = activity.metadata?.isFavorite;
  const progress = activity.metadata?.rate ?? (
    (activity.targetValue || 0) > 0
      ? Math.min(100, Math.round(((activity.actualValue || 0) / activity.targetValue!) * 100))
      : 0
  );
  const status = activity.metadata?.status || "NOT STARTED";

  const months = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

  const handleSaveLink = async () => {
    if (!linkLabel || !linkUrl) return;
    await createLink.mutateAsync({
      name: linkLabel,
      url: linkUrl,
      nodeId: activityId,
      projectId: id
    });
    setIsLinkOpen(false);
    setLinkLabel("");
    setLinkUrl("");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setUploadTitle(file.name);
    }
  };

  const onUploadClick = async () => {
    if (selectedFile && activityId) {
      await uploadFile.mutateAsync({
        file: selectedFile,
        nodeId: activityId,
        projectId: id,
        title: uploadTitle || selectedFile.name
      });
      setIsUploadOpen(false);
      setSelectedFile(null);
      setUploadTitle("");
    }
  };

  const handleDeleteResource = (resourceId: string) => {
    if (!confirm("Are you sure you want to delete this resource? This cannot be undone.")) return;
    deleteAttachment.mutate(resourceId, {
      onSuccess: () => {
        toast({ title: "Resource deleted" });
      },
      onError: (err: unknown) => {
        toast({
          title: "Failed to delete resource",
          description: getApiErrorMessage(err),
          variant: "destructive",
        });
      },
    });
  };

  const handleOpenWorkPlan = (type: "planned" | "actual") => {
    const existing = type === "planned" 
      ? activity.metadata?.plannedTimeline || [] 
      : activity.metadata?.actualTimeline || [];
    setWorkPlanType(type);
    setDateRanges(existing.length > 0 ? existing : [{ startDate: "", endDate: "" }]);
    setIsWorkPlanOpen(true);
  };

  const handleSaveTimeline = () => {
    const key = workPlanType === "planned" ? "plannedTimeline" : "actualTimeline";
    updateNode.mutate({
      id: activity.id,
      metadata: {
        ...activity.metadata,
        [key]: dateRanges.filter((r: any) => r.startDate && r.endDate)
      }
    });
    setIsWorkPlanOpen(false);
  };

  const renderTimelineBar = (ranges: any[], colorClass: string) => {
    return ranges.map((range: any, idx: number) => {
      if (!range.startDate) return null;
      const start = new Date(range.startDate);
      const end = new Date(range.endDate);
      const startMonth = start.getMonth();
      const endMonth = end.getMonth();
      
      const left = (startMonth / 12) * 100;
      const width = ((endMonth - startMonth + 1) / 12) * 100;

      return (
        <div 
          key={idx}
          className={cn("absolute top-1/2 -translate-y-1/2 h-3 rounded-sm shadow-sm", colorClass)}
          style={{ left: `${left}%`, width: `${width}%` }}
        />
      );
    });
  };

  return (
    <div className="flex flex-col h-full -m-6 bg-[#f8f9fa] animate-fade-in relative">
      {/* Top Thin Strap */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-primary/40 z-30" />
      
      {/* Sub Header / Action Bar */}
      <div className="bg-white border-b border-gray-100 px-8 py-3 shrink-0 flex items-center justify-between shadow-sm z-20">
        <div className="flex items-center gap-5">
           <button 
             onClick={handleBackToActivities}
             className="p-2.5 rounded-xl text-gray-400 hover:text-primary hover:bg-gray-50 transition-all duration-200 hover:scale-105 active:scale-95"
             title="Back to Activities"
           >
              <ArrowLeft size={22} strokeWidth={2.25} />
           </button>
           <button 
             onClick={() => toggleFavorite.mutate(activity)}
             className={cn(
               "p-2.5 rounded-xl transition-all duration-200 hover:scale-105 active:scale-95",
               isFavorite ? "text-yellow-400 bg-yellow-50/50" : "text-gray-300 hover:text-yellow-400/60 hover:bg-gray-50"
             )}
           >
              <Star size={22} fill={isFavorite ? "currentColor" : "none"} strokeWidth={isFavorite ? 2 : 1.5} />
           </button>
           
           <div className="flex items-center gap-3">
              <span className="text-[10px] font-bold text-gray-400 bg-gray-50 px-2.5 py-1 rounded-sm border border-gray-200 uppercase tracking-wider">
                 {activity.code || "ACT"}
              </span>
              <h1 className="text-[20px] font-medium text-gray-700 tracking-tight">
                 {activity.title}
              </h1>
              <button 
                type="button"
                onClick={() => setIsEditDrawerOpen(true)}
                className="p-2.5 rounded-full bg-primary/10 text-primary hover:bg-primary hover:text-white transition-all ml-2"
              >
                 <Pencil size={16} strokeWidth={2.25} />
              </button>
           </div>
        </div>

        <div className="flex items-center gap-4 h-full">
            <Select 
              value={activity.metadata?.status || "Not Started"} 
              onValueChange={handleStatusChange}
            >
              <SelectTrigger className="h-12 w-44 border-gray-100 bg-gray-50 text-[12px] font-black uppercase tracking-widest focus:ring-0 shadow-none">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#2d2d2d] text-white border-none shadow-2xl">
                <SelectItem value="Not Started" className="text-[11px] font-bold uppercase tracking-widest focus:bg-white/10 focus:text-white">Not Started</SelectItem>
                <SelectItem value="Active" className="text-[11px] font-bold uppercase tracking-widest focus:bg-white/10 focus:text-white">Active</SelectItem>
                <SelectItem value="Completed" className="text-[11px] font-bold uppercase tracking-widest focus:bg-white/10 focus:text-white">Completed</SelectItem>
                <SelectItem value="Delayed" className="text-[11px] font-bold uppercase tracking-widest focus:bg-white/10 focus:text-white">Delayed</SelectItem>
              </SelectContent>
            </Select>

            <div 
              onClick={() => setIsChatOpen(true)}
              className="h-12 w-12 flex items-center justify-center bg-primary text-white rounded-md shadow-md cursor-pointer hover:bg-primary/90 transition-all group"
            >
               <MessageSquare size={20} className="group-hover:scale-110 transition-transform" strokeWidth={2.25} />
            </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto w-full px-8 py-2 space-y-6">
            <main className="space-y-6">
            <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
               <TabsList className="bg-white border-b border-gray-100 w-full justify-start rounded-none h-14 p-0 gap-8 mb-2">
                  <TabsTrigger value="overview" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 text-[14px] font-black text-gray-400 data-[state=active]:text-primary bg-transparent shadow-none">Overview</TabsTrigger>
                  <TabsTrigger value="attendance" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 text-[14px] font-black text-gray-400 data-[state=active]:text-primary bg-transparent shadow-none">Attendance</TabsTrigger>
                  <TabsTrigger value="files" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 text-[14px] font-black text-gray-400 data-[state=active]:text-primary bg-transparent shadow-none">Files</TabsTrigger>
                  <TabsTrigger value="results" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 text-[14px] font-black text-gray-400 data-[state=active]:text-primary bg-transparent shadow-none">Results & Disaggregation</TabsTrigger>
               </TabsList>

               <TabsContent value="overview" className="pt-4 space-y-8 border-none outline-none">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                     <div className="lg:col-span-2 space-y-8">
                        {/* Performance Metrics Dashboard */}
                        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in slide-in-from-top duration-700">
                           <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm flex flex-col justify-between h-32">
                              <div className="flex items-center justify-between">
                                 <Label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Activity Code</Label>
                                 <div className="w-8 h-8 rounded-lg bg-primary/5 flex items-center justify-center text-primary">
                                    <Briefcase size={16} />
                                 </div>
                              </div>
                              <div className="text-[20px] font-bold text-gray-800 tracking-tight">{activity.code || "N/A"}</div>
                           </div>

                           <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm flex flex-col justify-between h-32">
                              <div className="flex items-center justify-between">
                                 <Label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Unit of Measure</Label>
                                 <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-500">
                                    <Globe size={16} />
                                 </div>
                              </div>
                              <div className="text-[18px] font-bold text-gray-800 tracking-tight">{activity.unit || "NUMBER"}</div>
                           </div>

                           <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm flex flex-col justify-between h-32">
                              <div className="flex items-center justify-between">
                                 <Label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Target vs Actual</Label>
                                 <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center text-green-500">
                                    <Users size={16} />
                                 </div>
                              </div>
                              <div className="flex items-baseline gap-2">
                                 <div className="text-[20px] font-bold text-gray-800">{activity.actualValue || 0}</div>
                                 <div className="text-[12px] font-bold text-gray-400">/ {activity.targetValue || 0}</div>
                              </div>
                           </div>

                           <div className={cn(
                             "rounded-2xl p-6 shadow-sm flex flex-col justify-between h-32 border",
                             (activity.actualValue || 0) - (activity.targetValue || 0) >= 0 
                               ? "bg-green-50/30 border-green-100" 
                               : "bg-red-50/30 border-red-100"
                           )}>
                              <div className="flex items-center justify-between">
                                 <Label className={cn(
                                   "text-[10px] font-bold uppercase tracking-widest",
                                   (activity.actualValue || 0) - (activity.targetValue || 0) >= 0 ? "text-green-600" : "text-red-600"
                                 )}>Performance Variance</Label>
                                 <div className={cn(
                                   "w-8 h-8 rounded-lg flex items-center justify-center",
                                   (activity.actualValue || 0) - (activity.targetValue || 0) >= 0 ? "bg-green-500/10 text-green-600" : "bg-red-500/10 text-red-600"
                                 )}>
                                    <AlertCircle size={16} />
                                 </div>
                              </div>
                              <div className="flex items-center justify-between">
                                 <div className={cn(
                                   "text-[24px] font-black tracking-tighter",
                                   (activity.actualValue || 0) - (activity.targetValue || 0) >= 0 ? "text-green-700" : "text-red-700"
                                 )}>
                                    {(activity.actualValue || 0) - (activity.targetValue || 0)}
                                 </div>
                                 <Badge className={cn(
                                   "h-6 px-2 rounded-lg font-black text-[10px] uppercase tracking-wider border-none shadow-sm",
                                   (activity.actualValue || 0) - (activity.targetValue || 0) >= 0 ? "bg-green-500 text-white" : "bg-red-500 text-white"
                                 )}>
                                    {(activity.targetValue || 0) > 0 ? Math.round(((activity.actualValue || 0) / activity.targetValue!) * 100) : 0}% Done
                                 </Badge>
                              </div>
                           </div>
                        </section>

                        <div className="bg-white border border-gray-100 rounded-2xl p-8 shadow-sm space-y-4">
                           <Label className="text-[12px] font-bold text-gray-400 uppercase tracking-widest">Activity Description</Label>
                           <p className="text-[16px] text-gray-600 leading-relaxed">
                              {activity.metadata?.description || "No description provided for this activity."}
                           </p>
                        </div>

                         {/* Organization Distribution */}
                         <div className="bg-white border border-gray-100 rounded-2xl p-8 shadow-sm space-y-6 animate-in slide-in-from-bottom duration-700">
                            <div className="flex items-center justify-between">
                               <Label className="text-[12px] font-bold text-gray-400 uppercase tracking-widest">Organization Distribution</Label>
                               <span className="text-[10px] font-bold text-primary bg-primary/5 px-2 py-0.5 rounded-full uppercase">Participant Count</span>
                            </div>
                            
                            {stats?.organization && Object.keys(stats.organization).length > 0 ? (
                               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {Object.entries(stats.organization as Record<string, number>).map(([org, count]) => (
                                     <div key={org} className="flex items-center justify-between p-4 rounded-xl bg-gray-50 border border-gray-100 group hover:border-primary/30 transition-all">
                                        <div className="flex items-center gap-3">
                                           <div className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all">
                                              <Users size={14} />
                                           </div>
                                           <span className="text-[13px] font-bold text-gray-700 truncate max-w-[150px]">{org}</span>
                                        </div>
                                        <div className="flex flex-col items-end">
                                           <span className="text-[16px] font-black text-gray-900 leading-none">{count}</span>
                                           <span className="text-[10px] text-gray-400 font-medium uppercase mt-1">Participants</span>
                                        </div>
                                     </div>
                                  ))}
                               </div>
                            ) : (
                               <div className="py-12 text-center space-y-3">
                                  <div className="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center mx-auto text-gray-300">
                                     <Users size={20} />
                                  </div>
                                  <p className="text-[13px] text-gray-400 font-medium italic">No organization data recorded for this activity yet.</p>
                               </div>
                            )}
                         </div>
                     </div>

                     <div className="space-y-8">
                        <div className="bg-white border border-gray-100 rounded-2xl p-8 shadow-sm space-y-6">
                           <div className="space-y-4">
                              <Label className="text-[12px] font-bold text-gray-400 uppercase tracking-widest">Activity Status</Label>
                              <div className={cn(
                                "w-full px-6 py-4 rounded-2xl text-[14px] font-black uppercase tracking-widest text-center shadow-lg border-2 transition-all",
                                status === "NOT STARTED" ? "bg-orange-400 border-orange-500 text-white shadow-orange-500/20" :
                                status === "COMPLETED" ? "bg-green-500 border-green-600 text-white shadow-green-500/20" :
                                "bg-primary border-primary/20 text-white shadow-primary/20"
                              )}>
                                 {status || 'NOT STARTED'}
                              </div>
                           </div>

                           <div className="space-y-4 pt-4 border-t border-gray-50">
                              <Label className="text-[12px] font-bold text-gray-400 uppercase tracking-widest">Implementation Gauge</Label>
                              <div className="relative flex items-center justify-center py-6">
                                 <svg className="w-40 h-40 transform -rotate-90">
                                   <circle cx="80" cy="80" r="72" stroke="#f8fafc" strokeWidth="12" fill="transparent" />
                                   <circle 
                                     cx="80" cy="80" r="72" stroke="currentColor" strokeWidth="12" fill="transparent" 
                                     strokeDasharray={452.4} 
                                     strokeDashoffset={452.4 - (452.4 * progress) / 100}
                                     className="text-primary transition-all duration-1000 ease-out"
                                   />
                                 </svg>
                                 <div className="absolute inset-0 flex flex-col items-center justify-center">
                                   <span className="text-[32px] font-black text-gray-800 leading-none">{progress}%</span>
                                   <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Complete</span>
                                 </div>
                              </div>
                           </div>
                        </div>

                        <div className="bg-white border border-gray-100 rounded-2xl p-8 shadow-sm space-y-6">
                           <Label className="text-[12px] font-bold text-gray-400 uppercase tracking-widest">Timeline & Responsibility</Label>
                           <div className="space-y-4">
                              <div className="flex items-center justify-between py-2 border-b border-gray-50">
                                 <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center text-gray-400">
                                       <Calendar size={14} />
                                    </div>
                                    <span className="text-[13px] font-bold text-gray-700">Start Date</span>
                                 </div>
                                 <span className="text-[13px] font-medium text-gray-500">{activity.metadata?.startDate || "-"}</span>
                              </div>
                              <div className="flex items-center justify-between py-2 border-b border-gray-50">
                                 <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center text-gray-400">
                                       <Calendar size={14} />
                                    </div>
                                    <span className="text-[13px] font-bold text-gray-700">End Date</span>
                                 </div>
                                 <span className="text-[13px] font-medium text-gray-500">{activity.metadata?.endDate || "-"}</span>
                              </div>
                              <div className="flex items-center justify-between py-2">
                                 <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center text-gray-400">
                                       <Users size={14} />
                                    </div>
                                    <span className="text-[13px] font-bold text-gray-700">Responsible</span>
                                 </div>
                                 <span className="text-[13px] font-medium text-gray-500">{activity.metadata?.responsibles?.[0] || "-"}</span>
                              </div>
                           </div>
                        </div>
                     </div>
                  </div>
               </TabsContent>

               <TabsContent value="files" className="pt-4 space-y-10 border-none outline-none">
                  <section className="space-y-6">
                     <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                         <div className="flex flex-col gap-1">
                            <h2 className="text-[20px] font-bold text-gray-700 tracking-tight flex items-center gap-2">
                               <FileIcon size={20} className="text-primary" />
                               Activity Resources
                            </h2>
                            <p className="text-[12px] text-gray-400 font-medium">Supporting documents and external links for this activity</p>
                         </div>
                        <div className="flex items-center gap-3">
                           <Button 
                             onClick={() => setIsLinkOpen(true)}
                             variant="outline" 
                             className="h-12 px-8 rounded-full border-2 border-primary text-primary !font-black text-[13px] hover:bg-primary/5 uppercase tracking-wider shadow-sm"
                           >
                             <LinkIcon size={18} className="mr-2 shrink-0" strokeWidth={2.25} /> Add a link
                           </Button>
                           <Button 
                             onClick={() => setIsUploadOpen(true)}
                             variant="outline" 
                             className="h-12 px-8 rounded-full border-2 border-primary text-primary !font-black text-[13px] hover:bg-primary/5 uppercase tracking-wider shadow-sm"
                           >
                             <Upload size={18} className="mr-2 shrink-0" strokeWidth={2.25} /> Upload
                           </Button>
                        </div>
                     </div>
                     
                     <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
                        <Table>
                           <TableHeader>
                           <TableRow className="bg-gray-50/50 hover:bg-transparent">
                              <TableHead className="w-12 px-6 py-3 text-[10px] uppercase font-bold text-gray-400">Type</TableHead>
                              <TableHead className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400">Name</TableHead>
                              <TableHead className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400">Date</TableHead>
                              <TableHead className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400">User</TableHead>
                              <TableHead className="w-32 px-6 py-3 text-[10px] uppercase font-bold text-gray-400 text-right">Actions</TableHead>
                           </TableRow>
                           </TableHeader>
                           <TableBody>
                           {(() => {
                             const resourceFiles = attachments || [];
                             if (resourceFiles.length === 0) {
                               return (
                                 <TableRow>
                                    <TableCell colSpan={5} className="p-24 text-center">
                                       <div className="flex flex-col items-center gap-3">
                                          <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center text-gray-300">
                                             <Upload size={24} />
                                          </div>
                                          <p className="text-gray-400 italic text-[14px]">No resources yet</p>
                                       </div>
                                    </TableCell>
                                 </TableRow>
                               );
                             }
                             return resourceFiles.map((file) => (
                               <TableRow key={file.id} className="group hover:bg-gray-50/30 transition-colors">
                                 <TableCell className="px-6 py-4">
                                    <Badge variant="outline" className="text-[9px] font-black border-primary/20 text-primary bg-primary/5 h-6 px-2 uppercase tracking-tighter">
                                       {file.type === "LINK" ? "LINK" : (file.mimeType?.split("/")[1]?.toUpperCase() || "FILE")}
                                    </Badge>
                                 </TableCell>
                                 <TableCell className="px-6 py-4">
                                    <div className="flex flex-col">
                                       <span className="text-[13px] font-bold text-gray-700 truncate block max-w-[300px]">
                                          {file.name}
                                       </span>
                                       {file.type === "FILE" && typeof file.size === "number" && (
                                          <span className="text-[10px] text-gray-400 font-bold font-mono">
                                             {(file.size / 1024 / 1024).toFixed(2)} MB
                                          </span>
                                       )}
                                    </div>
                                 </TableCell>
                                 <TableCell className="px-6 py-4 text-[12px] text-gray-500 font-medium whitespace-nowrap">
                                    {formatDate(file.createdAt)}
                                 </TableCell>
                                 <TableCell className="px-6 py-4 text-[12px] text-gray-700 font-bold truncate">
                                    {file.uploadedBy?.name || "System"}
                                 </TableCell>
                                 <TableCell className="px-6 py-4">
                                    <div className="flex items-center justify-end gap-1">
                                       {file.type === "LINK" ? (
                                          <a href={file.url} target="_blank" rel="noreferrer"
                                          className="h-8 w-8 flex items-center justify-center text-gray-400 hover:text-primary hover:bg-primary/5 rounded-md transition-all">
                                          <ExternalLink size={14} />
                                          </a>
                                       ) : (
                                          <>
                                          <a href={getAttachmentUrl(file.id)} target="_blank" rel="noreferrer"
                                             className="h-8 w-8 flex items-center justify-center text-gray-400 hover:text-primary hover:bg-primary/5 rounded-md transition-all">
                                             <Eye size={14} />
                                          </a>
                                          <a href={getAttachmentUrl(file.id, true)} download={file.name}
                                             className="h-8 w-8 flex items-center justify-center text-gray-400 hover:text-primary hover:bg-primary/5 rounded-md transition-all">
                                             <Download size={14} />
                                          </a>
                                          </>
                                       )}
                                       <button 
                                          onClick={() => handleDeleteResource(file.id)}
                                          className="h-8 w-8 flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-all"
                                       >
                                          <Trash2 size={14} />
                                       </button>
                                    </div>
                                 </TableCell>
                               </TableRow>
                             ));
                           })()}
                           </TableBody>
                        </Table>
                     </div>
                  </section>
               </TabsContent>

               <TabsContent value="attendance" className="pt-4 border-none outline-none">
                  <AttendanceSection 
                     activityId={activityId!} 
                     records={attendanceRecords || []} 
                     project={project}
                     onAttendanceDirtyChange={setAttendanceDirty}
                     discardAttendanceDraftRef={discardAttendanceDraftRef}
                  />
               </TabsContent>

               <TabsContent value="results" className="pt-4 border-none outline-none">
                  {/* Results Implementation */}
                  <ResultsSection activity={activity} project={project} attendanceRecords={attendanceRecords || []} />
               </TabsContent>
            </Tabs>
        </main>
      </div>

      <Dialog open={isLinkOpen} onOpenChange={setIsLinkOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl p-0 overflow-hidden border-none shadow-2xl">
          <DialogHeader className="px-8 py-6 bg-primary/5 border-b border-primary/10">
            <DialogTitle className="text-[20px] font-light text-primary flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Globe size={20} />
              </div>
              Add external link
            </DialogTitle>
          </DialogHeader>
          <div className="p-8 space-y-6">
             <div className="space-y-2">
                <Label className="text-[10px] uppercase tracking-widest font-bold text-gray-400 ml-1">Label</Label>
                <Input 
                  value={linkLabel}
                  onChange={(e) => setLinkLabel(e.target.value)}
                  className="h-12 border-gray-100 bg-gray-50/50 rounded-xl focus:bg-white transition-all text-[14px]"
                  placeholder="e.g. Project Website" 
                />
             </div>
             <div className="space-y-2">
                <Label className="text-[10px] uppercase tracking-widest font-bold text-gray-400 ml-1">URL</Label>
                <Input 
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  className="h-12 border-gray-100 bg-gray-50/50 rounded-xl focus:bg-white transition-all text-[14px]"
                  placeholder="https://..." 
                />
             </div>
             <div className="flex justify-end gap-3 pt-4">
                <Button variant="ghost" onClick={() => setIsLinkOpen(false)} className="rounded-xl px-8 h-12 text-gray-600 !font-black text-[14px]">Cancel</Button>
                <Button 
                  onClick={handleSaveLink} 
                  disabled={createLink.isPending}
                  className="rounded-xl px-10 h-12 bg-primary hover:bg-primary/90 text-white !font-black text-[14px] shadow-lg shadow-primary/20"
                >
                  {createLink.isPending ? <Loader2 className="animate-spin" size={20} /> : "Save Link"}
                </Button>
             </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Upload Dialog */}
      <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl p-0 overflow-hidden border-none shadow-2xl">
          <DialogHeader className="px-8 py-6 bg-primary/5 border-b border-primary/10">
            <DialogTitle className="text-[20px] font-light text-primary flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Upload size={20} />
              </div>
              Upload resource
            </DialogTitle>
          </DialogHeader>
          <div className="p-8 space-y-6">
             <div className="space-y-2">
                <Label className="text-[10px] uppercase tracking-widest font-bold text-gray-400 ml-1">Document Title (Optional)</Label>
                <Input 
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  className="h-12 border-gray-200 bg-white rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all text-[14px] shadow-sm"
                  placeholder="e.g. Event Report - Q1" 
                />
             </div>

             <div 
               onClick={() => fileInputRef.current?.click()}
               className={cn(
                 "border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all",
                 selectedFile ? "border-primary bg-primary/5" : "border-gray-100 hover:border-primary/40 hover:bg-gray-50"
               )}
             >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  className="hidden" 
                />
                {selectedFile ? (
                  <div className="space-y-2">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary mx-auto">
                       <Upload size={24} />
                    </div>
                    <p className="text-[14px] font-bold text-gray-700 truncate max-w-[200px] mx-auto">{selectedFile.name}</p>
                    <p className="text-[11px] text-gray-400">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload className="mx-auto text-gray-300" size={32} />
                    <p className="text-[14px] font-medium text-gray-500">Click to select a file</p>
                    <p className="text-[11px] text-gray-400 uppercase tracking-widest font-bold">Max 30MB</p>
                  </div>
                )}
             </div>
             <div className="flex justify-end gap-3 pt-4">
                <Button variant="ghost" onClick={() => setIsUploadOpen(false)} className="rounded-xl px-8 h-12 text-gray-600 !font-black text-[14px]">Cancel</Button>
                <Button 
                  onClick={onUploadClick} 
                  disabled={!selectedFile || uploadFile.isPending}
                  className="rounded-xl px-10 h-12 bg-primary hover:bg-primary/90 text-white !font-black text-[14px] shadow-lg shadow-primary/20"
                >
                  {uploadFile.isPending ? <Loader2 className="animate-spin" size={20} /> : "Upload File"}
                </Button>
             </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Work Plan Drawer */}
      <Sheet open={isWorkPlanOpen} onOpenChange={setIsWorkPlanOpen}>
        <SheetContent className="sm:max-w-[500px] p-0 border-l-0 shadow-2xl flex flex-col h-full bg-white">
          <SheetHeader className="p-8 bg-primary text-white flex-row items-center gap-4 space-y-0 text-left shrink-0">
             <SheetTitle className="text-3xl font-medium tracking-tight text-white">Edit work plan</SheetTitle>
          </SheetHeader>
          
          <div className="flex-1 overflow-y-auto p-12 space-y-10">
             <div className="space-y-6">
                <Label className="text-[13px] font-black text-gray-800 uppercase tracking-wide">
                  {workPlanType === "planned" ? "Planned timeline" : "Actual timeline"}
                </Label>
                
                <div className="space-y-6">
                   <div className="grid grid-cols-[1fr_1fr_40px] gap-4">
                      <Label className="text-[11px] font-black text-gray-800">Start date *</Label>
                      <Label className="text-[11px] font-black text-gray-800">End date *</Label>
                      <div />
                   </div>

                   {dateRanges.map((range, idx) => (
                      <div key={idx} className="grid grid-cols-[1fr_1fr_40px] gap-4 items-center animate-in fade-in slide-in-from-top-1">
                        <Input 
                          type="date" 
                          value={range.startDate}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                             const newRanges = [...dateRanges];
                             newRanges[idx].startDate = e.target.value;
                             setDateRanges(newRanges);
                          }}
                          className="border-0 border-b border-dashed border-cyan-400 rounded-none px-0 h-10 shadow-none focus-visible:ring-0 text-[13px] font-medium text-cyan-600"
                        />
                        <Input 
                          type="date"
                          value={range.endDate}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                            const newRanges = [...dateRanges];
                            newRanges[idx].endDate = e.target.value;
                            setDateRanges(newRanges);
                          }}
                          className="border-0 border-b border-dashed border-cyan-400 rounded-none px-0 h-10 shadow-none focus-visible:ring-0 text-[13px] font-medium text-cyan-600"
                        />
                        <button 
                          onClick={() => setDateRanges(dateRanges.filter((_, i) => i !== idx))}
                          className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                        >
                           <Trash2 size={16} />
                        </button>
                      </div>
                   ))}

                   {dateRanges.length === 0 && (
                      <div className="text-gray-400 italic text-[13px] py-2">No dates</div>
                   )}

                   <div className="pt-2">
                      <Button 
                        onClick={() => setDateRanges([...dateRanges, { startDate: "", endDate: "" }])}
                        variant="outline" 
                        className="h-11 px-6 rounded-full border-2 border-cyan-400/30 text-primary !font-black text-[12px] hover:bg-primary/5 uppercase tracking-widest gap-2 shadow-sm"
                      >
                         Add Dates <Plus size={18} strokeWidth={3} />
                      </Button>
                   </div>
                </div>
             </div>
          </div>

          <div className="p-8 border-t border-gray-100 flex justify-center sticky bottom-0 bg-white z-10 shrink-0">
             <Button 
               onClick={handleSaveTimeline}
               className="h-12 px-14 rounded-full border-2 border-cyan-400/30 text-primary bg-white hover:bg-primary/5 !font-black uppercase tracking-widest text-[13px] shadow-sm"
             >
                Save
             </Button>
          </div>
        </SheetContent>
      </Sheet>
      <LogframeCommentDrawer 
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        nodeId={activity.id}
        nodeTitle={activity.title}
      />
      <AddNodeDrawer
        isOpen={isEditDrawerOpen}
        onClose={() => setIsEditDrawerOpen(false)}
        projectId={id!}
        node={activity}
      />
    </div>
  );
}

function cloneAttendanceRows(rows: any[] | null | undefined) {
   if (!rows?.length) return [];
   return rows.map((r) => ({ ...r }));
}

function AttendanceSection({
   activityId,
   records,
   project,
   onAttendanceDirtyChange,
   discardAttendanceDraftRef,
}: {
   activityId: string;
   records: any[];
   project: any;
   onAttendanceDirtyChange: (dirty: boolean) => void;
   discardAttendanceDraftRef: MutableRefObject<(() => void) | null>;
}) {
   const { toast } = useToast();
   const saveRecords = useSaveAttendanceRecords();
   const uploadFile = useUploadFile();
   const fileInputRef = useRef<HTMLInputElement>(null);
   const scanInputRef = useRef<HTMLInputElement>(null);
   const latestActivityIdRef = useRef(activityId);
   latestActivityIdRef.current = activityId;
   const saveInFlightRef = useRef(false);

   /** One attendance save at a time; ignore result if user navigated to another activity. */
   const saveAttendanceLocked = useCallback(
      async (payload: AttendanceRecord[], startedForActivityId: string) => {
         if (saveInFlightRef.current) {
            toast({
               variant: "destructive",
               title: "Save in progress",
               description: "Please wait for the current save to finish before starting another.",
            });
            return null;
         }
         saveInFlightRef.current = true;
         try {
            const saved = await saveRecords.mutateAsync({
               nodeId: startedForActivityId,
               records: payload as any,
            });
            if (latestActivityIdRef.current !== startedForActivityId) {
               return null;
            }
            return saved as AttendanceRecord[];
         } finally {
            saveInFlightRef.current = false;
         }
      },
      [saveRecords, toast],
   );

   const organizations = project?.metadata?.projectLists?.find((l: any) =>
      l.title.toLowerCase().includes("organization") || l.title.toLowerCase().includes("partner")
   )?.items || [];

   const [draft, setDraft] = useState<any[]>(() => cloneAttendanceRows(records));
   const [dirty, setDirty] = useState(false);
   const draftRef = useRef(draft);

   useEffect(() => {
      draftRef.current = draft;
   }, [draft]);

   useEffect(() => {
      onAttendanceDirtyChange(dirty);
   }, [dirty, onAttendanceDirtyChange]);

   useEffect(() => {
      setDirty(false);
   }, [activityId]);

   useEffect(() => {
      if (!dirty) setDraft(cloneAttendanceRows(records));
   }, [records, dirty]);

   const discardDraft = useCallback(() => {
      setDraft(cloneAttendanceRows(records));
      setDirty(false);
   }, [records]);

   useEffect(() => {
      discardAttendanceDraftRef.current = discardDraft;
      return () => {
         discardAttendanceDraftRef.current = null;
      };
   }, [discardAttendanceDraftRef, discardDraft]);

   const stripRowForSave = (r: any, index: number) => ({
      no: index + 1,
      name: r.name,
      gender: r.gender,
      age: r.age,
      disabilityStatus: r.disabilityStatus,
      organization: r.organization,
      responsibility: r.responsibility,
      email: r.email,
      phone: r.phone,
      signature: r.signature,
      remark: r.remark,
   });

   const handleSaveAttendance = async () => {
      try {
         const payload = draft.map((r, i) => stripRowForSave(r, i));
         const saved = await saveAttendanceLocked(payload as AttendanceRecord[], activityId);
         if (!saved) return;
         setDraft(cloneAttendanceRows(saved as any[]));
         setDirty(false);
         toast({
            title: "Attendance saved",
            description: `${payload.length} participant row(s) saved to the server.`,
         });
      } catch (err) {
         toast({
            variant: "destructive",
            title: "Save failed",
            description: getApiErrorMessage(err, "Could not save attendance."),
         });
      }
   };

   const updateDraftField = (index: number, field: string, value: any) => {
      setDraft((prev) => {
         const next = [...prev];
         next[index] = { ...next[index], [field]: value };
         return next;
      });
      setDirty(true);
   };

   const handleAddParticipant = async () => {
      try {
         const prev = draftRef.current;
         const newRecord = {
            no: prev.length + 1,
            name: "New Participant",
            gender: "Male",
            age: 25,
            disabilityStatus: "None",
            organization: organizations[0] || "",
            responsibility: "",
            email: "",
            phone: "",
            signature: undefined,
            remark: undefined,
         };
         const merged = [...prev, newRecord];
         const payload = merged.map((r, i) => stripRowForSave(r, i));
         const saved = await saveAttendanceLocked(payload as AttendanceRecord[], activityId);
         if (!saved) return;
         setDraft(cloneAttendanceRows(saved as any[]));
         setDirty(false);
         toast({
            title: "Participant added",
            description: "The new row was saved to the server.",
         });
      } catch (err) {
         toast({
            variant: "destructive",
            title: "Could not add participant",
            description: getApiErrorMessage(err, "Save failed."),
         });
      }
   };

   const handleDelete = async (idx: number) => {
      if (saveRecords.isPending) return;
      if (!confirm("Remove this participant from the server? This cannot be undone.")) return;
      try {
         const prev = draftRef.current;
         const filtered = prev.filter((_, i) => i !== idx);
         const payload = filtered.map((r, i) => stripRowForSave(r, i));
         const saved = await saveAttendanceLocked(payload as AttendanceRecord[], activityId);
         if (!saved) return;
         setDraft(cloneAttendanceRows(saved as any[]));
         setDirty(false);
         toast({
            title: "Participant removed",
            description: "That row was deleted on the server.",
         });
      } catch (err) {
         toast({
            variant: "destructive",
            title: "Delete failed",
            description: getApiErrorMessage(err, "Could not delete the participant."),
         });
      }
   };

   const handleBulkUpload = () => {
      fileInputRef.current?.click();
   };

   const handleScanUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
         await uploadFile.mutateAsync({
            file,
            projectId: project?.id,
            nodeId: activityId,
            title: "Attendance Doc",
         });
         toast({
            title: "Attachment added",
            description: "Scanned document was attached to this activity.",
         });
      } catch (err) {
         toast({
            variant: "destructive",
            title: "Upload failed",
            description: getApiErrorMessage(err, "Could not attach the file."),
         });
      } finally {
         e.target.value = "";
      }
   };

   return (
      <div className="space-y-6 animate-in fade-in duration-500">
         <div className="flex flex-col gap-6 border-b border-gray-100 pb-6 xl:flex-row xl:items-start xl:justify-between xl:gap-10">
            <div className="min-w-0 max-w-3xl flex-1">
               <h2 className="text-[24px] font-light text-primary/60 tracking-tight">Participant Attendance</h2>
               <p className="text-[12px] text-gray-400 font-medium mt-1">
                  {dirty ? (
                     <>
                        <span className="font-bold text-amber-700">You have unsaved edits.</span> Table shows your working copy ({draft.length} row
                        {draft.length === 1 ? "" : "s"}). Click <span className="font-bold text-gray-700">Save changes</span> to write them to the server, or Discard to reload from the last saved list.
                     </>
                  ) : (
                     <>
                        Total {draft.length} participant row{draft.length === 1 ? "" : "s"} on the server. Bulk upload saves new rows immediately. Use .xlsx, .xls, or .csv with a header row (Name, Gender, Age, …). Editing cells below stays local until you click Save changes.
                     </>
                  )}
               </p>
            </div>
            <div className="flex w-full min-w-0 shrink-0 justify-start xl:w-auto xl:justify-end">
               <div className="inline-flex max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto rounded-xl border border-gray-200 bg-white p-1.5 shadow-sm [scrollbar-width:thin]">
               <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" 
                  onChange={async (e) => {
                     const file = e.target.files?.[0];
                     if (!file) return;

                     const reset = () => {
                        e.target.value = "";
                     };

                     if (saveRecords.isPending) {
                        toast({
                           variant: "destructive",
                           title: "Save in progress",
                           description: "Wait for the current save to finish, then try the import again.",
                        });
                        reset();
                        return;
                     }

                     const startedForActivity = activityId;
                     const lower = file.name.toLowerCase();
                     const isCsv = lower.endsWith(".csv");
                     const isExcel = lower.endsWith(".xlsx") || lower.endsWith(".xls");
                     if (!isCsv && !isExcel) {
                        toast({
                           variant: "destructive",
                           title: "Unsupported file",
                           description: "Upload a CSV (.csv) or Excel workbook (.xlsx or .xls). The first sheet must start with the header row.",
                        });
                        reset();
                        return;
                     }

                     const reader = new FileReader();
                     reader.onload = () => {
                        void (async () => {
                           try {
                              const buf = reader.result as ArrayBuffer;
                              const parsed = isExcel
                                 ? parseAttendanceExcelBuffer(buf)
                                 : parseAttendanceCsvText(decodeTextWithBom(buf));

                              if (!parsed.ok) {
                                 toast({
                                    variant: "destructive",
                                    title:
                                       parsed.reason === "empty"
                                          ? "Empty file"
                                          : parsed.reason === "no_header"
                                            ? "Missing header row"
                                            : "No participant rows",
                                    description: parsed.message,
                                 });
                                 return;
                              }

                              const stripForApi = (r: any) => ({
                                 no: 0,
                                 name: r.name,
                                 gender: r.gender,
                                 age: r.age,
                                 disabilityStatus: r.disabilityStatus,
                                 organization: r.organization,
                                 responsibility: r.responsibility,
                                 email: r.email,
                                 phone: r.phone,
                                 signature: r.signature,
                                 remark: r.remark,
                              });

                              const base = draftRef.current;
                              const prevStripped = base.map(stripForApi);
                              const imported = parsed.rows.map(stripForApi);
                              const merged = [...prevStripped, ...imported].map((r, i) => ({
                                 ...r,
                                 no: i + 1,
                              }));
                              const payload = merged.map((r, i) => stripRowForSave(r, i));
                              const saved = await saveAttendanceLocked(payload as AttendanceRecord[], startedForActivity);
                              if (!saved) return;
                              setDraft(cloneAttendanceRows(saved as any[]));
                              setDirty(false);
                              toast({
                                 title: "Import complete",
                                 description: `Saved ${imported.length} row(s) from the file. Total participants: ${saved.length}.`,
                              });
                           } catch (err) {
                              toast({
                                 variant: "destructive",
                                 title: "Import failed",
                                 description: getApiErrorMessage(
                                    err,
                                    "Could not process or save the file."
                                 ),
                              });
                           } finally {
                              reset();
                           }
                        })();
                     };
                     reader.onerror = () => {
                        toast({
                           variant: "destructive",
                           title: "Read error",
                           description: "Could not read the selected file.",
                        });
                        reset();
                     };
                     reader.readAsArrayBuffer(file);
                  }} 
               />
               <input 
                  type="file" 
                  ref={scanInputRef} 
                  className="hidden" 
                  accept=".pdf,image/*" 
                  onChange={handleScanUpload} 
               />
               <Button
                  type="button"
                  onClick={downloadAttendanceExcelTemplate}
                  variant="outline"
                  className="h-11 shrink-0 rounded-lg border-2 border-primary bg-white px-5 text-primary shadow-sm transition-all hover:bg-primary/10 !font-black text-[13px] uppercase tracking-wide"
               >
                  <Download size={18} className="mr-2 shrink-0" strokeWidth={2.5} /> Excel template
               </Button>
               <Button 
                  type="button"
                  onClick={() => scanInputRef.current?.click()}
                  variant="outline" 
                  className="h-11 shrink-0 rounded-lg border-2 border-primary/35 bg-white px-5 text-primary !font-black shadow-sm transition-all hover:border-primary hover:bg-primary/5 text-[13px] flex items-center gap-2"
               >
                  <Upload size={18} strokeWidth={2.5} /> Attach Scan
               </Button>
               <Button type="button" onClick={handleBulkUpload} variant="outline" className="h-11 shrink-0 rounded-lg border-2 border-primary px-5 text-primary !font-black shadow-sm transition-all hover:bg-primary/5 text-[13px]">
                  <Upload size={18} className="mr-2 shrink-0" strokeWidth={2.5} /> Bulk Upload
               </Button>
               <Button type="button" onClick={handleAddParticipant} className="h-11 shrink-0 rounded-lg border-2 border-transparent px-7 bg-primary text-white !font-black shadow-md shadow-primary/20 transition-all hover:bg-primary/90 text-[13px]">
                  <Plus size={18} className="mr-2 shrink-0" strokeWidth={2.5} /> Add Participant
               </Button>
               </div>
            </div>
         </div>

         {dirty && (
            <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
               <p className="text-[13px] font-bold text-amber-950">
                  Unsaved attendance changes — save now or discard to reload the last saved list.
               </p>
               <div className="flex flex-wrap items-center gap-2">
                  <Button
                     type="button"
                     variant="outline"
                     className="!font-black"
                     onClick={discardDraft}
                  >
                     Discard
                  </Button>
                  <Button
                     type="button"
                     className="!font-black"
                     onClick={handleSaveAttendance}
                     disabled={saveRecords.isPending}
                  >
                     {saveRecords.isPending ? (
                        <>
                           <Loader2 className="mr-2 animate-spin" size={16} />
                           Saving…
                        </>
                     ) : (
                        "Save changes"
                     )}
                  </Button>
               </div>
            </div>
         )}

         <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
            <Table>
               <TableHeader>
                  <TableRow className="bg-gray-50/50">
                     <TableHead className="w-12 text-center text-[10px] uppercase font-bold text-gray-400">No</TableHead>
                     <TableHead className="text-[10px] uppercase font-bold text-gray-400">Name</TableHead>
                     <TableHead className="text-[10px] uppercase font-bold text-gray-400">Gender</TableHead>
                     <TableHead className="text-[10px] uppercase font-bold text-gray-400">Age</TableHead>
                     <TableHead className="text-[10px] uppercase font-bold text-gray-400">Organization</TableHead>
                     <TableHead className="text-[10px] uppercase font-bold text-gray-400">Disability</TableHead>
                     <TableHead className="text-[10px] uppercase font-bold text-gray-400">Responsibility</TableHead>
                     <TableHead className="text-[10px] uppercase font-bold text-gray-400">Contact</TableHead>
                     <TableHead className="w-20"></TableHead>
                  </TableRow>
               </TableHeader>
               <TableBody>
                  {draft.map((record: any, idx: number) => (
                     <TableRow key={record.id ?? `row-${idx}`} className="group hover:bg-gray-50/30 transition-colors">
                        <TableCell className="text-center font-bold text-gray-400 text-[12px]">{record.no}</TableCell>
                        <TableCell>
                           <Input 
                              value={record.name} 
                              onChange={(e) => updateDraftField(idx, "name", e.target.value)}
                              className="min-w-[11rem] border-transparent bg-transparent hover:border-gray-200 focus:bg-white h-8 text-[13px] font-medium"
                           />
                        </TableCell>
                        <TableCell>
                           <select 
                              value={record.gender} 
                              onChange={(e) => updateDraftField(idx, "gender", e.target.value)}
                              className="bg-transparent text-[13px] font-medium outline-none cursor-pointer"
                           >
                              <option value="Male">Male</option>
                              <option value="Female">Female</option>
                           </select>
                        </TableCell>
                        <TableCell>
                           <Input 
                              type="number"
                              value={record.age} 
                              onChange={(e) => updateDraftField(idx, "age", Number(e.target.value))}
                              className="border-transparent bg-transparent hover:border-gray-200 focus:bg-white h-8 w-16 text-[13px] font-medium"
                           />
                        </TableCell>
                        <TableCell>
                           {organizations.length > 0 ? (
                              <select 
                                 value={record.organization} 
                                 onChange={(e) => updateDraftField(idx, "organization", e.target.value)}
                                 className="bg-transparent text-[13px] font-medium outline-none cursor-pointer w-full"
                              >
                                 <option value="">Select Organization</option>
                                 {organizations.map((org: string) => (
                                    <option key={org} value={org}>{org}</option>
                                 ))}
                              </select>
                           ) : (
                              <Input 
                                 value={record.organization} 
                                 onChange={(e) => updateDraftField(idx, "organization", e.target.value)}
                                 className="border-transparent bg-transparent hover:border-gray-200 focus:bg-white h-8 text-[13px]"
                                 placeholder="Organization"
                              />
                           )}
                        </TableCell>
                        <TableCell>
                           <select 
                              value={record.disabilityStatus} 
                              onChange={(e) => updateDraftField(idx, "disabilityStatus", e.target.value)}
                              className="bg-transparent text-[13px] font-medium outline-none cursor-pointer"
                           >
                              <option value="None">None</option>
                              <option value="Visual">Visual</option>
                              <option value="Mental">Mental</option>
                              <option value="Physical">Physical</option>
                              <option value="Hearing">Hearing</option>
                              <option value="Speech/Other">Speech/Other</option>
                           </select>
                        </TableCell>
                        <TableCell>
                           <Input 
                              value={record.responsibility} 
                              onChange={(e) => updateDraftField(idx, "responsibility", e.target.value)}
                              className="border-transparent bg-transparent hover:border-gray-200 focus:bg-white h-8 text-[13px]"
                              placeholder="e.g. Trainee"
                           />
                        </TableCell>
                        <TableCell>
                           <div className="space-y-1">
                              <Input 
                                 value={record.email} 
                                 onChange={(e) => updateDraftField(idx, "email", e.target.value)}
                                 className="border-transparent bg-transparent hover:border-gray-200 focus:bg-white h-7 text-[11px]"
                                 placeholder="Email"
                              />
                              <Input 
                                 value={record.phone} 
                                 onChange={(e) => updateDraftField(idx, "phone", e.target.value)}
                                 className="border-transparent bg-transparent hover:border-gray-200 focus:bg-white h-7 text-[11px]"
                                 placeholder="Phone"
                              />
                           </div>
                        </TableCell>
                        <TableCell>
                           <div className="flex items-center justify-end">
                              <button 
                                 type="button"
                                 onClick={() => handleDelete(idx)}
                                 className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                 title="Delete participant (saved immediately)"
                              >
                                 <Trash2 size={14} />
                              </button>
                           </div>
                        </TableCell>
                     </TableRow>
                  ))}
                  {draft.length === 0 && (
                     <TableRow>
                        <TableCell colSpan={8} className="p-32 text-center">
                           <div className="flex flex-col items-center gap-3">
                              <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center text-gray-300">
                                 <Users size={24} />
                              </div>
                              <p className="text-gray-400 italic text-[14px]">No participants in the table yet.</p>
                              <Button type="button" onClick={handleAddParticipant} disabled={saveRecords.isPending} variant="link" className="text-primary !font-black text-[15px] h-auto py-2">
                                 Add the first participant
                              </Button>
                           </div>
                        </TableCell>
                     </TableRow>
                  )}
               </TableBody>
            </Table>
         </div>

         {/* Attendance Sheet Attachment Section — moved to top */}
      </div>
   );
}

function ResultsSection({ activity, project, attendanceRecords }: { activity: any, project: any, attendanceRecords: any[] }) {
   const updateNode = useUpdateLogframeNode();
   const [actualValue, setActualValue] = useState(activity.actualValue || 0);

   useEffect(() => {
      setActualValue(activity.actualValue || 0);
   }, [activity.actualValue]);
   const [disaggregationValues, setDisaggregationValues] = useState<Record<string, number>>({});
   const [validationErrors, setValidationErrors] = useState<{
      gender: boolean;
      age: boolean;
      disability: boolean;
      org: boolean;
   }>({ gender: false, age: false, disability: false, org: false });

   useEffect(() => {
      if (activity.disaggregations && activity.disaggregations.length > 0) {
         const initialValues: Record<string, number> = {};
          activity.disaggregations.forEach((d: any) => {
             const type = d.type.toLowerCase();
             const category = d.category.toLowerCase();
             const val = Number(d.value);
             if (type === "gender") {
                initialValues[`gender-${category}`] = val;
             } else if (type === "age") {
                const key = (category.includes("under") || category.includes("<")) ? "under30" : "above30";
                initialValues[`age-${key}`] = val;
             } else if (type === "disability") {
                const key = category === "none" || category.startsWith("none (")
                  ? "none (no disability)"
                  : category;
                initialValues[`disability-${key}`] = val;
             } else if (type === "organization") {
                initialValues[`org-${d.category}`] = val;
             }
          });
         setDisaggregationValues(initialValues);
      }
   }, [activity.disaggregations]);
   
   const organizations: string[] = (project?.metadata?.projectLists?.find((l: { title: string; items?: unknown }) =>
      l.title.toLowerCase().includes("organization") || l.title.toLowerCase().includes("partner")
   )?.items as string[] | undefined) ?? [];

   const disabilityTypes = ["Visual", "Mental", "Physical", "Hearing", "Speech/Other", "None (No disability)"];

   const genderSum = (disaggregationValues["gender-male"] || 0) + (disaggregationValues["gender-female"] || 0);
   const ageSum = (disaggregationValues["age-under30"] || 0) + (disaggregationValues["age-above30"] || 0);
   const disabilitySum = disabilityTypes.reduce(
      (sum: number, type: string) => sum + (disaggregationValues[`disability-${type.toLowerCase()}`] || 0),
      0
   );
   const orgSum = organizations.reduce(
      (sum: number, org: string) => sum + (disaggregationValues[`org-${org}`] || 0),
      0
   );

   // Attendance data for pulling
   const attendanceCount = attendanceRecords.length;
   const attendanceByOrg = (org: string) => attendanceRecords.filter((r: any) => r.organization === org).length;
   const attendanceByGender = (gender: string) => attendanceRecords.filter((r: any) => r.gender === gender).length;
   const attendanceByAge = (type: string) => {
      if (type === "under30") return attendanceRecords.filter((r: any) => r.age < 30).length;
      return attendanceRecords.filter((r: any) => r.age >= 30).length;
   };
   const attendanceByDisability = (type: string) => {
      if (type === "None (No disability)") {
         return attendanceRecords.filter((r: any) => {
            const d = (r.disabilityStatus ?? "").trim().toLowerCase();
            return d === "none" || d.startsWith("none (");
         }).length;
      }
      return attendanceRecords.filter((r: any) => r.disabilityStatus === type).length;
   };

   const handleSave = async () => {
      try {
         await updateNode.mutateAsync({
            id: activity.id,
            actualValue: actualValue,
            projectId: activity.projectId
         });
      } catch (err) {
         console.error("Failed to save results", err);
      }
   };

   const saveDisaggregations = useSaveDisaggregations();

   const buildDisaggregationPayload = (values: Record<string, number>) => {
      const data: Array<{ type: string; category: string; value: number }> = [];
      data.push({ type: "GENDER", category: "Male", value: values["gender-male"] || 0 });
      data.push({ type: "GENDER", category: "Female", value: values["gender-female"] || 0 });
      data.push({ type: "AGE", category: "Under 30", value: values["age-under30"] || 0 });
      data.push({ type: "AGE", category: "30 and Above", value: values["age-above30"] || 0 });
      disabilityTypes.forEach(type => {
         const category = type === "None (No disability)" ? "None" : type;
         data.push({ type: "DISABILITY", category, value: values[`disability-${type.toLowerCase()}`] || 0 });
      });
      Object.keys(values).filter(k => k.startsWith("org-")).forEach(key => {
         data.push({ type: "ORGANIZATION", category: key.replace("org-", ""), value: values[key] || 0 });
      });
      return data;
   };

   const persistDisaggregations = async (values: Record<string, number>) => {
      await saveDisaggregations.mutateAsync({
         nodeId: activity.id,
         disaggregations: buildDisaggregationPayload(values),
      });
   };

   const handleUpdateDisaggregations = async () => {
      try {
         await persistDisaggregations(disaggregationValues);
      } catch (err) {
         console.error("Failed to save disaggregations", err);
      }
   };

   const handlePullAttendance = (category: 'gender' | 'age' | 'disability' | 'org') => {
      const newValues = { ...disaggregationValues };
      if (category === 'gender') {
         newValues["gender-male"] = attendanceByGender("Male");
         newValues["gender-female"] = attendanceByGender("Female");
      } else if (category === 'age') {
         newValues["age-under30"] = attendanceByAge("under30");
         newValues["age-above30"] = attendanceByAge("above30");
      } else if (category === 'disability') {
         disabilityTypes.forEach(type => {
            newValues[`disability-${type.toLowerCase()}`] = attendanceByDisability(type);
         });
      } else if (category === 'org') {
         organizations.forEach((org: string) => {
            newValues[`org-${org}`] = attendanceByOrg(org);
         });
      }
      setDisaggregationValues(newValues);
   };

   const variance = actualValue - (activity.targetValue || 0);

   const updateDisaggregation = (key: string, value: number) => {
      setDisaggregationValues(prev => {
         const newValues = { ...prev, [key]: value };
         
         // Calculate new sums
         const newGenderSum = (newValues["gender-male"] || 0) + (newValues["gender-female"] || 0);
         const newAgeSum = (newValues["age-under30"] || 0) + (newValues["age-above30"] || 0);
         const newDisabilitySum = disabilityTypes.reduce((sum, type) => 
            sum + (newValues[`disability-${type.toLowerCase()}`] || 0), 0);
         const newOrgSum = Object.keys(newValues)
            .filter(k => k.startsWith("org-"))
            .reduce((sum, k) => sum + (newValues[k] || 0), 0);
         
         // Update validation errors
         setValidationErrors({
            gender: newGenderSum > actualValue,
            age: newAgeSum > actualValue,
            disability: newDisabilitySum > actualValue,
            org: newOrgSum > actualValue
         });
         
         return newValues;
      });
   };

   // Check if any validation errors exist
   const hasValidationErrors = Object.values(validationErrors).some(error => error);

   return (
      <div className="space-y-6 animate-fade-in">
         {/* Performance Card */}
         <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-50">
               <h3 className="text-[16px] font-bold text-gray-700">Activity Performance</h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-stretch">
               <div className="lg:col-span-2 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-1">
                        <Label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Unit</Label>
                        <div className="text-[14px] font-bold text-gray-700">{activity.unit || "NUMBER"}</div>
                     </div>
                     <div className="space-y-1">
                        <Label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Target</Label>
                        <div className="text-[20px] font-black text-gray-800">{activity.targetValue || 0}</div>
                     </div>
                  </div>
                  <div className="space-y-2">
                     <Label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Actual Value</Label>
                     <div className="flex gap-2">
                        <Input 
                           type="number" 
                           value={actualValue} 
                           onChange={e => {
                              const newValue = Number(e.target.value);
                              setActualValue(newValue);
                              // Re-validate all categories with new total
                              setValidationErrors({
                                 gender: genderSum > newValue,
                                 age: ageSum > newValue,
                                 disability: disabilitySum > newValue,
                                 org: orgSum > newValue
                              });
                           }} 
                           className="text-[20px] font-black text-primary h-12 border-primary/20 focus:border-primary bg-primary/5"
                        />
                        <Button 
                           type="button"
                           onClick={handleSave} 
                           className="h-12 min-w-[5.5rem] px-8 bg-primary text-white !font-black rounded-xl text-[14px] shadow-md active:scale-95 transition-all" 
                           disabled={updateNode.isPending}
                        >
                           {updateNode.isPending ? <Loader2 className="animate-spin" size={20} /> : (updateNode.isSuccess ? "Saved!" : "Save")}
                        </Button>
                     </div>
                     <div className={cn(
                        "flex items-center gap-2 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider transition-all",
                        variance >= 0 ? "text-green-600 bg-green-50" : "text-red-600 bg-red-50"
                     )}>
                        <span>Variance: {variance > 0 ? `+${variance}` : variance}</span>
                        {variance < 0 && <AlertCircle size={8} className="animate-pulse" />}
                     </div>
                  </div>
               </div>

               <div className="flex flex-col items-center justify-center p-4 bg-gray-50/50 rounded-2xl border border-gray-100 shadow-sm">
                  <div className="relative w-24 h-24">
                     <svg className="w-full h-full transform -rotate-90">
                        <circle cx="48" cy="48" r="42" stroke="#f1f5f9" strokeWidth="8" fill="transparent" />
                        <circle 
                           cx="48" cy="48" r="42" stroke="currentColor" strokeWidth="8" fill="transparent" 
                           strokeDasharray={263.8} 
                           strokeDashoffset={263.8 - (263.8 * Math.min(100, ((actualValue / activity.targetValue) * 100) || 0)) / 100}
                           className="text-primary transition-all duration-1000 ease-out"
                        />
                     </svg>
                     <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-[18px] font-black text-gray-800 leading-none">
                           {activity.targetValue > 0 ? Math.round((actualValue / activity.targetValue) * 100) : 0}%
                        </span>
                        <span className="text-[8px] font-bold text-gray-400 uppercase mt-1">Progress</span>
                     </div>
                  </div>
               </div>

               <div className="flex flex-col p-4 bg-gray-50/50 rounded-2xl border border-gray-100 space-y-3 shadow-inner">
                  <Label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100 pb-2 flex items-center justify-between">
                     Integrity Summary
                     <Badge variant="outline" className="text-[9px] font-black border-primary/20 text-primary bg-white h-5 px-2">VALIDATION</Badge>
                  </Label>
                     <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                           <span className="text-[11px] font-medium text-gray-500">Target Value</span>
                           <span className="text-[13px] font-black text-gray-800">{activity.targetValue || 0}</span>
                        </div>
                        <div className="flex items-center justify-between">
                           <span className="text-[11px] font-medium text-gray-500">Reported Actual</span>
                           <span className="text-[13px] font-black text-primary">{actualValue}</span>
                        </div>
                     <div className="pt-2 border-t border-gray-100 space-y-2">
                        <div className="flex items-center justify-between">
                           <span className="text-[11px] font-medium text-gray-500">Gender</span>
                           <div className="flex items-center gap-2">
                              <span className={cn("text-[13px] font-black", (genderSum > 0 && genderSum === actualValue) ? "text-green-600" : (genderSum > 0 ? "text-amber-600" : "text-gray-400"))}>
                                 {genderSum}
                              </span>
                              {genderSum > 0 && genderSum !== actualValue && <AlertCircle size={10} className="text-amber-500 animate-pulse" />}
                           </div>
                        </div>
                        <div className="flex items-center justify-between">
                           <span className="text-[11px] font-medium text-gray-500">Age Range</span>
                           <div className="flex items-center gap-2">
                              <span className={cn("text-[13px] font-black", (ageSum > 0 && ageSum === actualValue) ? "text-green-600" : (ageSum > 0 ? "text-amber-600" : "text-gray-400"))}>
                                 {ageSum}
                              </span>
                              {ageSum > 0 && ageSum !== actualValue && <AlertCircle size={10} className="text-amber-500 animate-pulse" />}
                           </div>
                        </div>
                        <div className="flex items-center justify-between">
                           <span className="text-[11px] font-medium text-gray-500">Disability</span>
                           <div className="flex items-center gap-2">
                              <span className={cn("text-[13px] font-black", (disabilitySum > 0 && disabilitySum === actualValue) ? "text-green-600" : (disabilitySum > 0 ? "text-amber-600" : "text-gray-400"))}>
                                 {disabilitySum}
                              </span>
                              {disabilitySum > 0 && disabilitySum !== actualValue && <AlertCircle size={10} className="text-amber-500 animate-pulse" />}
                           </div>
                        </div>
                     </div>
                  </div>
               </div>
            </div>
         </div>

         {/* Disaggregation Card */}
         <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
            <h3 className="text-[16px] font-bold text-gray-700 mb-6 flex items-center gap-2">
               <Users size={18} className="text-primary" />
               Breakdown by Category
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
               {/* Gender Disaggregation */}
               <div className={cn(
                  "space-y-3 p-4 rounded-xl border transition-all",
                  validationErrors.gender 
                     ? "border-red-300 bg-red-50/20" 
                     : (genderSum > 0 && genderSum !== actualValue 
                        ? "border-amber-200 bg-amber-50/20" 
                        : "border-gray-50 bg-gray-50/30")
               )}>
                  <div className="flex items-center justify-between mb-1">
                     <div className="flex items-center gap-2">
                        <Users size={14} className="text-primary" />
                        <Label className="text-[12px] font-bold text-gray-700">Gender</Label>
                     </div>
                     {validationErrors.gender ? (
                        <AlertCircle size={12} className="text-red-500 animate-pulse" />
                     ) : (
                        genderSum > 0 && genderSum !== actualValue && <AlertCircle size={12} className="text-amber-500 animate-pulse" />
                     )}
                  </div>
                  <div className="space-y-2">
                     <div className="flex items-center justify-between p-2 bg-white rounded-lg border border-gray-100">
                        <span className="text-[11px] font-medium text-gray-500">Male</span>
                        <Input type="number" 
                           value={disaggregationValues["gender-male"] || 0}
                           onChange={e => updateDisaggregation("gender-male", Number(e.target.value))}
                           onFocus={(e) => e.target.select()}
                           className="w-24 h-7 text-right font-bold text-[12px]" 
                        />
                     </div>
                     <div className="flex items-center justify-between p-2 bg-white rounded-lg border border-gray-100">
                        <span className="text-[11px] font-medium text-gray-500">Female</span>
                        <Input type="number" 
                           value={disaggregationValues["gender-female"] || 0}
                           onChange={e => updateDisaggregation("gender-female", Number(e.target.value))}
                           onFocus={(e) => e.target.select()}
                           className="w-24 h-7 text-right font-bold text-[12px]" 
                        />
                     </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-gray-100/50">
                     <span className="text-[10px] font-bold text-gray-400 uppercase">Sum</span>
                     <span className={cn("text-[13px] font-black", 
                        validationErrors.gender ? "text-red-600" : (genderSum === actualValue ? "text-primary" : "text-amber-600")
                     )}>{genderSum}</span>
                  </div>
                  {validationErrors.gender && (
                     <div className="text-[10px] font-bold text-red-600 flex items-center gap-1">
                        <AlertCircle size={10} />
                        Sum exceeds Total Actual Value
                     </div>
                  )}
               </div>

               {/* Age Disaggregation */}
               <div className={cn(
                  "space-y-3 p-4 rounded-xl border transition-all",
                  validationErrors.age 
                     ? "border-red-300 bg-red-50/20" 
                     : (ageSum > 0 && ageSum !== actualValue 
                        ? "border-amber-200 bg-amber-50/20" 
                        : "border-gray-50 bg-gray-50/30")
               )}>
                  <div className="flex items-center justify-between mb-1">
                     <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-primary" />
                        <Label className="text-[12px] font-bold text-gray-700">Age Range</Label>
                     </div>
                     {validationErrors.age ? (
                        <AlertCircle size={12} className="text-red-500 animate-pulse" />
                     ) : (
                        ageSum > 0 && ageSum !== actualValue && <AlertCircle size={12} className="text-amber-500 animate-pulse" />
                     )}
                  </div>
                  <div className="space-y-2">
                     <div className="flex items-center justify-between p-2 bg-white rounded-lg border border-gray-100">
                        <span className="text-[11px] font-medium text-gray-500">Under 30</span>
                        <Input type="number" 
                           value={disaggregationValues["age-under30"] || 0}
                           onChange={e => updateDisaggregation("age-under30", Number(e.target.value))}
                           onFocus={(e) => e.target.select()}
                           className="w-24 h-7 text-right font-bold text-[12px]" 
                        />
                     </div>
                     <div className="flex items-center justify-between p-2 bg-white rounded-lg border border-gray-100">
                        <span className="text-[11px] font-medium text-gray-500">30+</span>
                        <Input type="number" 
                           value={disaggregationValues["age-above30"] || 0}
                           onChange={e => updateDisaggregation("age-above30", Number(e.target.value))}
                           onFocus={(e) => e.target.select()}
                           className="w-24 h-7 text-right font-bold text-[12px]" 
                        />
                     </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-gray-100/50">
                     <span className="text-[10px] font-bold text-gray-400 uppercase">Sum</span>
                     <span className={cn("text-[13px] font-black", 
                        validationErrors.age ? "text-red-600" : (ageSum === actualValue ? "text-primary" : "text-amber-600")
                     )}>{ageSum}</span>
                  </div>
                  {validationErrors.age && (
                     <div className="text-[10px] font-bold text-red-600 flex items-center gap-1">
                        <AlertCircle size={10} />
                        Sum exceeds Total Actual Value
                     </div>
                  )}
               </div>

                {/* Disability Disaggregation */}
                <div className={cn(
                   "space-y-3 p-4 rounded-xl border transition-all",
                   validationErrors.disability 
                      ? "border-red-300 bg-red-50/20" 
                      : (disabilitySum > 0 && disabilitySum !== actualValue 
                         ? "border-amber-200 bg-amber-50/20" 
                         : "border-gray-50 bg-gray-50/30")
                )}>
                   <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                         <AlertCircle size={14} className="text-primary" />
                         <Label className="text-[12px] font-bold text-gray-700">Disability</Label>
                      </div>
                      <div className="flex items-center gap-2">
                        {attendanceCount > 0 && (
                           <Button 
                              type="button"
                              onClick={() => handlePullAttendance('disability')}
                              variant="outline" 
                              className="h-10 px-3 text-[10px] !font-black uppercase text-primary bg-primary/5 hover:bg-primary/10 rounded-lg border-2 border-primary/20 shadow-sm"
                           >
                              Pull from Attendance
                           </Button>
                        )}
                        {validationErrors.disability ? (
                           <AlertCircle size={12} className="text-red-500 animate-pulse" />
                        ) : (
                           disabilitySum > 0 && disabilitySum !== actualValue && <AlertCircle size={12} className="text-amber-500 animate-pulse" />
                        )}
                      </div>
                   </div>
                   <div className="space-y-2">
                      {disabilityTypes.map(type => (
                         <div key={type} className="flex items-center justify-between p-2 bg-white rounded-lg border border-gray-100">
                            <span className="text-[11px] font-medium text-gray-500 truncate mr-2">{type}</span>
                            <Input type="number" 
                               value={disaggregationValues[`disability-${type.toLowerCase()}`] || 0}
                               onChange={e => updateDisaggregation(`disability-${type.toLowerCase()}`, Number(e.target.value))}
                               onFocus={(e) => e.target.select()}
                               className="w-24 h-7 text-right font-bold text-[12px]" 
                            />
                         </div>
                      ))}
                      <div className="flex items-center justify-between pt-2 border-t border-gray-100/50">
                         <span className="text-[10px] font-bold text-gray-400 uppercase">Sum</span>
                         <span className={cn("text-[13px] font-black", 
                            validationErrors.disability ? "text-red-600" : (disabilitySum === actualValue ? "text-primary" : "text-amber-600")
                         )}>{disabilitySum}</span>
                      </div>
                      {validationErrors.disability && (
                         <div className="text-[10px] font-bold text-red-600 flex items-center gap-1">
                            <AlertCircle size={10} />
                            Sum exceeds Total Actual Value
                         </div>
                      )}
                   </div>
                </div>

                {/* Organization Disaggregation */}
                <div className="space-y-3 p-4 rounded-xl border border-gray-50 bg-gray-50/30">
                   <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                         <Globe size={14} className="text-primary" />
                         <Label className="text-[12px] font-bold text-gray-700">Organization</Label>
                      </div>
                      {attendanceCount > 0 && (
                          <Button 
                             type="button"
                             onClick={() => handlePullAttendance('org')}
                             variant="outline" 
                             className="h-10 px-3 text-[10px] !font-black uppercase text-primary bg-primary/5 hover:bg-primary/10 rounded-lg border-2 border-primary/20 shadow-sm"
                          >
                             Pull from Attendance
                          </Button>
                       )}
                   </div>
                       <div className="space-y-2">
                       {Object.keys(disaggregationValues).filter(k => k.startsWith("org-")).map(key => {
                          const orgName = key.replace("org-", "");
                          return (
                             <div key={key} className="flex items-center justify-between p-2 bg-white rounded-lg border border-gray-100 group">
                                <span className="text-[11px] font-medium text-gray-500 truncate mr-2">{orgName}</span>
                                <div className="flex items-center gap-2">
                                   <Input type="number" 
                                      value={disaggregationValues[key] || 0}
                                      onChange={e => updateDisaggregation(key, Number(e.target.value))}
                                      onFocus={(e) => e.target.select()}
                                      className="w-20 h-7 text-right font-bold text-[12px]" 
                                   />
                                   {!organizations.includes(orgName) && (
                                      <button 
                                         onClick={() => {
                                            const newVals = { ...disaggregationValues };
                                            delete newVals[key];
                                            setDisaggregationValues(newVals);
                                         }}
                                         className="p-1 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                      >
                                         <Trash2 size={12} />
                                      </button>
                                   )}
                                </div>
                             </div>
                          );
                       })}
                       
                       <div className="pt-2">
                          <div className="flex gap-2">
                             <Input 
                                placeholder="Add Organization..." 
                                className="h-8 text-[11px]"
                                onKeyDown={(e) => {
                                   if (e.key === 'Enter') {
                                      const val = e.currentTarget.value.trim();
                                      if (val) {
                                         updateDisaggregation(`org-${val}`, 0);
                                         e.currentTarget.value = "";
                                      }
                                   }
                                }}
                             />
                             <Button 
                                type="button"
                                size="sm" 
                                variant="outline" 
                                className="h-11 w-11 shrink-0 border-2 border-primary/30 !font-black text-primary hover:bg-primary/5"
                                onClick={(e) => {
                                   const input = (e.currentTarget.previousSibling as HTMLInputElement);
                                   const val = input.value.trim();
                                   if (val) {
                                      updateDisaggregation(`org-${val}`, 0);
                                      input.value = "";
                                   }
                                }}
                             >
                                <Plus size={18} strokeWidth={2.5} />
                             </Button>
                          </div>
                       </div>

                       {Object.keys(disaggregationValues).filter(k => k.startsWith("org-")).length === 0 && (
                          <div className="text-center py-4 text-gray-400 italic text-[10px]">
                             None defined. Add your first partner organization above.
                          </div>
                       )}
                    </div>
                </div>
            </div>
            
            <div className="mt-6 pt-4 border-t border-gray-50 flex items-center justify-end">
                <Button 
                   type="button"
                   onClick={handleUpdateDisaggregations}
                   disabled={saveDisaggregations.isPending || hasValidationErrors}
                   className={cn(
                      "px-10 h-12 !font-black text-[14px] rounded-xl shadow-lg transition-all",
                      hasValidationErrors 
                         ? "bg-gray-300 text-gray-500 cursor-not-allowed" 
                         : "bg-primary text-white shadow-primary/20"
                   )}
                >
                   {hasValidationErrors 
                      ? "Fix Validation Errors" 
                      : (saveDisaggregations.isPending 
                         ? <Loader2 className="animate-spin" size={20} /> 
                         : (saveDisaggregations.isSuccess ? "Breakdowns Saved!" : "Save All Breakdowns")
                      )
                   }
                </Button>
            </div>
         </div>
      </div>
   );
}
